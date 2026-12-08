# AssetLoop — Database Design and Security

> **Status:** The core schema is applied in the AssetLoop Supabase project and tracked by `supabase/migrations/20261208043024_assetloop_core_backend_schema.sql`. The four live tables are `asset_listings`, `requirements`, `asset_requests`, and `bookings`. RLS is enabled on all four; the server-side `service_role` and database administrator have table privileges, while `anon` and `authenticated` have no direct table grants or policies.

## 1. Design goals

The database supports public, account-free asset discovery and request submission through server-side Vercel Functions. Sensitive owner operations remain disabled until a scoped control mechanism is implemented.

Core requirements:
- Persist asset listings and structured requirements.
- Support RENT, SELL, and REUSE.
- Calculate rental availability accurately.
- Record requests and owner decisions.
- Prevent over-allocation under concurrent operations.
- Keep public data separate from private operational data.
- Avoid unrestricted browser-side mutations.

## 2. Applied core entities

| Table | Purpose |
| --- | --- |
| `asset_listings` | Shared offer details, quantity, utilization path, condition, location, price, availability and private owner contact fields |
| `requirements` | Single-category demand, quantity, condition, location, budget, currency, dates and private requester contact fields |
| `asset_requests` | A pending request connecting one listing to one requirement |
| `bookings` | Reserved allocation record; the table exists but no booking API is enabled |

Multi-item requirement items, owner-action tokens, availability blocks and event history are not implemented.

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
- `notes`, `requester_name`, `requester_email`, `created_at`.

### asset_requests
A request references one listing and one requirement. It stores requested quantity, dates, message, status and timestamp. Server-side submission rechecks path, category, condition, quantity, currency, budget and listing availability dates. Pending requests do not reserve inventory.

### bookings
The table includes a unique request reference, listing and requirement references, quantity, dates and status. No booking-creation endpoint or atomic inventory allocation function is currently enabled.

### owner_action_tokens
Suggested fields:
- `id` UUID primary key.
- `token_hash` unique, non-null hash of a high-entropy random secret.
- `resource_type` and `resource_id` identifying the single listing or request.
- `allowed_action` constrained to a narrow action set.
- `expires_at`, `used_at`, `revoked_at`, `created_at`.

Never store the raw secret. Never return token hashes to the browser. Action secrets must be generated and checked by server-side code, expire, and be single-use where the operation permits.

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

- RLS is enabled on all four applied tables.
- No `anon` or `authenticated` policies are present.
- Table privileges are granted to `service_role`; browser roles have no direct table grants.
- Current reads and writes pass through Vercel Functions using a server-side Supabase secret key.
- The public asset response uses an explicit column allowlist and omits owner contact details.
- Privileged credentials are never included in browser code.

RLS and SQL privileges are separate controls. The service key bypasses RLS, so every server route using it must validate its input and return only fields intended for the caller.

## 6. Atomic inventory rules

1. Quantity values must be positive integers.
2. A request cannot allocate more than the eligible quantity.
3. Rental date ranges use start-inclusive/end-exclusive semantics.
4. Overlap checks must include all active confirmed reservations and applicable availability blocks.
5. The final approval operation must lock or otherwise serialize the affected inventory.
6. Re-read and validate the listing, request status, dates, and quantity inside the transaction.
7. Update the booking and availability allocation in the same transaction.
8. Roll back all changes if any invariant fails.
9. Test concurrent approval attempts against the same inventory.

Do not rely on a client-side availability check or a sequence of independent writes.

## 7. Server operation contracts

Current operations and remaining work:

| Operation | Required checks |
| --- | --- |
| GET `/api/assets` | Active listings only, bounded result set, public fields only — implemented |
| POST `/api/assets` | Payload validation, field limits, category/path validation — implemented |
| Update or close listing | Requires a scoped owner action; not implemented |
| POST `/api/requirements` | Positive quantity, valid dates, budget/currency and contact validation — implemented |
| POST `/api/requests` | Active listing, path/category/condition/quantity/date/currency/budget compatibility — implemented |
| Owner decision | Scoped owner action, permitted transition and current request state — not implemented |
| Confirm rental | Atomic availability re-check and reservation transaction — not implemented |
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

The current server API supports GET/POST on `/api/assets`, POST on `/api/requirements`, and POST on `/api/requests`. Requirements and requests are written to PostgreSQL, but no cross-device read/inbox endpoint is exposed yet. There is no booking API, owner approval endpoint, or atomic reservation function. Update the status as these workflows are implemented and verified.
