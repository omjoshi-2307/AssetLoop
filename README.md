# AssetLoop

> **Don't let valuable business assets sit idle. Put them back to work.**

AssetLoop is a business asset utilization and recovery ecosystem designed to connect organizations with underused equipment to startups, businesses, and event organizers that need affordable access to it.

Instead of treating surplus equipment as a one-time classified listing, AssetLoop is being built around three practical asset lifecycle paths:

- **RENT** — earn recurring value from equipment that is available temporarily.
- **SELL** — recover capital from assets an organization no longer needs.
- **REUSE** — extend useful asset life by redistributing surplus resources.

The project is in active MVP development. The current repository contains the React application foundation, public landing page, and a workspace shell with honest empty states. The interface does not ship seeded business records or fabricated metrics. Marketplace transactions, persistent storage, authentication, booking workflows, and SmartMatch remain planned implementation work.

## The problem

Organizations often have equipment that is idle between projects or events: laptops, monitors, projectors, chairs, tools, lab equipment, and other infrastructure. At the same time, startups, training institutes, coworking spaces, and event organizers may need the same resources for a short period but cannot justify buying them.

This creates two avoidable outcomes:

1. Useful assets remain unused and lose value while occupying space.
2. People who need temporary or affordable access may purchase new equipment or miss opportunities because supply is difficult to discover.

General classified marketplaces are not designed around the operational details of business asset utilization: bulk requirements, date-based availability, owner approvals, equipment condition, and rental handover/return workflows.

## The AssetLoop approach

AssetLoop brings asset owners and requesters into one B2B-oriented workflow.

**Example:** An event organizer needs 40 laptops, 5 projectors, and 40 chairs for a two-day hackathon. Rather than contacting suppliers one by one, the organizer should be able to submit a structured requirement. AssetLoop's planned SmartMatch engine will identify relevant listings using category, quantity, location, budget, and availability, then help the requester send booking or enquiry requests to suitable owners.

### Who uses AssetLoop?

- **Asset owners:** Businesses, institutions, and organizations with equipment or infrastructure to rent, sell, or redistribute.
- **Requesters:** Startups, small businesses, project teams, and institutions looking for affordable resources.
- **Event organizers:** Hackathons, conferences, workshops, training programs, and temporary venues with time-bound, often bulk, equipment needs.

An organization may act as both an owner and a requester.

### Three utilization paths

| Path | Owner's goal | Requester's outcome |
| --- | --- | --- |
| RENT | Generate income while retaining ownership | Access equipment for a defined period |
| SELL | Recover value from surplus assets | Acquire equipment through a purchase enquiry |
| REUSE | Extend the useful life of available resources | Obtain suitable resources through redistribution |

## Product workflow (target MVP)

1. **List assets** — an owner records equipment, quantity, condition, location, intended use, and relevant terms.
2. **Submit a requirement** — a requester describes the asset categories, quantities, dates, location, and budget needed.
3. **Find matches** — SmartMatch ranks eligible supply using transparent, rule-based criteria.
4. **Send a request** — the requester contacts the owner through a structured rental, purchase, or reuse request.
5. **Review and approve** — the owner accepts or declines the request.
6. **Confirm and track** — the system records the confirmed status and updates availability where applicable.

This is the intended product journey, not a claim that every step is already available in the current build.

## Current implementation

The current codebase provides the application foundation and an initial dashboard experience:

- React 19, TypeScript, and Vite application setup.
- React Router routes for the main application sections.
- Responsive application shell with brand-led top navigation, mobile navigation drawer, and shared footer.
- Approved monochrome design system using Tailwind CSS v4.
- Workspace overview with empty states for asset records, requests, bookings, and analytics.
- Public landing page with a conceptual product workflow illustration rather than fabricated inventory or match results.
- Supabase client configuration boundary and environment-variable template for future integration.

**Current limitations:** there is no production authentication, database persistence, live marketplace, booking engine, SmartMatch implementation, payment processing, or logistics integration yet. Dashboard sections remain empty until real backend data is connected. Placeholder routes are clearly identified in the application.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | React 19 + TypeScript |
| Build tooling | Vite 8 |
| Styling | Tailwind CSS v4 |
| UI components | shadcn/ui with Base UI primitives |
| Routing | React Router 7 |
| Icons | Lucide React |
| Backend integration (planned) | Supabase Auth, PostgreSQL, and Storage |
| Deployment target | Vercel |

The repository currently contains frontend code and a Supabase integration boundary. The workspace intentionally shows no business records until a real backend connection is implemented.

## Getting started

### Prerequisites

- Node.js 22 or later
- npm

### Install dependencies

\`\`\`bash
npm install
\`\`\`

### Start the development server

\`\`\`bash
npm run dev
\`\`\`

Vite prints the local development URL in the terminal (normally \`http://localhost:5173\`).

### Run checks

\`\`\`bash
npm run lint
npm run build
\`\`\`

### Environment configuration

The current workspace shell can run without Supabase credentials; it does not seed or display business records.

For future Supabase integration, copy \`.env.example\` to \`.env.local\` and provide the browser-safe project URL and publishable/anon key:

\`\`\`env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
\`\`\`

Never put a Supabase service-role key, database password, or other private secret in a \`VITE_*\` variable or frontend source. Vite exposes \`VITE_*\` values to the browser.

## Repository structure

\`\`\`text
src/
├── app/                 # Application composition, providers, and router
├── components/
│   ├── layout/          # Shared application shell
│   └── ui/              # Reusable shadcn/ui primitives
├── config/              # Environment and navigation configuration
├── features/
│   └── dashboard/       # Workspace overview and empty states
├── lib/                 # Shared utilities and Supabase client boundary
├── styles/              # Global styles and design tokens
├── types/               # Shared TypeScript types
└── main.tsx             # Browser entry point
docs/
├── architecture.md      # Current architecture and planned backend design
└── product-scope.md     # Product requirements, MVP scope, and roadmap
\`\`\`

Feature directories are added as their functionality is implemented; planned modules are not pre-created as empty folders.

## Design direction

AssetLoop uses an approved monochrome design system: primary black (#0d0d0d), secondary charcoal (#2b2b2b), and light surface (#e6e6e6), with accessible contrast and restrained component styling.

The goal is to make operational information easy to scan. Visual polish should support the workflows rather than substitute for working functionality.

## Roadmap

1. **Foundation and workspace shell** — completed in the current repository baseline; live business data is not connected.
2. **Documentation and product alignment** — clarify the business use cases, scope, and engineering conventions.
3. **Asset management and marketplace** — create and manage listings and support meaningful search and filters.
4. **Requirements and SmartMatch** — capture bulk needs and rank eligible assets using deterministic matching rules.
5. **Requests and bookings** — implement owner decisions, date/quantity availability checks, and booking status transitions.
6. **Persistence and reliability** — connect Supabase, add authorization and Row Level Security, and establish automated tests.

The sequence may be adjusted as implementation and validation reveal dependencies.

## Security and data handling

- Do not commit local environment files or credentials.
- Treat all browser-provided data as untrusted and validate it before use.
- Enforce organization-level access in the backend with PostgreSQL Row Level Security; frontend route checks are not an authorization boundary.
- Do not claim that a business, owner, or asset is verified unless a real verification process exists.

## Project status

AssetLoop is an actively developed MVP. The repository is the source of truth for implemented functionality; the product scope and roadmap describe intended capabilities that are still being built.

