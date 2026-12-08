# AssetLoop Security Review

**Review date:** 2026-12-08  
**Scope:** Repository API handlers, browser configuration, Supabase schema/privileges, RLS posture, RPC permissions, and Vercel response headers.  
**Review type:** MVP engineering review; not a penetration test, compliance audit, or guarantee of security.

## Controls verified

- All six application tables and the rate-limit bucket table have Row Level Security enabled.
- Read/insert/update/delete table privileges are denied to both `anon` and `authenticated` on the application tables. Server-side access uses the Supabase secret key and the `service_role`.
- Application RPCs for booking, approval, listing reads, requirement creation, and rate limiting are restricted to `service_role`; the rate-limit RPC uses `SECURITY DEFINER` with an empty search path and validated arguments.
- Owner and requester access keys are high-entropy one-time bearer capabilities. Only SHA-256 hashes are stored; key checks compare hashes and use constant-time comparison.
- API serializers omit owner contact details from public marketplace responses. Owner-only request and booking endpoints require a matching owner capability key; requester history requires the requester capability key.
- API input validation, body-size limits, status-transition checks, atomic inventory and partial-fulfilment operations, and endpoint-specific rate limits are present.
- The browser environment boundary exposes only the Supabase URL and publishable key. The server secret key is not prefixed with `VITE_`.
- Vercel response headers now include CSP, HSTS, frame protection, MIME sniffing protection, a restrictive referrer policy, and disabled camera/microphone/geolocation permissions.

## Finding addressed

### Supabase security advisor: publicly executable SECURITY DEFINER event-trigger function

The production security advisor identified `public.rls_auto_enable()`, owned by `postgres`, with default execute grants to `PUBLIC` (therefore callable by `anon` and `authenticated`). The function is intended to be invoked by the PostgreSQL event trigger `ensure_rls` on DDL completion and has a pinned `pg_catalog` search path.

The security migration revokes direct execute privileges from `PUBLIC`, `anon`, and `authenticated`, while retaining the database event trigger. The function is not an application RPC.

## Residual risks / limits

- AssetLoop currently has no user sign-in, account, organization identity, or session-based authorization. Owner/requester capability keys are the access boundary; anyone who obtains a key can exercise that capability. There is no self-service key revocation or recovery flow yet.
- Listing, requirement, and supplier-request submission are public. IP-based rate limiting mitigates basic abuse but is not a substitute for CAPTCHA, identity controls, or a managed edge/WAF abuse system. Confirm proxy IP headers are platform-trusted in the deployed environment.
- Contact details are disclosed to the counterparties participating in request/booking workflows. The product should provide clear consent and retention/deletion controls before scaling to real business use.
- This review did not include external penetration testing, full dependency vulnerability triage, legal/privacy review, operational incident response, backup restoration drills, or an assessment of Vercel/Supabase account access and secret rotation.
- Supabase security advisor may continue to report informational `RLS enabled with no policy` findings. That is intentional for this server-only data access model: `anon` and `authenticated` have no direct CRUD privileges, and the API uses privileged server-side operations with explicit capability checks.

## Before broader production use

1. Introduce real user/company identity and ownership binding, or formally maintain capability-key authorization with expiry/revocation and secure recovery.
2. Add abuse monitoring and a managed edge/WAF layer for public write endpoints.
3. Define contact-data retention, consent, deletion, and incident-response procedures.
4. Run an independent penetration test and dependency/security configuration review.
5. Verify production and preview secrets are distinct, least-privilege, and rotated on a schedule.
