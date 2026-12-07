# AssetLoop — Database Schema & Security Design (Task 04A)

> **Status:** Proposed design for review (`docs/database-design.md`). No SQL migrations, database tables, or backend queries have been applied yet.  
> **Target Engine:** PostgreSQL 17 (Supabase)  
> **Related Docs:** [Product Scope](product-scope.md) · [Architecture](architecture.md)

---

## 1. Design Principles & Non-Negotiable Invariants

1. **Identity Source (`auth.users`):** Every user identity references Supabase `auth.users(id)`. Custom `profiles` and `organization_members` records never replace Supabase Auth as the source of authentication.
2. **Organization Isolation:** Business records (`assets`, `asset_listings`, `requests`, `bookings`, `availability_blocks`, `requirements`, `notifications`, `asset_events`) belong to an organization (`organizations.id`), never solely to an individual personal account.
3. **Never Trust Client-Supplied Organization IDs:** All authorization resolves the caller via `auth.uid()` (or a server-verified Supabase JWT via `SUPABASE_JWKS_URL`) and checks active membership in `organization_members`. Composite foreign keys prevent cross-organization mismatch between child and parent records.
4. **Strict Public vs. Private Data Boundary:** Marketplace browsing exposes only active, marketplace-visible offer metadata (`asset_listings` + non-sensitive organization summary). Internal inventory (`assets.serial_or_tag`, `assets.address_line`), draft/paused listings, operational blocks, requests, bookings, and private documents stay invisible to unauthenticated users and unrelated organizations.
5. **Atomic Rental Availability & Concurrency Safety:** Frontend availability checks are advisory only. Final rental approval must execute inside an atomic PostgreSQL transaction locking the parent `assets` row (`FOR UPDATE`), calculating peak concurrent usage across `[start_date, end_date)`, and inserting `bookings` + `availability_blocks` together so concurrent approvals can never oversell stock.
6. **Least-Privilege Security Functions:** Prefer `SECURITY INVOKER` + Row Level Security (RLS) and authenticated **Vercel server functions** (using `SUPABASE_SECRET_KEY` server-side only) over `SECURITY DEFINER` database functions. Never grant unrestricted public read/write access.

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
        ├── 1:N ──> asset_listings                       └── 1:N ──> requirement_items
        │               │                                                │
        │               ├── 1:N ──> requests <── 0..1 ───────────────────┘
        │               │              │
        │               │              └── 1 : 0..1 ──> bookings
        │               │                                  │
        │               └── 1:N ──> smartmatch_results     │
        │                                                  │
        └── 1:N ──> availability_blocks <── 0..1 ──────────┘
        │
        └── 1:N ──> asset_events (audit trail)
```

### Relationship & Cardinality Summary

| Relationship | Cardinality | Delete / Integrity Behavior |
| --- | --- | --- |
| `auth.users` → `profiles` | `1 : 0..1` | `ON DELETE CASCADE` |
| `organizations` ↔ `auth.users` via `organization_members` | `M : N` | Unique `(organization_id, user_id)` |
| `organizations` → `assets` | `1 : N` | `ON DELETE RESTRICT` while inventory exists |
| `asset_categories` → `assets` / `asset_listings` / `requirement_items` | `1 : N` | Canonical category slug FK (`ON DELETE RESTRICT`) |
| `assets` → `asset_media` | `1 : N` | `ON DELETE CASCADE` (metadata; Storage cleanup via server/job) |
| `assets` → `asset_listings` | `1 : N` | Composite FK `(asset_id, organization_id)` enforces same org |
| `organizations` → `requirements` | `1 : N` | `ON DELETE CASCADE` (`requester_org_id`) |
| `requirements` → `requirement_items` | `1 : N` | `ON DELETE CASCADE` |
| `asset_listings` → `requests` | `1 : N` | `ON DELETE RESTRICT` + composite FK `(listing_id, asset_id, owner_org_id)` |
| `requests` → `bookings` | `1 : 0..1` | `UNIQUE (request_id)` ensures one booking per approved request |
| `bookings` → `availability_blocks` | `1 : 0..1` | `UNIQUE (booking_id)` ties confirmed reservation to date span |
| `assets` → `availability_blocks` | `1 : N` | Covers both confirmed bookings and maintenance/internal holds |
| `assets` → `asset_events` | `1 : N` | Append-only operational audit trail |
| `organizations` → `notifications` | `1 : N` | Org-scoped (optionally targeted to `recipient_user_id`) |

---

## 3. Organization Membership & Role Model

Every member row in `organization_members` carries a single role (`owner`, `admin`, `manager`, `member`, `viewer`) and status (`invited`, `active`, `suspended`). Only `status = 'active'` rows confer permissions in RLS policies.

| Role | Org & Member Admin | Asset & Listing CRUD | Approve/Decline Requests & Bookings | Submit Requirements & Requests | Read Analytics & Reports |
| --- | --- | --- | --- | --- | --- |
| `owner` | Full (including billing/delete) | Full | Full | Full | Full |
| `admin` | Invite/manage non-owners | Full | Full | Full | Full |
| `manager` | None | Create / edit / pause | Approve / decline / handover / return | Full | Full |
| `member` | None | Create / edit draft assets | None (submit only) | Create requirements & requests | Standard org view |
| `viewer` | None | Read-only | Read-only | Read-only | Read-only |

---

## 4. Normalized PostgreSQL Schema Specification

Required PostgreSQL extensions (supported in PostgreSQL 17):
- `pgcrypto` (or built-in `gen_random_uuid()`)
- `btree_gist` (for composite GiST indexing `(asset_id, date_span)` on `availability_blocks`)

### 4.1 `organizations`
Stores B2B organization workspaces. Private fields (such as `contact_email`) are accessible only to active members; public marketplace views project only `id`, `name`, `city`, `region`, `country_code`, and `verification_status`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `name` | `text` | `NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 140)` | Display name |
| `slug` | `text` | `NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')` | URL-safe slug |
| `organization_type` | `text` | `NOT NULL CHECK (organization_type IN ('business', 'startup', 'institution', 'event_organizer', 'coworking'))` | |
| `city` | `text` | | Primary operating city |
| `region` | `text` | | State/province |
| `country_code` | `char(2)` | `NOT NULL DEFAULT 'US' CHECK (country_code ~ '^[A-Z]{2}$')` | ISO 3166-1 alpha-2 |
| `contact_email` | `text` | | **Private** to org & counterparties |
| `verification_status` | `text` | `NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified'))` | Never auto-set `'verified'` |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | Creator user |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | Managed by trigger |

### 4.2 `profiles`
1:1 profile linked to `auth.users`.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` | Matches `auth.uid()` |
| `full_name` | `text` | `NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 120)` | |
| `job_title` | `text` | | |
| `phone` | `text` | | **Private** |
| `default_organization_id` | `uuid` | `REFERENCES public.organizations(id) ON DELETE SET NULL` | Must also belong to user in app flow |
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
| `joined_at` | `timestamptz` | | Set when invitation accepted |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `UNIQUE (organization_id, user_id)` | One role per user per org |

### 4.4 `asset_categories`
Canonical reference taxonomy for inventory and deterministic SmartMatch filtering.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `slug` | `text` | `PRIMARY KEY CHECK (slug ~ '^[a-z0-9_]+$')` | e.g., `laptops`, `projectors`, `seating` |
| `display_name` | `text` | `NOT NULL UNIQUE` | Human-readable label |
| `parent_slug` | `text` | `REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | Optional hierarchy |
| `sort_order` | `integer` | `NOT NULL DEFAULT 0` | |

### 4.5 `assets`
Private internal inventory registry owned by an organization. Strictly restricted to members of `organization_id` so internal tags, exact warehouse street addresses, and retired/maintenance units never leak publicly.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `organization_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT` | Owner org |
| `sku` | `text` | `NOT NULL CHECK (char_length(btrim(sku)) BETWEEN 1 AND 64)` | Org-internal SKU |
| `name` | `text` | `NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160)` | |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | |
| `description` | `text` | | |
| `specifications` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Structured specs (`ram_gb`, `lumens`, etc.) |
| `condition_grade` | `text` | `NOT NULL CHECK (condition_grade IN ('new', 'like_new', 'good', 'fair', 'needs_service'))` | |
| `total_quantity` | `integer` | `NOT NULL CHECK (total_quantity >= 1)` | Total physical stock owned |
| `operational_status` | `text` | `NOT NULL DEFAULT 'active' CHECK (operational_status IN ('active', 'maintenance', 'retired'))` | |
| `location_city` | `text` | `NOT NULL` | |
| `location_region` | `text` | | |
| `location_country` | `char(2)` | `NOT NULL DEFAULT 'US'` | |
| `address_line` | `text` | | **Private** street/dock address |
| `serial_or_tag` | `text` | | **Private** asset tag/serial |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `UNIQUE (organization_id, sku)` | Unique SKU per org |
| | | `UNIQUE (id, organization_id)` | Target for composite FKs |

### 4.6 `asset_media`
Metadata referencing objects stored in a **private-by-default** Supabase Storage bucket (`asset-media`).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | |
| `storage_bucket` | `text` | `NOT NULL DEFAULT 'asset-media'` | Private bucket |
| `storage_path` | `text` | `NOT NULL UNIQUE` | `<organization_id>/<asset_id>/<uuid>.<ext>` |
| `media_kind` | `text` | `NOT NULL CHECK (media_kind IN ('photo', 'inspection_report', 'manual'))` | |
| `is_listing_cover` | `boolean` | `NOT NULL DEFAULT false` | Cover photo flag |
| `uploaded_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | Prevents cross-org attachment |

### 4.7 `asset_listings`
Publicly discoverable (when `visibility = 'marketplace'` and `status = 'active'`) or organization-internal (`visibility = 'organization'`) offers across `RENT`, `SELL`, and `REUSE`. Stores curated public-safe display columns (`category_slug`, `condition_grade`, `public_city`, `public_region`, `owner_display_name`, `specifications`) so marketplace search never requires direct `SELECT` access on private `assets` or `organizations` rows.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | Owner org |
| `listing_path` | `text` | `NOT NULL CHECK (listing_path IN ('RENT', 'SELL', 'REUSE'))` | Utilization path |
| `title` | `text` | `NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 180)` | |
| `summary` | `text` | | Public listing summary |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | Indexed search key |
| `condition_grade` | `text` | `NOT NULL CHECK (condition_grade IN ('new', 'like_new', 'good', 'fair'))` | `needs_service` cannot be actively listed |
| `specifications` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Marketplace-safe specs |
| `owner_display_name` | `text` | `NOT NULL` | Denormalized public org name (synced on org rename) |
| `public_city` | `text` | `NOT NULL` | City only (no street address) |
| `public_region` | `text` | | State/region |
| `public_country` | `char(2)` | `NOT NULL DEFAULT 'US'` | |
| `visibility` | `text` | `NOT NULL DEFAULT 'organization' CHECK (visibility IN ('organization', 'marketplace'))` | Public discovery gate |
| `status` | `text` | `NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'closed'))` | |
| `quantity_offered` | `integer` | `NOT NULL CHECK (quantity_offered >= 1)` | Must be `<= assets.total_quantity` (enforced by trigger/RPC) |
| `min_order_quantity` | `integer` | `NOT NULL DEFAULT 1 CHECK (min_order_quantity >= 1)` | |
| `rate_amount` | `numeric(12, 2)` | `CHECK (rate_amount IS NULL OR rate_amount >= 0)` | |
| `rate_unit` | `text` | `NOT NULL CHECK (rate_unit IN ('hour', 'day', 'week', 'month', 'unit_sale', 'lot_sale', 'free_transfer', 'cost_recovery'))` | |
| `currency` | `char(3)` | `NOT NULL DEFAULT 'USD'` | |
| `min_rental_days` | `integer` | `CHECK (min_rental_days IS NULL OR min_rental_days >= 1)` | |
| `max_rental_days` | `integer` | `CHECK (max_rental_days IS NULL OR max_rental_days >= 1)` | |
| `delivery_mode` | `text` | `NOT NULL DEFAULT 'pickup_only' CHECK (delivery_mode IN ('pickup_only', 'delivery_available', 'both'))` | |
| `service_area` | `text` | | Delivery/pickup zone |
| `terms_notes` | `text` | | Permitted use / handover rules |
| `available_from` | `date` | | Optional listing window start |
| `available_until` | `date` | | Optional listing window end (inclusive display / `[)` bound) |
| `published_at` | `timestamptz` | | |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | Prevents org spoofing |
| | | `UNIQUE (id, asset_id, organization_id)` | Target for `requests`/`bookings` |
| | | `CHECK (min_order_quantity <= quantity_offered)` | |
| | | `CHECK (available_until IS NULL OR available_from IS NULL OR available_until >= available_from)` | |
| | | `CHECK (max_rental_days IS NULL OR min_rental_days IS NULL OR max_rental_days >= min_rental_days)` | |
| | | `CHECK ((listing_path = 'RENT' AND rate_amount IS NOT NULL AND rate_unit IN ('hour', 'day', 'week', 'month')) OR (listing_path = 'SELL' AND rate_amount IS NOT NULL AND rate_unit IN ('unit_sale', 'lot_sale')) OR (listing_path = 'REUSE' AND rate_unit IN ('free_transfer', 'cost_recovery')))` | Path-specific rate validation |

### 4.8 `requirements` & `requirement_items`
Structured, multi-line requirements for startups, businesses, and event organizers (e.g., 40 laptops + 5 projectors + 40 chairs for a 2-day event).

#### `requirements`

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requester_org_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE` | Private to requester org |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `title` | `text` | `NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 180)` | |
| `utilization_path` | `text` | `NOT NULL CHECK (utilization_path IN ('RENT', 'SELL', 'REUSE'))` | |
| `event_or_project_name` | `text` | | e.g., `"Annual Hackathon 2026"` |
| `start_date` | `date` | | Required for `RENT` (inclusive) |
| `end_date` | `date` | | Required for `RENT` (exclusive) |
| `target_city` | `text` | `NOT NULL` | |
| `target_region` | `text` | | |
| `budget_ceiling` | `numeric(12, 2)` | `CHECK (budget_ceiling IS NULL OR budget_ceiling >= 0)` | Optional total budget |
| `currency` | `char(3)` | `NOT NULL DEFAULT 'USD'` | |
| `status` | `text` | `NOT NULL DEFAULT 'open' CHECK (status IN ('draft', 'open', 'partially_fulfilled', 'fulfilled', 'cancelled'))` | |
| `notes` | `text` | | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `CHECK ((utilization_path <> 'RENT' AND (start_date IS NULL OR end_date IS NULL OR end_date > start_date)) OR (utilization_path = 'RENT' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date))` | Date integrity |

#### `requirement_items`

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requirement_id` | `uuid` | `NOT NULL REFERENCES public.requirements(id) ON DELETE CASCADE` | |
| `category_slug` | `text` | `NOT NULL REFERENCES public.asset_categories(slug) ON DELETE RESTRICT` | |
| `item_label` | `text` | `NOT NULL CHECK (char_length(btrim(item_label)) >= 2)` | e.g., `"Laptop"`, `"Projector"` |
| `required_quantity` | `integer` | `NOT NULL CHECK (required_quantity >= 1)` | |
| `min_condition_grade` | `text` | `CHECK (min_condition_grade IN ('new', 'like_new', 'good', 'fair'))` | |
| `required_specs` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Deterministic spec filter |
| `max_unit_budget` | `numeric(12, 2)` | `CHECK (max_unit_budget IS NULL OR max_unit_budget >= 0)` | |
| `sort_order` | `integer` | `NOT NULL DEFAULT 0` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 4.9 `smartmatch_results`
Persisted deterministic match explanations generated per requirement line item (written via server-side SmartMatch evaluation).

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `requirement_item_id` | `uuid` | `NOT NULL REFERENCES public.requirement_items(id) ON DELETE CASCADE` | |
| `listing_id` | `uuid` | `NOT NULL REFERENCES public.asset_listings(id) ON DELETE CASCADE` | |
| `eligible` | `boolean` | `NOT NULL` | Hard-constraint pass/fail |
| `available_quantity` | `integer` | `NOT NULL CHECK (available_quantity >= 0)` | Verified at `computed_at` |
| `score` | `numeric(5, 2)` | `NOT NULL CHECK (score BETWEEN 0 AND 100)` | Deterministic score |
| `match_reasons` | `jsonb` | `NOT NULL DEFAULT '[]'::jsonb` | Explainable passed criteria |
| `failed_constraints` | `jsonb` | `NOT NULL DEFAULT '[]'::jsonb` | Explainable disqualifiers |
| `computed_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `UNIQUE (requirement_item_id, listing_id)` | Upsert per evaluation run |

### 4.10 `requests`
Unified requester-to-owner workflow records for `RENT` requests, `SELL` enquiries/offers, and `REUSE` transfer requests.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `listing_id` | `uuid` | `NOT NULL` | |
| `asset_id` | `uuid` | `NOT NULL` | Derived from listing |
| `owner_org_id` | `uuid` | `NOT NULL` | Derived from listing |
| `requester_org_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT` | Derived from verified caller membership |
| `requester_user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | Must equal `auth.uid()` on insert |
| `requirement_item_id` | `uuid` | `REFERENCES public.requirement_items(id) ON DELETE SET NULL` | Optional SmartMatch link |
| `request_path` | `text` | `NOT NULL CHECK (request_path IN ('RENT', 'SELL', 'REUSE'))` | Must match `asset_listings.listing_path` |
| `requested_quantity` | `integer` | `NOT NULL CHECK (requested_quantity >= 1)` | |
| `start_date` | `date` | | Required for `RENT` (inclusive) |
| `end_date` | `date` | | Required for `RENT` (exclusive) |
| `proposed_amount` | `numeric(12, 2)` | `CHECK (proposed_amount IS NULL OR proposed_amount >= 0)` | Offer / quoted amount |
| `currency` | `char(3)` | `NOT NULL DEFAULT 'USD'` | |
| `delivery_preference` | `text` | `NOT NULL DEFAULT 'pickup' CHECK (delivery_preference IN ('pickup', 'delivery'))` | |
| `delivery_location` | `text` | | Handover/delivery destination |
| `requester_notes` | `text` | | |
| `owner_decision_notes` | `text` | | |
| `status` | `text` | `NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled', 'completed'))` | |
| `reviewed_by` | `uuid` | `REFERENCES auth.users(id) ON DELETE SET NULL` | Owner org reviewer |
| `reviewed_at` | `timestamptz` | | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (listing_id, asset_id, owner_org_id) REFERENCES public.asset_listings(id, asset_id, organization_id) ON DELETE RESTRICT` | Prevents owner/asset spoofing |
| | | `CHECK ((request_path <> 'RENT' AND (start_date IS NULL OR end_date IS NULL OR end_date > start_date)) OR (request_path = 'RENT' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date))` | Date bounds invariant |
| | | `CHECK (request_path = 'REUSE' OR requester_org_id <> owner_org_id)` | Allows internal REUSE; blocks self-rent/sell |

### 4.11 `bookings`
Confirmed rental reservations. A `requests` row is **never** a confirmed booking until owner approval creates a `bookings` row inside an atomic reservation transaction.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `request_id` | `uuid` | `NOT NULL UNIQUE REFERENCES public.requests(id) ON DELETE RESTRICT` | 1:1 with approved rental request |
| `listing_id` | `uuid` | `NOT NULL` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `owner_org_id` | `uuid` | `NOT NULL` | |
| `requester_org_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT` | |
| `reserved_quantity` | `integer` | `NOT NULL CHECK (reserved_quantity >= 1)` | Locked unit count |
| `start_date` | `date` | `NOT NULL` | Inclusive |
| `end_date` | `date` | `NOT NULL` | Exclusive |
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
| **Table Constraints** | | `FOREIGN KEY (listing_id, asset_id, owner_org_id) REFERENCES public.asset_listings(id, asset_id, organization_id) ON DELETE RESTRICT` | |
| | | `CHECK (end_date > start_date)` | |

### 4.12 `availability_blocks`
Date-interval reservations (`block_type = 'booking'`) and owner holds (`'maintenance'`, `'internal_hold'`). Uses PostgreSQL `daterange(start_date, end_date, '[)')` (start-inclusive, end-exclusive) for exact overlap checks.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `organization_id` | `uuid` | `NOT NULL` | Owner org |
| `booking_id` | `uuid` | `UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE` | Non-null only for `'booking'` |
| `block_type` | `text` | `NOT NULL CHECK (block_type IN ('booking', 'maintenance', 'internal_hold'))` | |
| `blocked_quantity` | `integer` | `NOT NULL CHECK (blocked_quantity >= 1)` | Units consumed in span |
| `start_date` | `date` | `NOT NULL` | Inclusive |
| `end_date` | `date` | `NOT NULL` | Exclusive |
| `date_span` | `daterange` | `GENERATED ALWAYS AS (daterange(start_date, end_date, '[)')) STORED` | Half-open date span |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | Set `false` on `returned`/`cancelled` |
| `reason` | `text` | | **Private** to owner org |
| `created_by` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraints** | | `FOREIGN KEY (asset_id, organization_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | |
| | | `CHECK (end_date > start_date)` | |
| | | `CHECK ((block_type = 'booking' AND booking_id IS NOT NULL) OR (block_type <> 'booking' AND booking_id IS NULL))` | Link integrity |

### 4.13 `asset_events`
Append-only operational audit trail across listing lifecycle, booking state changes, sales completions, and reuse allocations.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `asset_id` | `uuid` | `NOT NULL` | |
| `owner_org_id` | `uuid` | `NOT NULL` | |
| `related_request_id` | `uuid` | `REFERENCES public.requests(id) ON DELETE SET NULL` | |
| `related_booking_id` | `uuid` | `REFERENCES public.bookings(id) ON DELETE SET NULL` | |
| `event_type` | `text` | `NOT NULL CHECK (event_type IN ('asset_created', 'listing_published', 'request_submitted', 'request_declined', 'booking_confirmed', 'booking_handed_over', 'booking_returned', 'booking_cancelled', 'sale_completed', 'reuse_completed', 'maintenance_blocked'))` | |
| `actor_user_id` | `uuid` | `NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT` | |
| `payload` | `jsonb` | `NOT NULL DEFAULT '{}'::jsonb` | Non-secret state metadata |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |
| **Table Constraint** | | `FOREIGN KEY (asset_id, owner_org_id) REFERENCES public.assets(id, organization_id) ON DELETE CASCADE` | Prevents cross-org audit mismatch |

### 4.14 `notifications`
In-app operational alerts scoped to an organization and optionally a target user.

| Column | Type | Constraints / Default | Notes |
| --- | --- | --- | --- |
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `organization_id` | `uuid` | `NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE` | Target org |
| `recipient_user_id` | `uuid` | `REFERENCES auth.users(id) ON DELETE CASCADE` | Optional specific recipient |
| `category` | `text` | `NOT NULL CHECK (category IN ('request', 'booking', 'smartmatch', 'asset', 'system'))` | |
| `tone` | `text` | `NOT NULL DEFAULT 'primary' CHECK (tone IN ('primary', 'teal', 'success', 'warning'))` | Matches UI tokens |
| `title` | `text` | `NOT NULL` | |
| `body` | `text` | `NOT NULL` | |
| `entity_type` | `text` | | e.g., `'request'`, `'booking'` |
| `entity_id` | `uuid` | | |
| `read_at` | `timestamptz` | | `NULL` = unread |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

---

## 5. Indexing Strategy

### Marketplace Discovery & SmartMatch Indexes
- `idx_asset_listings_marketplace_filter`: Partial composite B-tree on `public.asset_listings (listing_path, category_slug, public_city, condition_grade, rate_amount) WHERE status = 'active' AND visibility = 'marketplace'` — fast path/category/location/price filtering.
- `idx_asset_listings_specs_gin`: Partial GIN index on `public.asset_listings USING gin (specifications) WHERE status = 'active' AND visibility = 'marketplace'` — fast JSONB containment (`@>`) checks in SmartMatch.
- `idx_asset_listings_org_status`: B-tree on `public.asset_listings (organization_id, status, updated_at DESC)` — fast owner "My Assets" management.
- `idx_asset_listings_avail_window`: Partial B-tree on `public.asset_listings (available_from, available_until) WHERE status = 'active'`.

### Rental Availability & Concurrency Indexes
- `idx_availability_blocks_active_span`: Partial GiST index on `public.availability_blocks USING gist (asset_id, date_span) WHERE is_active` (via `btree_gist`) — accelerates `asset_id = $1 AND date_span && daterange($2, $3, '[)')` overlap queries.
- `idx_bookings_owner_status_dates`: B-tree on `public.bookings (owner_org_id, status, start_date, end_date)`.
- `idx_bookings_requester_status_dates`: B-tree on `public.bookings (requester_org_id, status, start_date, end_date)`.

### Operations, Requirements & Notifications Indexes
- `idx_org_members_user_active`: Partial B-tree on `public.organization_members (user_id, organization_id, role) WHERE status = 'active'` — fast RLS membership evaluation.
- `idx_requests_owner_status`: B-tree on `public.requests (owner_org_id, status, created_at DESC)`.
- `idx_requests_requester_status`: B-tree on `public.requests (requester_org_id, status, created_at DESC)`.
- `idx_requirements_org_status`: B-tree on `public.requirements (requester_org_id, status, created_at DESC)`.
- `idx_requirement_items_req_cat`: B-tree on `public.requirement_items (requirement_id, category_slug)`.
- `idx_notifications_org_unread`: Partial B-tree on `public.notifications (organization_id, created_at DESC) WHERE read_at IS NULL`.
- `idx_asset_events_asset_created`: B-tree on `public.asset_events (asset_id, created_at DESC)`.

---

## 6. Public vs. Private Data Classification

| Data Surface | Visibility | Enforcement Mechanism |
| --- | --- | --- |
| `asset_listings` (`status = 'active'` and `visibility = 'marketplace'`) | **Discoverable** (authenticated users; optional public browse) | RLS policy allows `SELECT` only when `status = 'active' AND visibility = 'marketplace'`. Contains city/region & public summary only — **no** street addresses or serial tags. |
| Computed date availability count for an active marketplace listing | **Discoverable** (integer count only) | Returned via a narrow read-only query/server endpoint; never exposes `bookings`, `requester_org_id`, or maintenance `reason`. |
| `asset_categories` | **Discoverable** | Read-only taxonomy lookup (`SELECT` for `anon`/`authenticated`). |
| `asset_listings` (`draft`, `paused`, `closed`, or `visibility = 'organization'`) | **Private to owner org** | RLS requires active `organization_members` membership in `organization_id`. |
| `assets` (`address_line`, `serial_or_tag`, `total_quantity`, `operational_status`) | **Private to owner org** | Strict owner-org-only RLS; never exposed in public marketplace queries. |
| `organizations` (`contact_email`, workspace metadata) | **Private to members** (counterparty contact shared only on approved requests/bookings via server view/API) | RLS restricts `organizations` rows to active `organization_members`. |
| `profiles`, `organization_members` | **Private** | `profiles` visible to self (and co-members via org membership); `organization_members` visible only to members of that org. |
| `asset_media` & Storage bucket `asset-media` | **Private by default** | Storage policies + RLS restrict reads/writes to owner org; short-lived signed URLs issued on demand for approved cover previews or active bookings. |
| `requirements`, `requirement_items`, `smartmatch_results` | **Private to requester org** | Only active members of `requirements.requester_org_id` may read/write. |
| `requests`, `bookings`, `asset_events` | **Private to owner & requester orgs** | RLS restricts `SELECT` to active members of `owner_org_id` or `requester_org_id` (`asset_events` restricted to `owner_org_id` and related booking counterparty where appropriate). |
| `availability_blocks` | **Private to owner org** | Contains internal maintenance reasons and booking ties; never directly readable by external orgs. |
| `notifications` | **Private to target org / recipient** | Visible only to active members of `organization_id` (and matching `recipient_user_id` when set). |

---

## 7. Organization-Scoped Row Level Security (RLS) Design

RLS is **enabled and forced** on every table in `public`.

### Membership Evaluation Without Casual `SECURITY DEFINER`
Because `organization_members` is itself protected by RLS, querying `organization_members` inside policies on other tables works cleanly in two ways:
1. **Direct `EXISTS` subquery on `organization_members`** (when `organization_members` allows `SELECT` where `user_id = auth.uid()`):
   - Every user can always read **their own** membership rows (`user_id = auth.uid() AND status = 'active'`).
   - Therefore, any table policy checking `EXISTS (SELECT 1 FROM public.organization_members m WHERE m.organization_id = <table>.organization_id AND m.user_id = auth.uid() AND m.status = 'active')` evaluates cleanly under **`SECURITY INVOKER`** with **zero** `SECURITY DEFINER` escalation and **zero** infinite recursion!
   - To allow `owner`/`admin` members to view *other* members of their same organization without recursion on `organization_members`, either:
     - Fetch full team rosters through an authenticated Vercel server function (`SUPABASE_SECRET_KEY` after verifying membership), **or**
     - Use a single minimal, hardened `SECURITY DEFINER` membership helper (`auth_has_org_role(p_org_id uuid, p_roles text[])` with `SET search_path = ''`, `STABLE`, checking `auth.uid()` directly against `public.organization_members`, `REVOKE ALL FROM PUBLIC`, `GRANT EXECUTE TO authenticated`) strictly for `organization_members` admin roster visibility.

### Policy Matrix Summary

| Table | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
| --- | --- | --- | --- | --- |
| `organizations` | Active members of `id` | Denied from browser (handled via Vercel server function so org + owner member are atomic) | `owner` / `admin` only | Denied (soft-archive / server-gated) |
| `profiles` | Self (`id = auth.uid()`) | Self (`id = auth.uid()`) | Self (`id = auth.uid()`) | Denied (cascade from `auth.users`) |
| `organization_members` | Self (`user_id = auth.uid()`); full org roster via server API or hardened role check | `owner` / `admin` via server function / invite flow | `owner` / `admin` (cannot demote last `owner`) | `owner` / `admin` or self-leave (cannot remove last `owner`) |
| `asset_categories` | All (`anon`, `authenticated`) | Denied (seeded via migrations) | Denied | Denied |
| `assets` | Active members of `organization_id` | Active `owner`/`admin`/`manager`/`member` of `organization_id` (`created_by = auth.uid()`) | Active `owner`/`admin`/`manager` (or `member` on drafts) | Active `owner`/`admin` (fails if referenced by listings/bookings) |
| `asset_media` | Active members of `organization_id` | Active `owner`/`admin`/`manager`/`member` of `organization_id` | Active `owner`/`admin`/`manager` | Active `owner`/`admin`/`manager` |
| `asset_listings` | (`status = 'active' AND visibility = 'marketplace'`) OR active members of `organization_id` | Active `owner`/`admin`/`manager` of `organization_id` (must match `assets.organization_id` via composite FK) | Active `owner`/`admin`/`manager` of `organization_id` | Active `owner`/`admin` (only if no requests/bookings reference it) |
| `requirements` & `requirement_items` | Active members of `requester_org_id` | Active `owner`/`admin`/`manager`/`member` of `requester_org_id` | Active `owner`/`admin`/`manager`/`member` of `requester_org_id` | Active `owner`/`admin`/`manager` of `requester_org_id` |
| `smartmatch_results` | Active members of parent `requirements.requester_org_id` | Server-only (`SUPABASE_SECRET_KEY`) | Server-only | Server-only |
| `requests` | Active members of `owner_org_id` OR `requester_org_id` | Active `owner`/`admin`/`manager`/`member` of `requester_org_id` (`requester_user_id = auth.uid()`, `status = 'pending'`) — **preferred via Vercel server function** | Requester may `cancel` `pending`; owner `owner`/`admin`/`manager` may `decline` or approve via atomic booking RPC/server function | Denied (use `cancelled` status for auditability) |
| `bookings` | Active members of `owner_org_id` OR `requester_org_id` | Created **only** via atomic approval transaction/RPC (`approve_rental_request`) | Owner `owner`/`admin`/`manager` state transitions (`confirmed` → `handed_over` → `returned` / `cancelled`) | Denied (audit preservation) |
| `availability_blocks` | Active members of `organization_id` | Owner `owner`/`admin`/`manager` for `maintenance`/`internal_hold` (after `assets` `FOR UPDATE` capacity check); `'booking'` blocks created by approval transaction | Owner `owner`/`admin`/`manager` (non-booking blocks; `'booking'` blocks updated only by booking transition) | Owner `owner`/`admin`/`manager` (`maintenance`/`internal_hold` only) |
| `asset_events` | Active members of `owner_org_id` (plus booking-related events for `requester_org_id` via server API) | Server-only / transactional RPC | Denied (append-only) | Denied (append-only) |
| `notifications` | Active members of `organization_id` (filtered to `recipient_user_id IS NULL OR recipient_user_id = auth.uid()`) | Server-only (`SUPABASE_SECRET_KEY`) | Recipient / active org member updating `read_at` only (column-level `GRANT UPDATE (read_at)` or server endpoint) | Denied (retention managed by cleanup) |

### How Organization Spoofing Is Prevented
1. Client payloads **never** decide `created_by`, `requester_user_id`, `approved_by`, or `owner_org_id` on their own:
   - `requester_user_id` must match `auth.uid()`.
   - `owner_org_id` and `asset_id` on `requests` and `bookings` are bound by composite foreign keys to `asset_listings(id, asset_id, organization_id)` and `assets(id, organization_id)`.
   - Server endpoints derive the caller's `requester_org_id` by validating the JWT and checking `organization_members` for `(organization_id, user_id, status = 'active')` before any write.

---

## 8. Concurrency-Safe Rental Approval Design

When multiple requesters compete for overlapping dates on the same multi-unit asset (for example, `total_quantity = 50`, Listing A offers `50` laptops, Organizer 1 requests `30` for Dec 10–12, Organizer 2 requests `25` for Dec 11–13), a naive `EXCLUDE` constraint cannot express summed capacity `<= 50`, and a client-side pre-check suffers from TOCTOU race conditions.

### Atomic Reservation Algorithm (`approve_rental_request`)

Execution occurs inside **one PostgreSQL transaction** (invoked via a Vercel server function using an explicit DB transaction/RPC after verifying owner org `owner`/`admin`/`manager` authorization):

1. **Lock Request & Verify State:**
   - `SELECT * FROM public.requests WHERE id = p_request_id FOR UPDATE;`
   - Verify `status = 'pending'`, `request_path = 'RENT'`, and `owner_org_id` matches the authorized owner's organization.
2. **Acquire Exclusive Row Lock on Parent Asset (Serialization Point):**
   - `SELECT id, total_quantity, operational_status FROM public.assets WHERE id = v_req.asset_id FOR UPDATE;`
   - `SELECT id, status, quantity_offered, available_from, available_until FROM public.asset_listings WHERE id = v_req.listing_id FOR SHARE;`
   - Because **every** rental approval, maintenance block insertion, and `assets.total_quantity` reduction locks the `assets` row first (`FOR UPDATE`), concurrent transactions targeting the same asset **serialize strictly** without deadlocking.
   - Verify `assets.operational_status = 'active'` and `asset_listings.status = 'active'`, and verify `[v_req.start_date, v_req.end_date)` fits within `[available_from, available_until]` when set.
3. **Compute Exact Peak Simultaneous Allocation Over `[start_date, end_date)`:**
   - Do **not** sum all overlapping blocks blindly (two non-overlapping bookings `[Dec 10, Dec 12)` and `[Dec 12, Dec 14)` both overlap `[Dec 11, Dec 13)`, yet their simultaneous peak is `MAX`, not `SUM`!).
   - Evaluate active `availability_blocks` overlapping `daterange(v_req.start_date, v_req.end_date, '[)')` at every interval boundary point `d` inside `[v_req.start_date, v_req.end_date)`:

```sql
-- Conceptual peak-usage calculation while holding FOR UPDATE lock on public.assets
WITH overlapping AS (
  SELECT start_date, end_date, blocked_quantity
  FROM public.availability_blocks
  WHERE asset_id = v_req.asset_id
    AND is_active = true
    AND date_span && daterange(v_req.start_date, v_req.end_date, '[)')
),
sample_points AS (
  SELECT v_req.start_date AS check_date
  UNION
  SELECT GREATEST(start_date, v_req.start_date) AS check_date
  FROM overlapping
),
point_totals AS (
  SELECT
    sp.check_date,
    COALESCE(SUM(o.blocked_quantity), 0) AS used_qty
  FROM sample_points sp
  LEFT JOIN overlapping o
    ON o.start_date <= sp.check_date
   AND sp.check_date < o.end_date
  GROUP BY sp.check_date
)
SELECT COALESCE(MAX(used_qty), 0)
INTO v_peak_blocked
FROM point_totals;
```

   - Effective capacity cap: `v_effective_capacity := LEAST(v_asset.total_quantity, v_listing.quantity_offered);`
   - Enforce invariant:
     `IF v_peak_blocked + v_req.requested_quantity > v_effective_capacity THEN RAISE EXCEPTION 'INSUFFICIENT_AVAILABILITY'; END IF;`
4. **Atomically Persist Reservation:**
   - `INSERT INTO public.bookings (...) VALUES (..., status = 'confirmed') RETURNING id INTO v_booking_id;`
   - `INSERT INTO public.availability_blocks (asset_id, organization_id, booking_id, block_type, blocked_quantity, start_date, end_date, created_by) VALUES (...);`
   - `UPDATE public.requests SET status = 'approved', reviewed_by = v_actor_id, reviewed_at = now() WHERE id = p_request_id;`
   - `INSERT INTO public.asset_events (...) VALUES (...);`
   - Emit notification for `requester_org_id` (`booking_confirmed`).

5. **Protect Capacity Decreases & Maintenance Holds:**
   - Any owner update reducing `assets.total_quantity` or `asset_listings.quantity_offered`, or inserting a `'maintenance'` / `'internal_hold'` row in `availability_blocks`, must likewise acquire `FOR UPDATE` on `assets` and verify that future active bookings + blocks do not exceed the new capacity.
   - When a booking transitions to `'returned'` or `'cancelled'`, mark the linked `availability_blocks.is_active = false` inside the same transaction so inventory is immediately released for subsequent bookings.

---

## 9. Operations Assigned to Secure Vercel Server Functions

While read queries for authorized org data and public marketplace listings can use `@supabase/supabase-js` with RLS, privileged, multi-step, cross-organization, and secret-dependent operations should execute in Vercel Serverless Functions (verifying the caller's Supabase JWT via `SUPABASE_JWKS_URL` and executing privileged steps with `SUPABASE_SECRET_KEY`):

| Endpoint / Operation | Why Server-Side Execution Is Required |
| --- | --- |
| `POST /api/organizations` & member invitations | Atomically creates organization + initial `owner` membership row; prevents orphaned orgs and validates invite permissions without loosening table RLS. |
| `GET /api/marketplace/listings/:id/availability` | Computes available unit count for a date window without exposing private `bookings` or `availability_blocks.reason` rows. |
| `POST /api/requests` | Validates caller membership in `requester_org_id`, verifies active listing terms/quantities, prevents spoofed org IDs, creates request, and writes a cross-org notification to `owner_org_id`. |
| `POST /api/requests/:id/approve` & `/decline` | Verifies owner role (`owner`/`admin`/`manager`), runs the atomic reservation check + `bookings`/`availability_blocks` creation, logs `asset_events`, and notifies `requester_org_id`. |
| `POST /api/bookings/:id/transition` | Enforces valid state transitions (`confirmed` → `handed_over` → `returned` / `cancelled`), releases `availability_blocks.is_active`, writes `asset_events`, and notifies counterparty. |
| `POST /api/smartmatch/evaluate` | Executes deterministic SmartMatch across eligible listings and date-range availability without leaking private booking rows, and persists explainable `smartmatch_results`. |
| `POST /api/assets/:id/media-url` | Verifies org membership or confirmed booking participation before generating short-lived signed URLs for private `asset-media` Storage objects. |

---

## 10. Deterministic SmartMatch Design (Non-AI, Fully Explainable)

SmartMatch in the MVP is **100% deterministic, rule-based, and explainable**. It must never claim AI reasoning or fabricate availability, stock, or prices.

### Step-by-Step Matching Pipeline
Given a `requirements` record and each child `requirement_items` row:

1. **Normalize & Validate:** Verify `required_quantity >= 1`, `utilization_path` (`RENT`, `SELL`, `REUSE`), `category_slug`, and (for `RENT`) valid `start_date < end_date`.
2. **Hard Eligibility Filtering (Disqualifiers Recorded):**
   - `asset_listings.status = 'active'` and (`visibility = 'marketplace'` OR `organization_id = requester_org_id` for internal reuse).
   - `listing_path = requirement.utilization_path`.
   - `category_slug = item.category_slug`.
   - Condition grade meets or exceeds `item.min_condition_grade` (`new > like_new > good > fair`).
   - `specifications @> item.required_specs` (all required structured specs satisfied).
   - Listing window `[available_from, available_until]` covers `[start_date, end_date]` when configured.
   - **Real Date-Range Capacity Check (`RENT`):** Calculate `available_qty = LEAST(asset.total_quantity, listing.quantity_offered) - peak_blocked(asset_id, start_date, end_date)`. Listings with `available_qty <= 0` or `available_qty < min_order_quantity` are ineligible.
   - **Budget Filter:** If `item.max_unit_budget` is set, exclude listings whose unit price exceeds the budget ceiling (or flag explicitly as over-budget).
3. **Deterministic Weighted Ranking (Eligible Candidates Only):**
   - **Quantity Coverage (40 pts):** Full single-supplier fulfillment (`available_qty >= required_quantity`) earns 40 pts; partial fulfillment earns proportional points `40 * (available_qty / required_quantity)` and is explicitly labeled `Partial Supply (X of Y units available)`.
   - **Location Match (25 pts):** Same `public_city` (25 pts), same `public_region` (15 pts), same `public_country` (5 pts).
   - **Budget Fit (20 pts):** Lower cost relative to `max_unit_budget` (or `REUSE` zero-capex transfer) scores higher deterministically.
   - **Condition & Verification Bonus (15 pts):** Higher condition grade (up to 10 pts) + verified organization badge if `verification_status = 'verified'` (5 pts).
4. **Transparent Output & Bulk Requirement Handling:**
   - Every candidate returns `match_reasons` (e.g., `["Category: laptops", "Available for Dec 10–12: 25 of 40 units", "Same city: Austin", "Within budget ($18/day <= $25/day)"]`) and `failed_constraints` for non-matching candidates.
   - For multi-item event requirements (e.g., 40 laptops + 5 projectors + 40 chairs), matches are grouped per `requirement_item`. When no single supplier has all 40 laptops, SmartMatch surfaces multiple eligible owners and shows each owner's exact available quantity (`25 + 15`) without silently pretending one listing covers the entire line item.

---

## 11. Features Intentionally Deferred from MVP

Consistent with [Product Scope](product-scope.md), the following capabilities are **excluded** from the initial schema and MVP implementation:

- **Integrated payment processing, invoicing, and escrow** (`payments`, `payouts`, `invoices`, card/ACH settlement).
- **Automated delivery, carrier dispatch, and live GPS tracking** (parties record pickup/delivery terms and confirm handover manually).
- **Real-time messaging, chat rooms, or video calls.**
- **AI-assisted asset valuation, demand forecasting, or photo condition grading.**
- **External ERP, CMMS, or procurement connectors** (SAP, NetSuite, Procore).
- **Automated KYB/legal verification or insurance underwriting tables** (`verification_status` remains `'unverified'` unless a verified workflow is implemented).
- **Carbon / ESG emissions calculation tables** (deferred until an explicit, auditable methodology and source factors exist).
