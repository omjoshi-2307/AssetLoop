# AssetLoop — Architecture

## 1. Purpose and current status

This document distinguishes the current repository from the target MVP architecture.

The current application is a React single-page application with a public landing page and workspace. Supabase PostgreSQL stores asset listings, requirements and requests. Vercel Functions provide listing reads, listing creation, requirement submission and request submission. The browser hydrates published listings from the shared API; requirement and request history remains cached locally because no cross-device inbox is exposed.

AssetLoop is intentionally designed as a public application without account-based access. Public availability does not mean unrestricted database access.

## 2. Technology stack

| Layer | Technology | Responsibility |
| --- | --- | --- |
| UI | React 19 | Component-based interface |
| Language | TypeScript | Typed application and domain logic |
| Build | Vite 8 | Development and production builds |
| Styling | Tailwind CSS v4 | Design tokens and responsive styles |
| UI primitives | shadcn/ui + Base UI | Reusable accessible controls |
| Routing | React Router 7 | Client-side routes |
| Data platform | Supabase PostgreSQL | Persistent domain records |
| Server operations | Vercel Functions | Validated public operations and sensitive actions |
| Deployment | Vercel | Frontend and server functions |

The lockfile is the reproducible dependency reference.

## 3. Current source layout

```text
api/
├── _lib/                # Server-only Supabase client and validation
├── assets.js            # Public listing read and listing creation
├── requirements.js      # Requirement submission
└── requests.js          # Server-side request validation and submission
supabase/
└── migrations/          # Versioned PostgreSQL schema
tests/                   # Domain and backend tests
src/
├── app/                 # Application composition and router
├── components/          # Layout and reusable UI primitives
├── config/              # Environment and navigation configuration
├── features/            # Product feature modules
├── lib/                 # Shared utilities and data clients
├── styles/              # Global styles and design tokens
├── types/               # Shared TypeScript types
└── main.tsx             # Browser entry point
```

Feature modules should be added as working functionality is implemented; do not create empty folders solely to make the architecture appear complete.

## 4. Application composition

- `src/main.tsx` bootstraps React.
- `src/app/App.tsx` composes application providers and routing.
- `src/app/router.tsx` defines routes.
- Shared layout components provide navigation and page structure.
- Feature modules own their UI and domain-specific behavior.
- Shared domain rules must not be duplicated across page components.

Current workspace routes include overview, marketplace, published assets, bookings, requests, SmartMatch, analytics, and settings. Asset listing reads and writes, requirement submission and request submission are connected to the backend. Request history remains local to the submitting browser; owner approval and booking creation are not enabled.

## 5. Target request flow

```mermaid
flowchart TD
    Browser["Public React client"] -->|GET /api/assets| API["Vercel Functions"]
    Browser -->|POST listing / requirement / request| API
    API --> Validate["Validate payload and business rules"]
    Validate --> DB["Supabase PostgreSQL"]
    DB --> Result["Allowlisted response"]
    Result --> Browser
```

The browser does not hold privileged database credentials. `/api/assets` exposes only allowlisted listing fields and omits owner contact details. Listing, requirement and request writes pass through server-side operations. No owner decisions or booking transitions are exposed.

## 6. Current data access and environment

- Vercel Functions require `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in the server environment.
- The secret key must never use a `VITE_*` variable or enter the browser bundle.
- The frontend calls same-origin `/api/*` routes; Vite alone does not emulate these serverless routes.
- Keep local environment files out of version control.
- API responses use explicit allowlists and omit owner contact details.

## 7. Domain modules

| Module | Responsibility |
| --- | --- |
| Assets and listings | Asset descriptions, quantity, condition, mode, location, and terms |
| Requirements | Single-category demand and requester constraints |
| SmartMatch | Deterministic eligibility and explainable ranking |
| Requests | Pending enquiries; owner decisions are not enabled |
| Bookings | Schema exists; no booking API is enabled |
| Analytics | Metrics derived from persisted records |

Keep matching and availability calculations in independently testable domain modules rather than embedding them in React components.

## 8. SmartMatch pipeline

1. Validate and normalize the requirement.
2. Retrieve a bounded set of active candidate listings.
3. Filter by utilization path, category, specifications, and condition.
4. For rentals, calculate available quantity for the entire requested date range.
5. Evaluate location and budget compatibility.
6. Rank eligible candidates using documented deterministic rules.
7. Return concise match reasons and unmet constraints.

Do not label deterministic rules as AI. If an AI-assisted parser is added later, its output must be validated and passed through the same eligibility checks.

## 9. Future booking integrity and concurrency

Rental availability is a critical business invariant.

- A browser-side availability result is advisory only.
- The server must re-check availability at approval time.
- The final reservation must be atomic.
- Use a consistent start-inclusive/end-exclusive date interval convention.
- Pending requests must not reduce available stock unless a defined expiring hold is implemented.
- Enforce legal status transitions at the database boundary.
- Test concurrent approvals to prove that the same units cannot be allocated twice.

Use PostgreSQL transactions, constraints, and suitable row/range locking or a carefully reviewed database function. Choose the exact mechanism based on the final schema and verify it with tests.

## 10. Future public operations and owner-action controls

The application has no account-based access. Sensitive operations must therefore be capability-scoped rather than exposed as unrestricted public mutations.

A possible owner-action design, if later approved:
- Generate a cryptographically secure, high-entropy random secret on the server.
- Store only a cryptographic hash of the secret.
- Scope the record to one listing or request and a limited set of permitted actions.
- Set an expiry and single-use/revocation behavior.
- Compare secrets in constant time where applicable.
- Never log the raw secret or include it in analytics.
- Rate-limit action attempts and return generic errors.
- Keep privileged database operations server-side.

A secret action link is not proof of a person's legal identity or business ownership. Do not claim formal verification. If a safe owner-action flow is not implemented, keep sensitive owner actions unavailable.

## 11. Database protection

- Enable Row Level Security on every exposed table.
- Grant browser roles only the minimum required read access.
- Revoke direct public writes to sensitive tables.
- Expose public listing fields through a narrow view or server endpoint.
- Use parameterized queries.
- Apply database constraints for positive quantities, valid dates, and allowed states.
- Keep internal notes, contact details, action-token hashes, and operational metadata out of public responses.
- Use server-side transactions for capacity changes.
- Review database policies and grants before deployment.

## 12. Engineering quality gates

For every implementation task:

1. Inspect the current code and data contracts.
2. Keep UI, domain rules, data access, and server operations separated.
3. Use TypeScript types for payloads and workflow states.
4. Validate all untrusted input at the server boundary.
5. Handle loading, empty, error, and success states.
6. Add tests for business rules and failure cases.
7. Preserve semantic HTML, keyboard access, focus visibility, and responsive behavior.
8. Run `npm run lint` and `npm run build`.
9. Verify the affected workflow in a browser.
10. Update documentation only after implementation status is verified.

A page rendering is not evidence that a workflow is complete.
