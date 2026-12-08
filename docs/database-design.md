# AssetLoop — Database Design and Security

> **Status:** The core schema is applied in the AssetLoop Supabase project and tracked by `supabase/migrations/20261208043024_assetloop_core_backend_schema.sql`. The five live tables are `asset_listings`, `requirements`, `requirement_items`, `asset_requests`, and `bookings`. RLS is enabled on all five; the server-side `service_role` and database administrator have table privileges, while `anon` and `authenticated` have no direct table grants or policies.

## 1. Design goals

The database supports public, account-free asset discovery and request submission through server-side Vercel Functions. Sensitive owner operations use one-time high-entropy capability keys; the raw keys are shown once and only SHA-256 hashes are stored.

Core requirements:
- Persist asset listings and structured requirements.
- Support RENT, SELL, and REUSE.
- Calculate rental availability accurately.
- Record supplier-specific partial requests and owner decisions.
- Prevent approved quantities and aggregate supplier costs from exceeding an item's demand and budget.
- Prevent over-allocation under concurrent operations using database row locks and atomic booking functions.
- Keep public data separate from private operational data.
- Avoid unrestricted browser-side mutations.

## 2. Applied core entities

| Table | Purpose |
| --- | --- |
| `asset_listings` | Shared offer details, quantity, utilization path, condition, location, price, availability and private owner contact fields |
| `requirements` | Parent demand record with shared title, location, dates, notes and private requester contact fields; legacy single-item fields mirror the first item |
| `requirement_items` | One-to-many child records; each item has its own label, category, utilization path, quantity, condition, budget and currency |
| `asset_requests` | A pending request connecting one listing to a parent requirement and, for new multi-item workflows, a specific requirement item |
| `bookings` | Owner-authorized rental reservation with date range, quantity and lifecycle status |

Availability blocks and booking event history are not implemented. Multi-item requirements are stored as a parent `requirements` row with 1–20 `requirement_items` child rows. Owner capability hashes are stored on `asset_listings.owner_access_token_hash`; requester capability hashes are stored on `requirements.requester_access_token_hash`.

## 3. Core field and constraint guidance

### asset_listings
Applied fields:
- `id` UUID primary key.
- `title`, `description`, `category`, `path`.
- `quantity`, `available_quantity`, `condition`, `location`.
- `price` numeric(12,2), `currency` character(3).
- `available_from`, `available_to`, `status`, `created_at`.
- `contact_name`, `contact_email` are stored privately and omitted from public API responses.

### requirements
Applied fields:
- `title`, `category`, `path`, `quantity`, `condition`.
- `location`, optional `budget`, `currency`, `start_date`, `end_date`.
- `notes`, `requester_name`, `requester_email`, `requester_access_token_hash`, `created_at`.

### asset_requests
A request references one listing and one parent requirement. New multi-item requests also reference `requirement_item_id`; legacy single-item requests keep this field null. The request quantity may be any positive integer up to the item's remaining demand and the selected listing's available quantity. Multiple listings can each receive a request for the same item, enabling supplier-by-supplier partial fulfilment. Partial unique indexes prevent duplicate requests for the same listing/item while preserving the legacy uniqueness rule. Server-side submission rechecks path, category, condition, quantity, currency, budget and listing availability dates. Pending requests do not count as confirmed fulfilment.

### Partial fulfilment and owner approval
- `public.approve_asset_request` locks the parent requirement item (or legacy requirement row) before reading approved allocations.
- Approval is rejected if the new request would push aggregate approved quantity beyond the required quantity.
- Aggregate approved supplier cost is checked against the item budget in the same transaction.
- Pending requests do not count as fulfilled; only approved quantities contribute to the confirmed total.
- The owner inbox reports approved quantity and remaining quantity across all suppliers.
- Each approved RENT supplier request can create its own booking for that supplier's allocated quantity.

### bookings
The table includes a unique request reference, listing and requirement references, quantity, dates and status. Approved RENT requests can be converted into bookings through `public.create_booking_for_approved_request`. The function locks the listing row, rechecks the approved request and date range, calculates the peak concurrent quantity of overlapping upcoming/active bookings for every day in the requested range, and inserts at most one booking per request. A unique request reference and idempotent existing-booking check prevent duplicate creation.

### Owner capability key
- `asset_listings.owner_access_token_hash` stores a unique SHA-256 hash of a 256-bit random owner key.
- The raw key is returned only once when a listing is created and is never stored in the database.
- The key authorizes access only to that listing's request inbox and booking operations.
- The server hashes the supplied bearer key and compares it with the stored hash before performing owner actions.
- Listings created before this mechanism was introduced have no key and need a future recovery flow.

## 4. Public data boundary

Public marketplace access should expose only the fields needed to evaluate an offer, such as:
- Listing identifier.
- Title, summary, category, and specifications intended for public display.
- Utilization path and condition.
- Offered quantity or a safely calculated availability summary.
- Public location at an appropriate granularity.
- Price, rate unit, currency, and relevant availability dates.
- Public listing status.

Do not expose:
- Raw owner-action secrets or token hashes.
- Private contact details or exact private addresses.
- Internal notes, server metadata, or audit details.
- Database credentials or privileged identifiers not required by the workflow.

Prefer a narrow public view or server endpoint over broad table access.

## 5. Applied database privileges and RLS

- RLS is enabled on all five applied tables.
- No `anon` or `authenticated` policies are present.
- Table privileges are granted to `service_role`; browser roles have no direct table grants.
- Current reads and writes pass through Vercel Functions using a server-side Supabase secret key.
- The public asset response uses an explicit column allowlist and omits owner contact details.
- Privileged credentials are never included in browser code.

RLS and SQL privileges are separate controls. The service key bypasses RLS, so every server route using it must validate its input and return only fields intended for the caller.

## 6. Atomic inventory rules

1. Quantity values must be positive integers.
2. A request cannot allocate more than the eligible quantity.
3. Rental date ranges use inclusive start and end dates, consistently with the request forms and booking checks.
4. Availability is the minimum free quantity across the requested period, calculated from peak concurrent upcoming/active reservations; cancelled and completed bookings do not reserve units.
5. Booking creation locks the affected listing row to serialize competing reservations.
6. The database re-reads and validates listing status, request approval, path, dates, and quantity inside the transaction.
7. It calculates peak concurrent reservations across the full requested date range before inserting the new booking.
8. A unique request reference and idempotent lookup prevent duplicate booking creation.
9. Roll back the transaction if any invariant fails. The same database calculation powers public date-range availability and request validation.

Do not rely on a client-side availability check or a sequence of independent writes.

## 7. Server operation contracts

Current operations and remaining work:

| Operation | Required checks |
| --- | --- |
| GET `/api/assets` | Active listings only, bounded result set, public fields only; optional `startDate` and `endDate` return date-range availability — implemented |
| POST `/api/assets` | Payload validation, field limits, category/path validation — implemented |
| Update or close listing | Requires a scoped owner action; not implemented |
| POST `/api/requirements` | Shared date/contact validation, 1–20 item limit, and per-item category/path/quantity/condition/budget validation; parent and items inserted atomically — implemented |
| POST `/api/requests` | Valid parent/item relationship, active listing, item-level path/category/condition/quantity/budget/currency fit and fresh server-side rental availability check — implemented |
| Owner decision | One-time owner capability; pending-state decline and atomic item-locked approval with aggregate quantity/budget checks — implemented | 
| GET `/api/request-history` | One-time requester capability; returns that requester's requirements, supplier responses and fulfilment progress — implemented for requirements created after the migration |
| POST `/api/bookings` | Owner capability, approved RENT request, locked listing, overlapping quantity check, one booking per request — implemented |
| GET `/api/bookings` | Owner capability, listing-scoped booking list — implemented |
| PATCH `/api/bookings` | Owner capability and date-constrained upcoming/active/completed/cancelled transitions — implemented |
| Public match results | SmartMatch runs in the browser using shared listing data; no server match endpoint |

Every operation should have explicit request and response schemas. Reject unknown or immutable fields rather than silently accepting them.

## 8. Abuse prevention and operational safety

- Apply per-IP and per-resource rate limits to public write endpoints.
- Set request body and array-size limits.
- Normalize and validate strings, identifiers, dates, quantities, and currency codes.
- Use parameterized queries.
- Use generic public errors; keep detailed diagnostics in protected server logs.
- Never log raw action secrets, credentials, or private contact data.
- Expire and revoke action links; prevent replay.
- Add pagination and query timeouts.
- Monitor repeated invalid requests and unusual write volume.
- Keep dependencies updated and lockfile changes reviewed.

Rate limiting is a mitigation, not a replacement for validation or database constraints.

## 9. Migration and verification checklist

Before applying a schema migration:
- Review table ownership, grants, RLS, views, and function permissions.
- Confirm every exposed table has RLS enabled.
- Confirm public roles cannot directly mutate protected inventory tables.
- Verify constraints for quantity, dates, currency, and status.
- Verify the owner-action secret lifecycle.
- Run database security advisors where available.
- Test public reads and rejected writes using the actual deployed roles.
- Test concurrent booking attempts and transaction rollback behavior.

The current server API supports GET/POST on `/api/assets`, POST on `/api/requirements` (1–20 child items created atomically), POST on `/api/requests` (item-scoped), GET/POST on `/api/owner-requests` (includes the requested item label), and GET/POST/PATCH on `/api/bookings`. Owner request and booking reads are listing-scoped by the one-time capability key. Requester-side cross-device history is available through `/api/request-history` using the one-time requester capability key; pre-migration requirements have no key. Public listing reads, SmartMatch, request submission, and booking creation now use the same date-range availability calculation.
