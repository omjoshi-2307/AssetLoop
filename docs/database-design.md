# AssetLoop — Database Design and Security

> **Status:** The core schema is applied in the AssetLoop Supabase project and tracked by `supabase/migrations/20261208043024_assetloop_core_backend_schema.sql`. The four live tables are `asset_listings`, `requirements`, `asset_requests`, and `bookings`. RLS is enabled on all four; only the server-side `service_role` has table privileges, and no `anon` or `authenticated` policies are configured.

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

## 2. Proposed core entities

| Table | Purpose |
| --- | --- |
| `asset_listings` | Publicly discoverable offer details, quantity, mode, condition, location, and terms |
| `requirements` | Request-level location, budget, date range, and lifecycle path |
| `requirement_items` | Required categories, specifications, and quantities |
| `requests` | Request against a listing, including quantity and requested dates |
| `bookings` | Confirmed rental allocation and lifecycle status |
| `availability_blocks` | Maintenance, unavailable periods, and confirmed allocation windows |
| `owner_action_tokens` | Hashed, scoped, expiring action secrets for sensitive owner operations |
| `asset_events` | Append-only operational events where needed for traceability |

The applied schema is intentionally limited to the four core tables. Multi-item requirement tables, owner-action tokens, availability blocks and event history are not implemented.

## 3. Core field and constraint guidance

### asset_listings
Suggested fields:
- `id` UUID primary key.
- `title`, `description`, `category_slug`.
- `listing_path` constrained to RENT, SELL, or REUSE.
- `condition_grade` constrained to supported values.
- `quantity_offered` positive integer.
- `rate_amount`, `rate_unit`, and `currency` where applicable.
- `public_city`, `public_region`, `public_country`.
- `available_from`, `available_until` where applicable.
- `status` constrained to draft, active, paused, or closed.
- `created_at`, `updated_at`.

Do not store private action secrets in this table. Public responses must not include private contact data or internal notes.

### requirements and requirement_items
A requirement stores shared constraints such as requested path, date range, location, budget, and currency. Each requirement item stores its category, specification constraints, minimum condition, and required quantity.

Use positive-quantity checks and valid date constraints. Keep currency explicit; do not compare prices across currencies without a defined exchange-rate source and policy.

### requests
A request references a listing and, where applicable, a requirement item. Store requested quantity, dates, status, and timestamps. Enforce allowed status values and legal transitions.

### bookings and availability_blocks
A confirmed rental must have a corresponding allocation record. Use database constraints and a transaction so a booking cannot exist without the quantity and date reservation being applied consistently.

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

- Enable Row Level Security on every table in an exposed schema.
- Grant only the minimum SELECT access needed for public discovery.
- Revoke direct public INSERT, UPDATE, and DELETE on capacity-sensitive and private tables.
- Route writes through server-side operations with strict payload validation.
- Do not expose privileged database credentials in browser code.
- Use explicit column allowlists for public responses.
- Review grants, policies, views, and function execution permissions before deployment.

RLS and SQL privileges are separate controls. A policy does not replace the need for correct grants, and a grant does not replace row-level restrictions.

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

Planned narrow server operations:

| Operation | Required checks |
| --- | --- |
| Public listing search | Allowlisted filters, bounded pagination, public fields only |
| Create listing | Payload schema, field limits, category/path validation, abuse controls |
| Update or close listing | Valid scoped owner action, allowed fields, expiry/replay checks |
| Submit requirement | Item count limits, positive quantities, valid dates, budget/currency validation |
| Submit request | Listing active, requested quantity valid, date and path compatibility |
| Owner decision | Scoped action secret, permitted transition, current request state |
| Confirm rental | Atomic availability re-check and reservation transaction |
| Public match results | Only eligible listing data and safe match explanations |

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
