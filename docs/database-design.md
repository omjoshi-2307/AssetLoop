# AssetLoop — Database Schema & Security Design

> **Status:** Reviewed database design specification. No SQL migrations, database tables, or backend queries have been applied yet.  
> **Target Engine:** PostgreSQL 17 (Supabase)  
> **Total Tables:** 16 normalized tables in `public` (referencing `auth.users`)  
> **Related Docs:** [Product Scope](product-scope.md) · [Architecture](architecture.md)

---

## 1. Design Principles & Non-Negotiable Invariants

1. **Identity Source (`auth.users`):** Every user identity references Supabase `auth.users(id)`. `profiles` and `organization_members` extend Supabase Auth; they never replace it.
2. **Organization Isolation:** Business records (`assets`, `asset_media`, `asset_listings`, `inventory_movements`, `requirements`, `requests`, `bookings`, `availability_blocks`, `asset_events`, `notifications`) belong to an organization (`organizations.id`), never solely to an individual user.
3. **Never Trust Client-Supplied Organization IDs:** Every browser RLS check and Vercel server endpoint derives the acting user from `auth.uid()` (or JWT verification via `SUPABASE_JWKS_URL`) and verifies an active membership row in `organization_members`. Composite foreign keys bind child records to parent organization ownership.
4. **Database-Enforced vs. Application-Level Checks:** Structural invariants (types, `CHECK` constraints, unique keys, composite foreign keys, atomic reservation locks, state transition triggers, and last-owner protection) live in PostgreSQL. Request orchestration, JWT/role checks before cross-org side effects, SmartMatch evaluation, and signed storage URL issuance live in Vercel server functions. Frontend checks are advisory UX only.
5. **Single Consistent Inventory Accounting Model:** `assets.total_quantity` represents current physical inventory. Active listings across `RENT`, `SELL`, and `REUSE` allocate slices of `total_quantity`, preventing overlapping over-allocation, oversold rentals, or conflicting permanent disposals.
6. **Least-Privilege SQL Privileges + RLS:** SQL `GRANT`/`REVOKE` privileges and Row Level Security (RLS) are enforced independently. Browser roles (`anon`, `authenticated`) have no unrestricted table access, and `SECURITY DEFINER` is avoided except for narrowly hardened bootstrap/helper cases.

---

## 2. Entity-Relationship Overview & Cardinalities

```text
auth.users (Supabase Auth)
  │
  ├── 1 : 0..1 ──> profiles
  │
  └── 1 : N ─────> organization_members <── N : 1 ── organizations
                                                         │
        ┌────────────────────────────────────────────────┼───────────────────────────┐
        │ 1:N                                            │ 1:N                       │ 1:N
        v                                                v                           v
     assets ── 1:N ──> asset_media                 requirements                notifications
        │                                                │
        ├── 1:N ──> inventory_movements                  └── 1:N ──> requirement_items
        │                ▲                                               │
        ├── 1:N ──> asset_listings                                       │
        │               │                                                │
        │               ├── 1:N ──> smartmatch_results <── N:1 ──────────┤
        │               │                                                │
        │               └── 1:N ──> requests <── 0..1 ───────────────────┘
        │                              │
        │                              └── 1 : 0..1 ──> bookings (RENT only)
        │                                                  │
        └── 1:N ──> availability_blocks <── 0..1 ──────────┘
        │
        └── 1:N ──> asset_events (audit trail)
```

### Relationship & Cardinality Summary

| Relationship | Cardinality | Integrity & Delete Behavior |
| --- | --- | --- |
| `auth.users` → `profiles` | `1 : 0..1` | `ON DELETE CASCADE`; auto-created on signup trigger + server upsert fallback |
| `organizations` ↔ `auth.users` via `organization_members` | `M : N` | `UNIQUE (organization_id, user_id)`; transactional last-owner guard |
| `organizations` → `assets` | `1 : N` | `ON DELETE RESTRICT` while inventory records exist |
| `asset_categories` → `assets` / `asset_listings` / `requirement_items` | `1 : N` | Canonical category slug FK (`ON DELETE RESTRICT`) |
| `assets` → `asset_media` | `1 : N` | Composite FK `(asset_id, organization_id)` (`ON DELETE CASCADE`) |
| `assets` → `inventory_movements` | `1 : N` | Immutable quantity ledger (`ON DELETE RESTRICT`) |
| `assets` → `asset_listings` | `1 : N` | Composite FK `(asset_id, organization_id)`; active sum `<= total_quantity` |
| `organizations` → `requirements` | `1 : N` | `ON DELETE CASCADE` (`requester_org_id`) |
| `requirements` → `requirement_items` | `1 : N` | `ON DELETE CASCADE` |
| `requirement_items` ↔ `asset_listings` via `smartmatch_results` | `M : N` | `UNIQUE (requirement_item_id, listing_id)` |
| `asset_listings` → `requests` | `1 : N` | Composite FK `(listing_id, asset_id, owner_org_id, request_path)` |
| `requirement_items` → `requests` | `1 : N` | `ON DELETE SET NULL`; supports multi-supplier partial fulfillment |
| `requests` → `bookings` | `1 : 0..1` | `UNIQUE (request_id)` + composite FK locking path, orgs, qty, dates |
| `bookings` → `availability_blocks` | `1 : 0..1` | `UNIQUE (booking_id)` + composite FK locking asset, org, qty, dates |
| `assets` → `availability_blocks` | `1 : N` | Confirmed bookings plus `maintenance` / `internal_hold` blocks |
| `assets` → `asset_events` | `1 : N` | Append-only operational audit trail |
| `organizations` → `notifications` | `1 : N` | Org-scoped (optionally targeted to `recipient_user_id`) |

---

## 3. Organization Membership & Role Model

Every `organization_members` row assigns one role (`owner`, `admin`, `manager`, `member`, `viewer`) and status (`invited`, `active`, `suspended`). Only `status = 'active'` grants permissions.

| Role | Org & Member Admin | Asset & Listing CRUD | Approve/Decline Requests, Bookings & Transfers | Submit Requirements & Requests | Read Org Analytics |
| --- | --- | --- | --- | --- | --- |
| `owner` | Full (cannot leave org without another active `owner`) | Full | Full | Full | Full |
| `admin` | Manage non-`owner` members | Full | Full | Full | Full |
| `manager` | None | Create / edit / pause / publish | Approve / decline / handover / return / complete | Full | Full |
| `member` | None | Create / edit draft assets | None (submit/cancel own pending requests only) | Create requirements & requests | Standard org view |
| `viewer` | None | Read-only | Read-only | Read-only | Read-only |

### Transactional Last-Owner Protection
An organization must never be left without at least one active `owner`.
- **Database Enforcement:** Membership identity is immutable: reject UPDATEs that change `organization_id` or `user_id`. A membership RPC locks the organization row before touching membership rows; all owner demotion, suspension, deletion, and replacement operations use this RPC. A defensive trigger rejects identity changes and prevents demoting, suspending, or deleting the last active owner. Direct browser writes to `organization_members` are revoked.
- **Profile & Bootstrap Lifecycle:** An `AFTER INSERT ON auth.users` trigger (`handle_new_user`, narrowly scoped `SECURITY DEFINER` with `SET search_path = ''`) inserts a `public.profiles` row idempotently (`ON CONFLICT (id) DO NOTHING`). Organization creation runs through `POST /api/organizations`, which also upserts `profiles` if needed and creates `organizations` + the initial active `owner` membership row in one transaction.

---

## 4. Normalized PostgreSQL Schema Specification (16 Tables)

Required PostgreSQL 17 extensions:
- `pgcrypto` (or built-in `gen_random_uuid()`)
- `btree_gist` (for composite GiST index `(asset_id, date_span)` on `availability_blocks`)

### 4.1 `organizations`
Stores B2B organization workspaces. Private fields (`contact_email`) are readable only by active members.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `name` | `text` | `NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 140)` | Synced to `asset_listings.owner_display_name` |
| `slug` | `text` | `NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')` | |
| `organization_type` | `text` | `NOT NULL CHECK (organization_type IN ('business', 'startup', 'institution', 'event_organizer', 'coworking'))` | |
| `city` | `text` | `NOT NULL` | Primary operating city |
| `region` | `text` | | State / province |
| `country_code` | `char(2)` | `NOT NULL CHECK (country_code ~ '^[A-Z]{2}$')` | Explicit ISO 3166-1 alpha-2 (no default) |
| `contact_email` | `text` | | **Private** to org & verified API counterparties |
| `verification_status` | `text` | `NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified'))` | Never auto-verified |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 4.2 `profiles`
1:1 user profile extending `auth.users`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches `auth.uid()` |
| `full_name` | `text` | `NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 120)` | |
| `job_title` | `text` | | |
| `phone` | `text` | | **Private** |
| `default_organization_id` | `uuid` | `REFERENCES public.organizations(id) ON DELETE SET NULL` | Must reference an org where user is active |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 4.3 `organization_members`
Authoritative membership and role table.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `organization_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE` | |
| `user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE` | |
| `role` | `text` | `NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'member', 'viewer'))` | |
| `status` | `text` | `NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended'))` | Only `'active'` grants access |
| `invited_by` | `uuid` | `REFERENCES auth.users(id) ON DELETE SET NULL` | |
| `joined_at` | `timestamptz` | | Set when membership becomes `'active'` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `UNIQUE (organization_id, user_id)` | One role per user per org |

### 4.4 `asset_categories`
Canonical reference taxonomy used by `assets`, `asset_listings`, and deterministic SmartMatch.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `slug` | `text` | `PRIMARY KEY CHECK (slug ~ '^[a-z0-9_]+$')` | e.g., `laptops`, `projectors`, `chairs` |
| `display_name` | `text` | `NOT NULL UNIQUE` | |
| `parent_slug` | `text` | `REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | |
| `sort_order` | `integer` | `NOT NULL DEFAULT 0` | |

### 4.5 `assets`
Private internal inventory registry owned by an organization. Strictly restricted to active members of `organization_id`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `organization_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT` | |
| `sku` | `text` | `NOT NULL CHECK (char_length(btrim(sku)) BETWEEN 1 AND 64)` | |
| `name` | `text` | `NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160)` | |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | Synced to `asset_listings` |
| `description` | `text` | | |
| `specifications` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Synced to `asset_listings` |
| `condition_grade` | `text` | `NOT NULL CHECK (condition_grade IN ('new', 'like_new', 'good', 'fair', 'needs_service'))` | Synced to `asset_listings` |
| `total_quantity` | `integer` | `NOT NULL CHECK (total_quantity >= 0)` | `0` allowed after full sale/transfer |
| `operational_status` | `text` | `NOT NULL DEFAULT 'active' CHECK (operational_status IN ('active', 'maintenance', 'retired'))` | |
| `location_city` | `text` | `NOT NULL` | Synced to `asset_listings.public_city` |
| `location_region` | `text` | | Synced to `asset_listings.public_region` |
| `location_country` | `char(2)` | `NOT NULL CHECK (location_country ~ '^[A-Z]{2}$')` | Explicit ISO 3166-1 alpha-2 (no default) |
| `address_line` | `text` | | **Private** street/dock address |
| `serial_or_tag` | `text` | | **Private** internal tag/serial |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `UNIQUE (organization_id, sku)` | |
| | | `UNIQUE (id, organization_id)` | Target for composite FKs |

### 4.6 `asset_media`
Metadata for objects stored in the private Supabase Storage bucket (`asset-media`).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | |
| `storage_bucket` | `text` | `NOT NULL DEFAULT 'asset-media'` | Private bucket |
| `storage_path` | `text` | `NOT NULL UNIQUE` | `<organization_id>/<asset_id>/<uuid>.<ext>` |
| `media_kind` | `text` | `NOT NULL CHECK (media_kind IN ('photo', 'inspection_report', 'manual'))` | |
| `is_listing_cover` | `boolean` | `NOT NULL DEFAULT false` | |
| `uploaded_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | |

### 4.7 `asset_listings`
Discoverable (`visibility = 'marketplace' AND status = 'active'`) or internal (`visibility = 'organization'`) offers across `RENT`, `SELL`, and `REUSE`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | |
| `listing_path` | `text` | `NOT NULL CHECK (listing_path IN ('RENT', 'SELL', 'REUSE'))` | Immutable once requests exist |
| `title` | `text` | `NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 180)` | |
| `summary` | `text` | | |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | Mirror of `assets.category_slug` |
| `condition_grade` | `text` | `NOT NULL CHECK (condition_grade IN ('new', 'like_new', 'good', 'fair'))` | Mirror of `assets.condition_grade` |
| `specifications` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Mirror of `assets.specifications` |
| `owner_display_name` | `text` | `NOT NULL` | Mirror of `organizations.name` |
| `public_city` | `text` | `NOT NULL` | Mirror of `assets.location_city` |
| `public_region` | `text` | | Mirror of `assets.location_region` |
| `public_country` | `char(2)` | `NOT NULL CHECK (public_country ~ '^[A-Z]{2}$')` | Mirror of `assets.location_country` (no default) |
| `visibility` | `text` | `NOT NULL DEFAULT 'organization' CHECK (visibility IN ('organization', 'marketplace'))` | |
| `status` | `text` | `NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'closed'))` | |
| `quantity_offered` | `integer` | `NOT NULL CHECK (quantity_offered >= 0)` | `0` allowed only when `status = 'closed'` |
| `min_order_quantity` | `integer` | `NOT NULL DEFAULT 1 CHECK (min_order_quantity >= 1)` | |
| `rate_amount` | `numeric(12, 2)` | `CHECK (rate_amount IS NULL OR rate_amount >= 0)` | |
| `rate_unit` | `text` | `NOT NULL CHECK (rate_unit IN ('day', 'week', 'month', 'unit_sale', 'lot_sale', 'free_transfer', 'cost_recovery'))` | |
| `currency` | `char(3)` | `NOT NULL CHECK (currency ~ '^[A-Z]{3}$')` | Explicit ISO 4217 code (no default) |
| `min_rental_days` | `integer` | `CHECK (min_rental_days IS NULL OR min_rental_days >= 1)` | |
| `max_rental_days` | `integer` | `CHECK (max_rental_days IS NULL OR max_rental_days >= 1)` | |
| `delivery_mode` | `text` | `NOT NULL DEFAULT 'pickup_only' CHECK (delivery_mode IN ('pickup_only', 'delivery_available', 'both'))` | |
| `service_area` | `text` | | |
| `terms_notes` | `text` | | |
| `available_from` | `date` | | Inclusive first available calendar day |
| `available_until` | `date` | | **Inclusive** last available calendar day |
| `published_at` | `timestamptz` | | |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | Prevents org mismatch |
| | | `UNIQUE (id, asset_id, organization_id, listing_path)` | Target for `requests` |
| | | `UNIQUE (id, asset_id, organization_id)` | Target for inventory movement composite FK |
| | | `CHECK ((status = 'closed' AND quantity_offered >= 0) OR (status <> 'closed' AND quantity_offered >= 1))` | Non-closed offers `>= 1` |
| | | `CHECK (status = 'closed' OR min_order_quantity <= quantity_offered)` | |
| | | `CHECK (available_until IS NULL OR available_from IS NULL OR available_until >= available_from)` | |
| | | `CHECK (max_rental_days IS NULL OR min_rental_days IS NULL OR max_rental_days >= min_rental_days)` | |
| | | `CHECK ((listing_path = 'RENT' AND rate_amount IS NOT NULL AND rate_unit IN ('day', 'week', 'month')) OR (listing_path = 'SELL' AND rate_amount IS NOT NULL AND rate_unit IN ('unit_sale', 'lot_sale')) OR (listing_path = 'REUSE' AND rate_unit IN ('free_transfer', 'cost_recovery')))` | Path-specific rate/unit rules |

#### Denormalized Listing Field Consistency Rules
Because marketplace browsers cannot read private `organizations` or `assets` tables directly, `asset_listings` caches safe public display attributes (`owner_display_name`, `category_slug`, `condition_grade`, `specifications`, `public_city`, `public_region`, `public_country`). PostgreSQL triggers maintain these mirrors and reject invalid publication state; they do not acquire capacity locks or perform allocation accounting.
1. **`BEFORE INSERT OR UPDATE` on `asset_listings`:** Populate `owner_display_name` from `organizations.name` and copy public mirrors from `assets`. Reject `status = 'active'` when the asset is not operationally active or its condition is `needs_service`.
2. **`AFTER UPDATE OF name` on `organizations`:** Propagate the new organization name to listing mirrors.
3. **`AFTER UPDATE` on `assets`:** Propagate changed public mirrors and pause active listings when the asset becomes ineligible for publication. Capacity-sensitive changes are performed only through the controlled RPC workflow.
4. **`listing_path` / `asset_id` Immutability:** Reject changing either field once requests reference the listing. Before requests exist, changing `asset_id` is permitted only through the capacity RPC, which locks both old and new asset rows in ascending UUID order before locking the listing.

#### `available_until` Date Semantics
Both `available_from` and `available_until` represent **inclusive calendar dates**. Rental reservations and blocks use **half-open** date spans `[start_date, end_date)` (`start_date` inclusive, `end_date` exclusive). Therefore, a rental spanning `[start_date, end_date)` fits within a listing's availability window if and only if:
- `available_from IS NULL OR start_date >= available_from`
- `available_until IS NULL OR (end_date - 1) <= available_until` (equivalently `end_date <= available_until + 1`).

### 4.8 `inventory_movements`
Immutable inventory ledger recording initial stock, manual stock adjustments, and completed `SELL`/`REUSE` disposals. Justified separately from `asset_events` because it enforces integer delta constraints (`quantity_delta <> 0`, `balance_after >= 0`) and ties every physical stock reduction to its originating `request_id` / `listing_id` inside the same `FOR UPDATE` transaction that mutates `assets.total_quantity`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | Owner org |
| `listing_id` | `uuid` | | Required with `request_id` for completed SELL/REUSE transfers; composite FK added after `requests` exists |
| `request_id` | `uuid` | | Non-null for `sale_completed` / `reuse_transferred`; composite FK added after `requests` exists |
| `request_path` | `text` | | `SELL` or `REUSE` for transfer movements; NULL for manual adjustments |
| `movement_type` | `text` | `NOT NULL CHECK (movement_type IN ('initial_stock', 'stock_increase', 'stock_decrease', 'sale_completed', 'reuse_transferred'))` | |
| `quantity_delta` | `integer` | `NOT NULL CHECK (quantity_delta <> 0)` | Negative for reductions, positive for additions |
| `balance_after` | `integer` | `NOT NULL CHECK (balance_after >= 0)` | Must match resulting `assets.total_quantity` |
| `notes` | `text` | | |
| `actor_user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE RESTRICT` | |
| | | `UNIQUE (request_id, movement_type)` | Prevents duplicate ledger deduction per request |
| | | `CHECK ((movement_type IN ('sale_completed', 'reuse_transferred') AND quantity_delta < 0 AND request_id IS NOT NULL AND listing_id IS NOT NULL AND request_path = CASE movement_type WHEN 'sale_completed' THEN 'SELL' ELSE 'REUSE' END) OR (movement_type IN ('initial_stock', 'stock_increase', 'stock_decrease') AND request_id IS NULL AND listing_id IS NULL AND request_path IS NULL))` | |
| | | `FOREIGN KEY (listing_id, asset_id, organization_id) REFERENCES public.asset_listings(id, asset_id, organization_id) ON DELETE RESTRICT` | Add matching `UNIQUE (id, asset_id, organization_id)` to `asset_listings` |
| | | `FOREIGN KEY (request_id, listing_id, asset_id, organization_id, request_path) REFERENCES public.requests(id, listing_id, asset_id, owner_org_id, request_path) ON DELETE RESTRICT` | Add after `requests` exists; add matching unique key to `requests` | |

### 4.9 `requirements`
Structured requirements submitted by businesses, startups, or event organizers.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requester_org_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE` | Private to requester org |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `title` | `text` | `NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 180)` | |
| `utilization_path` | `text` | `NOT NULL CHECK (utilization_path IN ('RENT', 'SELL', 'REUSE'))` | |
| `event_or_project_name` | `text` | | |
| `start_date` | `date` | | Required for `RENT` (inclusive) |
| `end_date` | `date` | | Required for `RENT` (exclusive) |
| `target_city` | `text` | `NOT NULL` | |
| `target_region` | `text` | | |
| `target_country` | `char(2)` | `NOT NULL CHECK (target_country ~ '^[A-Z]{2}$')` | Explicit ISO 3166-1 alpha-2 (no default) |
| `budget_ceiling` | `numeric(12, 2)` | `CHECK (budget_ceiling IS NULL OR budget_ceiling >= 0)` | |
| `currency` | `char(3)` | `NOT NULL CHECK (currency ~ '^[A-Z]{3}$')` | Explicit ISO 4217 code (no default) |
| `status` | `text` | `NOT NULL DEFAULT 'open' CHECK (status IN ('draft', 'open', 'partially_fulfilled', 'fulfilled', 'cancelled'))` | |
| `notes` | `text` | | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `CHECK ((utilization_path <> 'RENT' AND (start_date IS NULL OR end_date IS NULL OR end_date > start_date)) OR (utilization_path = 'RENT' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date))` | |

### 4.10 `requirement_items`
Individual line items belonging to a `requirements` header (e.g., 40 laptops, 5 projectors, 40 chairs).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requirement_id` | `uuid` | `NOT NULL REFERENCES public.requirements(id) ON DELETE CASCADE` | |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | |
| `item_label` | `text` | `NOT NULL CHECK (char_length(btrim(item_label)) >= 2)` | |
| `required_quantity` | `integer` | `NOT NULL CHECK (required_quantity >= 1)` | |
| `min_condition_grade` | `text` | `CHECK (min_condition_grade IN ('new', 'like_new', 'good', 'fair'))` | |
| `required_specs` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | |
| `max_unit_budget` | `numeric(12, 2)` | `CHECK (max_unit_budget IS NULL OR max_unit_budget >= 0)` | |
| `sort_order` | `integer` | `NOT NULL DEFAULT 0` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 4.11 `smartmatch_results`
Deterministic match snapshots generated per `(requirement_item_id, listing_id)`, supporting partial-fulfillment tracking.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requirement_item_id` | `uuid` | `NOT NULL REFERENCES public.requirement_items(id) ON DELETE CASCADE` | |
| `listing_id` | `uuid` | `NOT NULL REFERENCES public.asset_listings(id) ON DELETE CASCADE` | |
| `eligible` | `boolean` | `NOT NULL` | Hard-constraint pass/fail |
| `available_quantity` | `integer` | `NOT NULL CHECK (available_quantity >= 0)` | Listing availability at `computed_at` |
| `suggested_quantity` | `integer` | `NOT NULL DEFAULT 0 CHECK (suggested_quantity >= 0)` | `LEAST(available_quantity, remaining_needed)` |
| `fulfillment_scope` | `text` | `NOT NULL CHECK (fulfillment_scope IN ('full', 'partial', 'none'))` | Explicitly distinguishes partial matches |
| `score` | `numeric(5, 2)` | `NOT NULL CHECK (score BETWEEN 0 AND 100)` | Deterministic weighted score |
| `match_reasons` | `jsonb` | `NOT NULL DEFAULT '[]'::jsonb` | |
| `failed_constraints` | `jsonb` | `NOT NULL DEFAULT '[]'::jsonb` | |
| `computed_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `UNIQUE (requirement_item_id, listing_id)` | |
| | | `CHECK (suggested_quantity <= available_quantity)` | |

### 4.12 `requests`
Unified requester-to-owner workflow records across `RENT`, `SELL`, and `REUSE`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `listing_id` | `uuid` | `NOT NULL` | |
| `asset_id` | `uuid` | `NOT NULL` | Bound to listing via composite FK |
| `owner_org_id` | `uuid` | `NOT NULL` | Bound to listing via composite FK |
| `requester_org_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT` | Server-verified active org membership |
| `requester_user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | Matches `auth.uid()` |
| `requirement_item_id` | `uuid` | `REFERENCES public.requirement_items(id) ON DELETE SET NULL` | Optional SmartMatch source line item |
| `request_path` | `text` | `NOT NULL CHECK (request_path IN ('RENT', 'SELL', 'REUSE'))` | Enforced `= asset_listings.listing_path` |
| `requested_quantity` | `integer` | `NOT NULL CHECK (requested_quantity >= 1)` | |
| `transferred_quantity` | `integer` | `NOT NULL DEFAULT 0 CHECK (transferred_quantity >= 0)` | Populated on `SELL`/`REUSE` completion |
| `start_date` | `date` | | Required for `RENT` (inclusive) |
| `end_date` | `date` | | Required for `RENT` (exclusive) |
| `proposed_amount` | `numeric(12, 2)` | `CHECK (proposed_amount IS NULL OR proposed_amount >= 0)` | |
| `currency` | `char(3)` | `NOT NULL CHECK (currency ~ '^[A-Z]{3}$')` | Explicit ISO 4217 code (no default) |
| `delivery_preference` | `text` | `NOT NULL DEFAULT 'pickup' CHECK (delivery_preference IN ('pickup', 'delivery'))` | |
| `delivery_location` | `text` | | |
| `requester_notes` | `text` | | |
| `owner_decision_notes` | `text` | | |
| `status` | `text` | `NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled', 'completed'))` | State-machine enforced |
| `reviewed_by` | `uuid` | `REFERENCES auth.users(id) ON DELETE SET NULL` | |
| `reviewed_at` | `timestamptz` | | |
| `completed_at` | `timestamptz` | | Required when `status = 'completed'` |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (listing_id, asset_id, owner_org_id, request_path) REFERENCES public.asset_listings(id, asset_id, organization_id, listing_path) ON DELETE RESTRICT` | Enforces listing/asset/org/path match |
| | | `UNIQUE (id, listing_id, asset_id, owner_org_id, requester_org_id, request_path, requested_quantity, start_date, end_date)` | Target for strict `bookings` FK |
| | | `UNIQUE (id, listing_id, asset_id, owner_org_id, request_path)` | Target for inventory movement composite FK |
| | | `CHECK ((request_path <> 'RENT' AND (start_date IS NULL OR end_date IS NULL OR end_date > start_date)) OR (request_path = 'RENT' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date))` | |
| | | `CHECK (request_path = 'REUSE' OR requester_org_id <> owner_org_id)` | Blocks self-rent/sell; allows internal reuse |
| | | `CHECK ((status = 'completed' AND completed_at IS NOT NULL AND (request_path = 'RENT' OR transferred_quantity = requested_quantity)) OR (status <> 'completed' AND transferred_quantity = 0 AND completed_at IS NULL))` | Completion quantity invariant |

### 4.13 `bookings`
Confirmed rental reservations. Created exclusively upon atomic approval of a `RENT` request.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `request_id` | `uuid` | `NOT NULL UNIQUE` | 1:1 with source `RENT` request |
| `listing_id` | `uuid` | `NOT NULL` | Must match `requests.listing_id` |
| `asset_id` | `uuid` | `NOT NULL` | Must match `requests.asset_id` |
| `owner_org_id` | `uuid` | `NOT NULL` | Must match `requests.owner_org_id` |
| `requester_org_id` | `uuid` | `NOT NULL` | Must match `requests.requester_org_id` |
| `request_path` | `text` | `NOT NULL DEFAULT 'RENT' CHECK (request_path = 'RENT')` | Restricts bookings strictly to `RENT` |
| `reserved_quantity` | `integer` | `NOT NULL CHECK (reserved_quantity >= 1)` | Must match `requests.requested_quantity` |
| `start_date` | `date` | `NOT NULL` | Must match `requests.start_date` |
| `end_date` | `date` | `NOT NULL` | Must match `requests.end_date` |
| `status` | `text` | `NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'handed_over', 'returned', 'cancelled'))` | |
| `approved_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `approved_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `handed_over_at` | `timestamptz` | | |
| `returned_at` | `timestamptz` | | |
| `cancelled_at` | `timestamptz` | | |
| `handover_notes` | `text` | | |
| `return_condition_notes` | `text` | | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (request_id, listing_id, asset_id, owner_org_id, requester_org_id, request_path, reserved_quantity, start_date, end_date) REFERENCES public.requests(id, listing_id, asset_id, owner_org_id, requester_org_id, request_path, requested_quantity, start_date, end_date) ON DELETE RESTRICT` | Hard DB guarantee against request mismatch |
| | | `UNIQUE (id, asset_id, owner_org_id, reserved_quantity, start_date, end_date)` | Target for strict `availability_blocks` FK |
| | | `CHECK (end_date > start_date)` | |

### 4.14 `availability_blocks`
Date-interval reservations (`block_type = 'booking'`) and owner holds (`'maintenance'`, `'internal_hold'`).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | Owner org |
| `booking_id` | `uuid` | `UNIQUE` | Non-null iff `block_type = 'booking'` |
| `block_type` | `text` | `NOT NULL CHECK (block_type IN ('booking', 'maintenance', 'internal_hold'))` | |
| `blocked_quantity` | `integer` | `NOT NULL CHECK (blocked_quantity >= 1)` | Must match `bookings.reserved_quantity` |
| `start_date` | `date` | `NOT NULL` | Must match `bookings.start_date` |
| `end_date` | `date` | `NOT NULL` | Must match `bookings.end_date` |
| `date_span` | `daterange` | `GENERATED ALWAYS AS (daterange(start_date, end_date, '[)')) STORED` | Half-open `[start_date, end_date)` |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | Synchronized with booking status |
| `reason` | `text` | | **Private** to owner org |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | |
| | | `FOREIGN KEY (booking_id, asset_id, organization_id, blocked_quantity, start_date, end_date) REFERENCES public.bookings(id, asset_id, owner_org_id, reserved_quantity, start_date, end_date) ON DELETE CASCADE` | Guarantees exact match whenever `booking_id` is non-null |
| | | `CHECK (end_date > start_date)` | |
| | | `CHECK ((block_type = 'booking' AND booking_id IS NOT NULL) OR (block_type <> 'booking' AND booking_id IS NULL))` | |

### 4.15 `asset_events`
Append-only operational audit trail.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `owner_org_id` | `uuid` | `NOT NULL` | |
| `related_request_id` | `uuid` | `REFERENCES public.requests(id) ON DELETE SET NULL` | |
| `related_booking_id` | `uuid` | `REFERENCES public.bookings(id) ON DELETE SET NULL` | |
| `event_type` | `text` | `NOT NULL CHECK (event_type IN ('asset_created', 'listing_published', 'request_submitted', 'request_approved', 'request_declined', 'request_cancelled', 'booking_confirmed', 'booking_handed_over', 'booking_returned', 'booking_cancelled', 'sale_completed', 'reuse_completed', 'maintenance_blocked'))` | |
| `actor_user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `payload` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `FOREIGN KEY (asset_id, owner_org_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | |

### 4.16 `notifications`
Organization/user notifications for workflow events.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `organization_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE` | |
| `recipient_user_id` | `uuid` | `REFERENCES auth.users(id) ON DELETE CASCADE` | Optional specific target user |
| `category` | `text` | `NOT NULL CHECK (category IN ('request', 'booking', 'smartmatch', 'asset', 'system'))` | |
| `tone` | `text` | `NOT NULL DEFAULT 'primary' CHECK (tone IN ('primary', 'teal', 'success', 'warning'))` | |
| `title` | `text` | `NOT NULL` | |
| `body` | `text` | `NOT NULL` | |
| `entity_type` | `text` | | |
| `entity_id` | `uuid` | | |
| `read_at` | `timestamptz` | | Only `read_at` is mutable by users |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

---

## 5. Unified Inventory Accounting & Lifecycle Workflows (`RENT`, `SELL`, `REUSE`)

### 5.1 One Inventory Accounting Equation Across All Three Paths
Every physical `assets` row has `total_quantity >= 0` units currently owned by `organization_id`. Active listings allocate disjoint portions of that physical pool:

1. **Listing Allocation Cap (controlled database RPC):**
   - `SUM(asset_listings.quantity_offered WHERE asset_id = A AND status = 'active') <= assets.total_quantity`.
   - Every write that changes an active listing allocation or `assets.total_quantity` runs through a transaction-scoped RPC. The RPC locks affected assets first (ascending UUID), then affected listings (ascending UUID), recalculates the aggregate, and rejects over-allocation.
   - A row trigger must never acquire the asset lock: PostgreSQL has already locked the listing row before a row-level UPDATE trigger executes, which would invert the global lock order and risk deadlocks. Triggers may synchronize mirrors and perform non-locking validation only.
   - Pausing releases an allocation only after the RPC verifies no future confirmed rental blocks or approved transfer holds would be orphaned. Resuming rechecks the aggregate under the same locks.

2. **Rental Availability (`RENT`):**
   - A `RENT` listing has capacity `L.quantity_offered` and belongs to asset `A` (`A.total_quantity`).
   - On any `[p_start, p_end)` interval, available units for `L` equal:
     `available_rent_qty = LEAST(L.quantity_offered - peak_booking_blocks(listing_id, p_start, p_end), A.total_quantity - peak_all_active_blocks(asset_id, p_start, p_end) - active_transfer_holds(asset_id))`
   - Because `SUM(active quantity_offered) <= A.total_quantity`, `SELL`/`REUSE` active slices never encroach on `L.quantity_offered`, while `maintenance` and `internal_hold` blocks on `A` still constrain every listing sharing `A`.

3. **Sale & Reuse Commitments (`SELL` and `REUSE`):**
   - **Pending (`status = 'pending'`):** Advisory enquiry/offer only; holds zero stock.
   - **Approved (`status = 'approved'`):** Commits `requested_quantity` against the listing while handover/transfer is coordinated. Remaining offerable stock on `L` is:
     `available_transfer_qty = L.quantity_offered - SUM(requests.requested_quantity WHERE listing_id = L.id AND request_path IN ('SELL', 'REUSE') AND status = 'approved')`
     Approving a `SELL`/`REUSE` request requires `requested_quantity <= available_transfer_qty` AND ensures `A.total_quantity - new_committed_total >= peak_future_bookings_and_holds(A.id)`.
   - **Completed (`status = 'completed'`):** Execute through `complete_transfer_request` in one transaction, locking `assets` → `asset_listings` → `requests`:
     1. Revalidate the approved hold and ensure transferred quantity equals request quantity.
     2. Decrement `assets.total_quantity := assets.total_quantity - transferred_quantity`.
     3. Decrement `asset_listings.quantity_offered := asset_listings.quantity_offered - transferred_quantity`. If the result is `0`, close the listing and keep `min_order_quantity = 1`; never set it to `0`. If the result is positive but below the existing minimum, set the minimum to the new positive quantity.
     4. Insert an immutable ledger row into `inventory_movements` with movement type and `request_path` matching the request, negative transfer delta, and `balance_after` equal to the locked asset's new quantity. Composite foreign keys bind it to the exact source listing, asset, owner organization, and request.
     5. Insert `asset_events` row and notify `requester_org_id`.
   - **Cancelled (`status = 'cancelled'`):** Cancelling an `approved` `SELL`/`REUSE` request prior to completion releases its committed quantity back to `L` with zero change to `assets.total_quantity`.

### 5.2 Request State Machine & Path-Specific Transitions
Enforced by a `BEFORE INSERT OR UPDATE` trigger (`enforce_request_workflow`) on `public.requests`:

| Path | Allowed Transitions | Forbidden Transitions |
| --- | --- | --- |
| **All paths (Insert)** | Must initialize with `status = 'pending'`, `transferred_quantity = 0`, `completed_at IS NULL`, `reviewed_by IS NULL`, targeting `asset_listings.status = 'active'` | Inserting pre-approved or completed requests |
| **`RENT`** | `pending → approved` (atomic reservation RPC only)<br>`pending → declined` (owner)<br>`pending → cancelled` (requester)<br>`approved → cancelled` (only synced from `bookings.status = 'cancelled'`)<br>`approved → completed` (only synced from `bookings.status = 'returned'`) | `pending → completed`<br>Manual `approved → cancelled/completed` bypassing `bookings` |
| **`SELL` / `REUSE`** | `pending → approved` (owner, after capacity hold check)<br>`pending → declined` (owner)<br>`pending → cancelled` (requester)<br>`approved → completed` (owner, atomic inventory deduction + ledger)<br>`approved → cancelled` (owner/requester prior to completion) | `pending → completed` (must pass `approved` hold verification)<br>Creating any row in `bookings` |
| **Terminal (`declined`, `cancelled`, `completed`)** | None (immutable final states) | Any further status or quantity mutation |

---

## 6. Concurrency-Safe Rental & Transfer Locking

All capacity-sensitive operations use one global lock order in a single PostgreSQL transaction: affected `assets` rows (ascending UUID) → affected `asset_listings` rows (ascending UUID) → affected `requests` rows (ascending UUID) → `bookings` → `availability_blocks`. An unlocked lookup may discover parent IDs, but after locks are acquired the RPC rereads and revalidates all rows. Never lock a request first and then acquire its asset/listing locks.

Capacity-changing listing writes, stock changes, transfer approvals/completions/cancellations, rental approvals, booking transitions, and maintenance/internal holds execute only through narrowly scoped PostgreSQL RPCs. RPCs derive the actor from `auth.uid()`, verify active membership and role, use `SET search_path = ''` with fully qualified object names, revoke EXECUTE from `PUBLIC`, and grant only the required authenticated execution. Vercel invokes these RPCs with the caller's verified user JWT; it must not bypass domain workflows with direct service-role table writes. Triggers are validators/mirror synchronizers, not lock managers.

1. **Rental Approval (`approve_rental_request`):**
   - Performs an unlocked lookup to discover parent IDs; locks asset, listing, then request; rereads and verifies `status = 'pending'` and `request_path = 'RENT'`.
   - Checks asset operational state, listing active state, and inclusive availability-window bounds.
   - Computes peak simultaneous allocation across `[start_date, end_date)` using boundary-point sweep-line evaluation over active `availability_blocks` (`WHERE is_active = true AND date_span && daterange(start_date, end_date, '[)')`) — ensuring non-overlapping adjacent bookings (`[Dec 10, Dec 12)` and `[Dec 12, Dec 14)`) take `MAX`, not `SUM`.
   - Verifies both:
     - Listing-scoped booking peak + `requested_quantity` `<=` `asset_listings.quantity_offered`, AND
     - Asset-wide active block peak + approved `SELL`/`REUSE` transfer holds + `requested_quantity` `<=` `assets.total_quantity`.
   - In the same transaction, first performs the guarded `requests.status = 'approved'` transition, then inserts the `bookings` and `availability_blocks` rows, writes `asset_events`, and emits notification. This satisfies the booking insert guard requiring an approved parent request; any failure rolls back the whole transaction.
2. **Booking State Sync & Trigger Enforcement:**
   - Booking state changes are issued only by a transition RPC using the global lock order. A `BEFORE` trigger prevents changing request-bound quantity/date/party fields after creation and validates allowed status transitions.
   - An `AFTER` trigger synchronizes the linked availability block and request status once. The transition RPC uses a transaction-local guard for the synchronized request update; triggers must not recursively invoke the RPC or update the originating row. Returning a booking completes its RENT request in the same transaction.
3. **Maintenance Holds & Capacity Reductions:**
   - Creation, resizing, and removal of maintenance/internal holds, asset stock reductions, listing quantity reductions, and listing pause/close operations use RPCs with the global lock order. Each checks current and future rental blocks and approved transfer commitments before commit.

---

## 7. Indexing Strategy

### Marketplace Discovery & SmartMatch Indexes
- `idx_asset_listings_marketplace`: Partial composite B-tree on `public.asset_listings (listing_path, category_slug, public_city, condition_grade, rate_amount) WHERE status = 'active' AND visibility = 'marketplace'`.
- `idx_asset_listings_specs_gin`: Partial GIN index on `public.asset_listings USING gin (specifications) WHERE status = 'active' AND visibility = 'marketplace'`.
- `idx_asset_listings_org_status`: B-tree on `public.asset_listings (organization_id, status, updated_at DESC)`.
- `idx_asset_listings_avail_window`: Partial B-tree on `public.asset_listings (available_from, available_until) WHERE status = 'active'`.

### Rental Availability, Inventory & Operations Indexes
- `idx_availability_blocks_active_span`: Partial GiST index on `public.availability_blocks USING gist (asset_id, date_span) WHERE is_active` (via `btree_gist`).
- `idx_bookings_listing_active_dates`: Partial B-tree on `public.bookings (listing_id, start_date, end_date) WHERE status IN ('confirmed', 'handed_over')`.
- `idx_bookings_owner_status_dates`: B-tree on `public.bookings (owner_org_id, status, start_date, end_date)`.
- `idx_bookings_requester_status_dates`: B-tree on `public.bookings (requester_org_id, status, start_date, end_date)`.
- `idx_inventory_movements_asset_created`: B-tree on `public.inventory_movements (asset_id, created_at DESC)`.
- `idx_org_members_user_active`: Partial B-tree on `public.organization_members (user_id, organization_id, role) WHERE status = 'active'`.
- `idx_requests_owner_status`: B-tree on `public.requests (owner_org_id, status, created_at DESC)`.
- `idx_requests_requester_status`: B-tree on `public.requests (requester_org_id, status, created_at DESC)`.
- `idx_requests_listing_active_hold`: Partial B-tree on `public.requests (listing_id, request_path) WHERE status = 'approved'`.
- `idx_requests_req_item`: Partial B-tree on `public.requests (requirement_item_id, status) WHERE requirement_item_id IS NOT NULL`.
- `idx_requirements_org_status`: B-tree on `public.requirements (requester_org_id, status, created_at DESC)`.
- `idx_requirement_items_req_cat`: B-tree on `public.requirement_items (requirement_id, category_slug)`.
- `idx_notifications_org_unread`: Partial B-tree on `public.notifications (organization_id, created_at DESC) WHERE read_at IS NULL`.
- `idx_asset_events_asset_created`: B-tree on `public.asset_events (asset_id, created_at DESC)`.

---

## 8. SQL Privileges (`GRANT`/`REVOKE`), Public/Private Boundaries & RLS

### 8.1 SQL Privileges vs. RLS (Two Distinct Security Controls)
In PostgreSQL, **SQL privileges (`GRANT` / `REVOKE`)** decide whether a database role (`anon`, `authenticated`, `service_role`) is permitted to touch a table, column, or function at all, whereas **Row Level Security (`RLS`)** filters which rows a role with table privileges may inspect or mutate.
- Revoking `INSERT`, `UPDATE`, `DELETE`, or `SELECT` removes that capability even if an RLS policy exists.
- Column-level grants (e.g., revoking table-wide `UPDATE` on `notifications` and granting only `UPDATE (read_at)`) stop clients from tampering with protected columns like `title`, `body`, or `organization_id`.
- `REVOKE ALL ON SCHEMA public` / default table revocations ensure new objects never inherit permissive `PUBLIC` defaults.

### 8.2 Anonymous vs. Authenticated Marketplace Discovery
- **`anon` (unauthenticated visitors):** Read-only discovery of `asset_categories` and active marketplace listings. Revoke table-level `SELECT` on `asset_listings` and grant only this column allowlist: `id` (public opaque handle), `title`, `summary`, `category_slug`, `condition_grade`, `owner_display_name`, `public_city`, `public_region`, `public_country`, `visibility`, `status`, `quantity_offered`, `min_order_quantity`, `rate_amount`, `rate_unit`, `currency`, `min_rental_days`, `max_rental_days`, `delivery_mode`, `service_area`, `terms_notes`, `available_from`, `available_until`, and `published_at`. Never grant `asset_id`, `organization_id`, `created_by`, or private organization/asset fields. RLS restricts rows to active marketplace listings. Anonymous access to other business tables remains denied.
- **`authenticated` (signed-in users):** All `anon` discovery capabilities, plus org-scoped operations governed by active `organization_members` RLS and column-level privileges. Checking date-range availability, running SmartMatch, creating/approving requests, and viewing private asset media go through authenticated endpoints/functions.

### 8.3 `GRANT` / `REVOKE` Matrix

The migration must revoke table-level `SELECT` on `asset_listings` from `anon` before granting the allowlisted columns above; a table-level grant would expose every column. Revoke direct authenticated INSERT/UPDATE/DELETE on capacity-sensitive tables (`asset_listings`, `inventory_movements`, `requests`, `bookings`, `availability_blocks`) and on inventory/ownership columns of `assets`; expose only the required RPC EXECUTE privileges. `service_role` remains server-only and must use domain RPCs for capacity-changing operations.

| Object | `anon` | `authenticated` | `service_role` (Vercel Server Functions Only) |
| --- | --- | --- | --- |
| `asset_categories` | `SELECT` | `SELECT` | `ALL` |
| `asset_listings` | Column-level `SELECT` only (RLS: active + marketplace only) | `SELECT`; writes via capacity RPCs only | `SELECT` + RPC EXECUTE |
| `organizations` | **NONE** | `SELECT`, `UPDATE` (RLS: active members / `owner`+`admin`; `INSERT`/`DELETE` revoked — created via server API) | `ALL` |
| `profiles` | **NONE** | `SELECT`, `INSERT`, `UPDATE` (RLS: `id = auth.uid()`) | `ALL` |
| `organization_members` | **NONE** | `SELECT` (RLS: own row `user_id = auth.uid()`; org roster via server API) | `SELECT` + membership RPC EXECUTE |
| `assets` | **NONE** | `SELECT`; inventory quantity and ownership changes via RPC only | `SELECT` + RPC EXECUTE |
| `asset_media` | **NONE** | `SELECT`, `INSERT`, `UPDATE`, `DELETE` (RLS: owner org roles) | `ALL` |
| `inventory_movements` | **NONE** | `SELECT` only; writes through controlled ledger RPCs; UPDATE/DELETE revoked | `SELECT` + ledger RPC EXECUTE |
| `requirements` & `requirement_items` | **NONE** | `SELECT`, `INSERT`, `UPDATE`, `DELETE` (RLS: requester org roles) | `ALL` |
| `smartmatch_results` | **NONE** | `SELECT` (RLS: requester org members; writes server-only) | `ALL` |
| `requests` | **NONE** | `SELECT`; INSERT and state transitions via authenticated RPCs | `SELECT` + request RPC EXECUTE |
| `bookings` | **NONE** | `SELECT` only; mutations via transition RPCs | `SELECT` + booking RPC EXECUTE |
| `availability_blocks` | **NONE** | `SELECT` only; all mutations via capacity/booking RPCs | `SELECT` + capacity RPC EXECUTE |
| `asset_events` | **NONE** | `SELECT` (RLS: owner org members; append-only server/trigger writes) | `ALL` |
| `notifications` | **NONE** | `SELECT`, `UPDATE (read_at)` ONLY (`INSERT`/`DELETE`/full `UPDATE` revoked) | `ALL` |

*(Note: `service_role` / `SUPABASE_SECRET_KEY` is strictly confined to Vercel serverless runtime environment variables and is never exposed in `VITE_*` variables or browser bundles.)*


**Schema role setup:** Create `assetloop_rpc_owner` as a `NOLOGIN NOBYPASSRLS` role; it must not own protected tables. Grant it only the table, sequence, and function privileges required by approved RPCs, plus narrowly scoped RLS policies. Revoke direct INSERT/UPDATE/DELETE on capacity-sensitive tables from `anon`, `authenticated`, `service_role`, and `PUBLIC`. Grant `USAGE` on schema `public` to browser roles after schema-level revocation, then grant only the exact table/column privileges listed here. Configure default privileges so future objects do not silently inherit PUBLIC access.

### 8.4 RLS Policy & Anti-Spoofing Design
- RLS is **enabled and forced** (`ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`) on all 16 tables in `public`.
- Ordinary browser CRUD policies evaluate membership under `SECURITY INVOKER`; organization roster operations use membership RPCs to avoid recursive policies.
- Capacity and membership RPCs are narrowly scoped `SECURITY DEFINER` functions owned by a dedicated `assetloop_rpc_owner` role (`NOLOGIN`, `NOBYPASSRLS`) that is not a table owner and has only required DML privileges. Grant that role narrowly scoped RLS policies on the required tables. Every RPC independently derives `actor_user_id = auth.uid()`, verifies active membership and role, validates all IDs and transitions, and rejects a null actor. Do not rely on RLS as the authorization check inside a definer function. Set `search_path = ''`, fully qualify all objects, revoke EXECUTE from `PUBLIC`, and grant EXECUTE only to `authenticated` for specific RPCs. The other definer function is the hardened `auth.users` signup trigger `handle_new_user`.
- Revoke direct capacity-table DML from `service_role` as well as browser roles. Vercel invokes RPCs with the caller's verified JWT; service-role credentials must not bypass the RPC boundary.

---

## 9. Operations Assigned to Secure Vercel Server Functions

Privileged, multi-step, cross-organization, and secret-dependent workflows execute in Vercel Serverless Functions. **Every privileged Vercel endpoint must independently perform four mandatory checks before writing or returning private data:**
1. **Verify JWT Identity:** Validate the Bearer token signature, expiration (`exp`), and issuer using `SUPABASE_JWKS_URL` (or Supabase Auth verification) to derive `actorUserId = sub`. Reject missing/invalid tokens with `401`.
2. **Verify Active Membership:** Query `organization_members` using `SUPABASE_SECRET_KEY` for `(organization_id, user_id = actorUserId, status = 'active')`, deriving the authorized organization and role server-side (never trusting client body `organization_id`, `user_id`, or `role` claims).
3. **Enforce Required Role:** Confirm the member's `role` satisfies the endpoint's permission level (`owner`/`admin`/`manager`/`member`), returning `403` otherwise.
4. **Execute Atomic Domain Logic:** Perform state transitions, availability locks, ledger inserts, and cross-org notifications atomically.

| Endpoint / Operation | Responsibilities |
| --- | --- |
| `POST /api/organizations` & `POST /api/organizations/:id/invitations` | Upserts caller `profiles`, creates `organizations` + initial active `owner` membership atomically; validates `owner`/`admin` role for member management. |
| `GET /api/marketplace/listings/:id/availability` | Returns available integer unit count for `[start_date, end_date)` without exposing private `bookings`, `requester_org_id`, or `availability_blocks.reason`. |
| `POST /api/requests` | Verifies requester org membership, validates listing active state, dates, quantities, and requirement linkage, inserts `requests`, and notifies `owner_org_id`. |
| `POST /api/requests/:id/approve` & `/decline` | Verifies owner org `owner`/`admin`/`manager` role; for `RENT`, calls `approve_rental_request` atomic reservation transaction; for `SELL`/`REUSE`, verifies capacity and sets `approved` hold; notifies requester org. |
| `POST /api/requests/:id/complete` | Verifies owner org `owner`/`admin`/`manager` role on `approved` `SELL`/`REUSE` request; atomically updates `requests.status = 'completed'`, `transferred_quantity`, `assets.total_quantity`, `asset_listings.quantity_offered`, inserts `inventory_movements`, logs `asset_events`, and notifies requester org. |
| `POST /api/bookings/:id/transition` | Verifies owner org `owner`/`admin`/`manager` role; enforces `confirmed → handed_over → returned / cancelled`; updates linked `availability_blocks.is_active` and `requests.status`; notifies counterparty. |
| `POST /api/smartmatch/evaluate` | Verifies requester org membership, runs deterministic SmartMatch across eligible active listings and date-range availability, persists `smartmatch_results`, and returns ranked explanations. |
| `POST /api/assets/:id/media-url` | Verifies owner org membership or active/confirmed booking access before minting short-lived signed Storage URLs for private `asset-media` objects. |

---

## 10. Deterministic SmartMatch & Partial Fulfillment Tracking

SmartMatch is **100% deterministic, rule-based, and explainable**. It makes no AI claims and never invents availability, stock, or prices.

### Deterministic Pipeline
For a `requirements` record and each child `requirement_items` row:

1. **Hard Eligibility Filtering (Recorded in `failed_constraints`):**
   - `asset_listings.status = 'active'` and (`visibility = 'marketplace'` OR `organization_id = requester_org_id` for internal reuse).
   - `listing_path = requirement.utilization_path` and `category_slug = item.category_slug`.
   - `condition_grade` meets or exceeds `item.min_condition_grade` (`new > like_new > good > fair`).
   - `specifications @> item.required_specs` satisfied.
   - Inclusive window `[available_from, available_until]` covers `[start_date, end_date)` (`start_date >= available_from` and `(end_date - 1) <= available_until`).
   - **Real Capacity Check:**
     - `RENT`: `available_qty = available_rent_qty(listing_id, start_date, end_date)` (accounting for active bookings, maintenance/internal holds, and pending transfer commitments).
     - `SELL` / `REUSE`: `available_qty = available_transfer_qty(listing_id)` (accounting for approved pending transfers and active rental/maintenance constraints).
   - If `item.max_unit_budget` is present, listing currency must exactly equal the parent requirement currency. Currency mismatch is a failed eligibility constraint; no implicit FX conversion is performed. Candidate is ineligible if `available_qty <= 0`, `available_qty < min_order_quantity`, or a same-currency price exceeds `item.max_unit_budget`.
2. **Deterministic Scoring (0–100):**
   - **Quantity Coverage (40 pts):** `40` if `available_qty >= remaining_needed`; proportional `40 * (available_qty / remaining_needed)` otherwise.
   - **Location Fit (25 pts):** Same city (`25`), same region (`15`), same country (`5`).
   - **Budget Fit (20 pts):** Lower cost relative to `max_unit_budget` only after exact currency equality; a free `REUSE` transfer is zero-capex but still records an explicit currency. Currency-incompatible candidates are excluded before scoring.
   - **Condition & Verification (15 pts):** Condition grade score (`0–10`) plus verified org bonus (`5` only if `verification_status = 'verified'`).

### Partial SmartMatch Fulfillment Tracking
For bulk event requirements (e.g., `40 laptops`, `5 projectors`, `40 chairs`):
- `smartmatch_results` records `available_quantity`, `suggested_quantity = LEAST(available_quantity, remaining_needed)`, and `fulfillment_scope` (`'full'` vs `'partial'`) per `(requirement_item_id, listing_id)`.
- Requesters can submit **multiple `requests` rows** against different supplier listings referencing the **same** `requirement_item_id` (e.g., `25` laptops from Owner A + `15` laptops from Owner B).
- Per-item progress is computed deterministically from `requests`:
  - `committed_qty = SUM(requested_quantity WHERE requirement_item_id = item.id AND status IN ('approved', 'completed'))`
  - `pending_qty = SUM(requested_quantity WHERE requirement_item_id = item.id AND status = 'pending')`
  - `remaining_qty = GREATEST(item.required_quantity - committed_qty, 0)`
- The parent `requirements.status` transitions cleanly between `'open'` (0 committed), `'partially_fulfilled'` (some but not all items covered), and `'fulfilled'` (`committed_qty >= required_quantity` across every `requirement_item`).

#### Inventory Ledger Enforcement & Migration Ordering
- `inventory_movements` is append-only: install a `BEFORE UPDATE OR DELETE` trigger that raises an exception. Revoke UPDATE and DELETE from PUBLIC, anon, and authenticated; do not grant direct client INSERT. Only stock initialization, stock adjustment, and transfer-completion RPCs may insert ledger rows. Each RPC locks the asset first and changes `assets.total_quantity` plus the ledger in one transaction.
- `balance_after` is the locked asset quantity after applying `quantity_delta`. The RPC verifies prior balance plus delta equals `balance_after`, rejects negative balances, and ensures the opening initial-stock movement plus subsequent deltas reconcile to the current asset quantity. Browser roles cannot update `assets.total_quantity` directly.
- Because the ledger table precedes `requests` in the 16-table sequence, create it without the request FK initially. After `requests` and its composite unique key exist, add the listing and request composite foreign keys using ALTER TABLE. This ordering is intentional.

#### Capacity RPC Contract and Global Lock Order
- The only lock order is: affected `assets` rows ordered by UUID → affected `asset_listings` rows ordered by UUID → affected `requests` rows ordered by UUID → `bookings` → `availability_blocks`. Multi-asset/multi-listing workflows lock each set in deterministic UUID order.
- An unlocked lookup may discover parent IDs. After taking locks in the global order, reread and revalidate every parent, state, owner, path, quantity, date, and status. Abort if the relationship changed between lookup and lock acquisition.
- Capacity triggers must not acquire parent asset locks. PostgreSQL locks the target listing before a row-level UPDATE trigger runs; locking the asset inside that trigger reverses the global order and can deadlock. Triggers are limited to mirror synchronization, immutable-field checks, and defensive validation.
- Revoke direct authenticated INSERT/UPDATE/DELETE on `asset_listings`, `inventory_movements`, `requests`, `bookings`, and `availability_blocks`; revoke writes to `assets.total_quantity` and ownership fields. Grant only the required RPC EXECUTE privileges. The Vercel service-role key is not permission to bypass domain RPCs.
- Domain RPCs derive actor identity from `auth.uid()`, verify active membership and role in the database, use `SET search_path = ''` and fully qualified object names, revoke EXECUTE from PUBLIC, and grant only required authenticated execution. Vercel invokes them with the verified caller JWT; service-role credentials remain server-only for narrowly privileged reads/admin tasks.
- Rental approval updates the request to approved under its guarded transition, then inserts the booking and availability block in the same transaction. This satisfies the booking insert guard without exposing an intermediate committed state. Booking transition triggers synchronize the request/block once and never recursively invoke RPCs.

#### Membership Identity and Last-Owner Contract
- Existing membership rows cannot change `organization_id` or `user_id`; reject such updates in a trigger and RPC. Joining another organization creates a separate membership row after invitation acceptance.
- Membership RPCs lock the organization row before membership rows. All owner demotion, suspension, deletion, and replacement operations use this RPC. A defensive trigger confirms another active owner remains, preventing concurrent transactions from removing the last two owners.
- Owner replacement is one transaction: activate the replacement owner, then demote/remove the previous owner. At least one active owner remains at every statement boundary.

#### Marketplace Column and Currency Contract
- Anonymous listing reads expose only the explicit column allowlist in Section 8. `asset_id`, `organization_id`, creator IDs, private contact/address data, and internal audit fields are never granted to anon.
- Numeric budgets are comparable only when listing and requirement currencies match exactly. No implicit exchange-rate conversion is permitted in MVP. Currency mismatch is recorded as a failed constraint and the candidate is excluded before scoring.
- When `quantity_offered` reaches zero after SELL/REUSE completion, close the listing and retain `min_order_quantity = 1`; the closed-listing check permits the minimum to exceed offered quantity. Never set minimum quantity to zero.
---

## 11. Features Intentionally Deferred from MVP

Consistent with [Product Scope](product-scope.md), the following are excluded from the initial schema:
- Payment processing, invoicing, payouts, and escrow tables.
- Automated delivery/carrier dispatch and GPS telemetry tracking.
- Real-time chat rooms or video calls.
- AI valuation, demand forecasting, or photo condition grading.
- ERP, CMMS, or external procurement integrations.
- Automated KYB verification, legal contract signing, or insurance underwriting.
- Unverified carbon or ESG accounting tables.

---

## 12. MVP Decisions (Resolved)

1. **Pre-signup invitations:** Use Supabase Auth Admin `inviteUserByEmail` from the organization invitation endpoint after verifying an active owner/admin. Do not add a separate invitation-token table in MVP; add one later only if expiry, revocation, resend, and independent audit workflows require it.
2. **External REUSE receiving inventory:** Do not create recipient inventory automatically. The receiving organization explicitly registers the received quantity as a new asset after handover confirmation, preserving independent stock ledgers and preventing unverified inventory creation.
3. **Rental granularity:** Keep date-based rentals (`day`, `week`, `month`) for MVP. Hourly rentals are deferred and would require `timestamptz` boundaries and `tstzrange` availability semantics.
4. **Marketplace browsing:** Keep anonymous read-only discovery of active marketplace listings using the strict column allowlist and RLS policy in Section 8. Gate availability details, SmartMatch, requests, and private organization data behind authenticated membership.
