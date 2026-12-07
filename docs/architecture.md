# AssetLoop — Architecture

## 1. Purpose and status

This document separates the architecture that exists in the repository today from the target architecture for the MVP.

AssetLoop is currently a React single-page application with a responsive dashboard and local demonstration data. Supabase is prepared as an integration boundary, but the repository does not yet contain a connected production backend, authentication flow, database schema, or transactional marketplace workflows.

## 2. Current technology stack

| Layer | Technology | Current use |
| --- | --- | --- |
| UI runtime | React 19 | Component-based application |
| Language | TypeScript 6 | Application and component types |
| Build/dev server | Vite 8 | Development and production build |
| Styling | Tailwind CSS v4 | Utility styling and theme tokens |
| UI primitives | shadcn/ui + Base UI | Shared accessible UI building blocks |
| Routing | React Router 7 | Client-side route configuration |
| Icons | Lucide React | Interface iconography |
| Backend SDK | Supabase JS | Client boundary prepared; not yet connected |

The versions above describe the package manifest at the time this document was updated. The lockfile is the reproducible dependency reference.

## 3. Current source layout

\`\`\`text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers/
│       └── AppProviders.tsx
├── components/
│   ├── layout/
│   │   ├── AppHeader.tsx
│   │   ├── AppFooter.tsx
│   │   ├── AppSidebar.tsx
│   │   ├── RootLayout.tsx
│   │   └── RoutePlaceholder.tsx
│   └── ui/                   # shadcn/ui primitives
├── config/
│   ├── env.ts
│   └── navigation.ts
├── features/
│   └── dashboard/
│       ├── OverviewPage.tsx
│       ├── types.ts
│       ├── data/
│       │   └── overviewDemoData.ts
│       └── components/
├── lib/
│   ├── supabase/
│   │   └── client.ts
│   └── utils.ts
├── styles/
│   └── globals.css
├── types/
│   └── navigation.ts
└── main.tsx
\`\`\`

Feature folders are introduced when implementation begins. The architecture document may describe planned modules, but empty placeholder directories should not be added solely to make the tree look complete.

## 4. Application composition and routing

- \`src/main.tsx\` bootstraps the React application.
- \`src/app/App.tsx\` composes the application-level providers and router.
- \`src/app/router.tsx\` defines the React Router route tree.
- \`src/components/layout/RootLayout.tsx\` provides the shared top-navigation shell, content canvas, and footer.
- \`src/components/layout/AppHeader.tsx\` provides the brand masthead, responsive primary navigation, overview filtering, and notification empty state.
- \`src/components/layout/AppFooter.tsx\` provides the consistent workspace footer.
- \`src/components/layout/RoutePlaceholder.tsx\` provides honest module empty states until domain workflows are implemented.
- \`src/config/navigation.ts\` stores shared route and navigation metadata.

### Current routes

| Path | Current page |
| --- | --- |
| \`/\` | Overview dashboard |
| \`/marketplace\` | Placeholder |
| \`/assets\` | Placeholder |
| \`/bookings\` | Placeholder |
| \`/requests\` | Placeholder |
| \`/smartmatch\` | Placeholder |
| \`/analytics\` | Placeholder |
| \`/settings\` | Placeholder |
| \`*\` | Not-found fallback |

The route placeholders are navigation scaffolding, not implemented business modules. Replace a placeholder only when the corresponding feature has a real page and meaningful behavior.

## 5. Current dashboard data flow

The overview page imports demonstration records from \`src/features/dashboard/data/overviewDemoData.ts\`. Dashboard components derive and display KPI summaries, utilization visualization, recent activity, and sample asset listings from that local data.

Current behavior is client-side:
- Dashboard period controls change the displayed utilization view.
- Activity and listing controls filter demonstration records.
- Header search filters the dashboard's available sample data; it is not a global marketplace search.
- Notifications and listing previews are UI interactions, not server-backed notifications or transactions.

There are no current marketplace API requests or persistent mutations. Demo values must be clearly treated as sample data and must not be presented as live business metrics.

## 6. Design system — AssetLoop Monochrome

The current approved palette is intentionally restrained and defined in \`src/styles/globals.css\`.

| Token | Value | Usage |
| --- | --- | --- |
| Primary black | \`#0d0d0d\` | Primary actions, strong text, active navigation |
| Secondary charcoal | \`#2b2b2b\` | Supporting text, borders, secondary surfaces |
| Light surface | \`#e6e6e6\` | Main canvas and light surfaces |

The public site and workspace share one AssetLoop symbol and wordmark. The workspace uses a brand masthead, a dedicated horizontal primary-navigation row on wide screens, a mobile navigation drawer, a spacious content canvas, and a consistent footer. Module pages use editorial empty states until real workflows exist; do not add fabricated activity, inventory, or status records.

Use strong text/surface contrast, clear focus states, semantic navigation, and responsive spacing. Avoid decorative gradients, glass effects, crowded navigation, and unnecessary animation.

## 7. Environment and Supabase boundary

- \`src/config/env.ts\` reads the browser-safe \`VITE_SUPABASE_URL\` and \`VITE_SUPABASE_PUBLISHABLE_KEY\` settings.
- \`src/lib/supabase/client.ts\` validates those environment variables and exports the reusable Supabase client instance (throwing a clear developer-friendly error if missing).
- \`.env.example\` documents the expected variable names.
- A local \`.env.local\` file is ignored by Git and must never be committed.

The current application can run its dashboard without Supabase credentials. No production project connection should be assumed.

**Security:** every \`VITE_*\` value is exposed to the browser. Only a publishable/anon key belongs there. Never put a service-role key, database password, or other privileged secret in frontend code.

## 8. Target MVP architecture

The following is a proposed implementation direction, not a description of existing services.

\`\`\`text
React + TypeScript client
        |
        | Supabase client (publishable key)
        v
Supabase Auth
        |
        v
PostgreSQL + Row Level Security
        |
        +---- Asset and listing records
        +---- Organization membership and roles
        +---- Requirements and requests
        +---- Availability and bookings
        +---- Transaction/workflow status
        |
        +---- Supabase Storage (asset images/documents)
\`\`\`

### Suggested domain entities

| Entity | Purpose |
| --- | --- |
| organizations | Business or institution workspace |
| profiles | User profile associated with an authenticated account |
| organization_members | Membership and role within an organization |
| assets | Physical asset identity and owner organization |
| asset_listings | RENT, SELL, or REUSE offer details |
| availability_blocks | Unavailable periods, maintenance, and confirmed reservations |
| requirements | Requester's structured need, including multiple item lines |
| requirement_items | Category, quantity, specification, and requested terms per line |
| requests | Owner-facing enquiry or action request |
| bookings | Approved rental reservation and lifecycle status |
| asset_events | Optional audit trail for status, handover, and return changes |

This is a conceptual model. Final table design, constraints, indexes, and migrations must be reviewed before implementation.

## 9. SmartMatch service design

Start with a deterministic matching function that can be unit-tested independently of the UI and database.

### Matching pipeline

1. Validate the requirement and normalize categories, dates, location, and budget.
2. Retrieve candidate listings that are active and relevant to the requested utilization path.
3. Apply hard eligibility constraints such as category/specification, condition, and minimum quantity.
4. For rentals, calculate availability for the entire requested date range, accounting for overlapping reservations and holds.
5. Evaluate location and budget suitability.
6. Rank eligible candidates using a documented score.
7. Return match reasons and unmet constraints with each result.

Do not use an AI label for deterministic filtering. If AI-assisted parsing is added later, parsed fields must be validated and passed through the same eligibility checks.

### Bulk requirement behavior

A requirement may contain several line items, such as laptops, projectors, and chairs. The first implementation should clearly show eligible listings per line item. If supply is aggregated across multiple owners, the result must expose each owner's contribution and must revalidate each reservation independently.

## 10. Booking integrity and concurrency

Rental availability is a business-critical invariant.

- A client-side availability check is only advisory.
- The backend must re-check available quantity when a request is approved.
- The reservation operation must be atomic to prevent two approvals from allocating the same units.
- Date intervals should use one documented convention consistently (prefer start-inclusive, end-exclusive intervals for overlap calculations).
- Pending requests must not be treated as confirmed reservations unless an explicit expiring hold mechanism is implemented.
- Booking state transitions must be validated server-side.

An implementation may use a PostgreSQL transaction and suitable locking or a database function to enforce quantity constraints. The exact mechanism must be chosen and tested when the schema is designed.

## 11. Authorization and data protection

When Supabase persistence is introduced:

- Enable Row Level Security on every organization-scoped table.
- Derive access from authenticated identity and organization membership.
- Restrict asset and listing mutations to authorized owner-organization members.
- Restrict request and booking visibility to the relevant requester and owner organizations.
- Validate input on the server/database boundary; client-side validation improves usability but is not a security control.
- Use Storage policies for asset images and documents.
- Never expose privileged keys in browser code.
- Avoid trusting organization IDs or role claims supplied by the client without verifying membership.

RLS policies and authorization tests are release requirements for multi-organization data.

## 12. Engineering quality gates

For each implementation task:

1. Inspect the relevant code and current route/data contracts before editing.
2. Keep domain logic separate from presentation components.
3. Use TypeScript types for domain entities and workflow states.
4. Validate user inputs and handle loading, empty, error, and success states.
5. Preserve keyboard access, focus visibility, and responsive behavior.
6. Add tests for business rules, especially availability, quantities, matching, authorization, and state transitions.
7. Run \`npm run lint\` and \`npm run build\`.
8. Verify affected routes and interactions in a browser.
9. Update documentation when implementation status or architecture changes.

Do not mark a feature complete because a page renders. Completion requires working behavior and validation against its acceptance criteria.
