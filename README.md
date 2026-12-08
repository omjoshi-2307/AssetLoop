# AssetLoop

> **Don't let valuable business assets sit idle. Put them back to work.**

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

AssetLoop is a B2B-oriented platform concept for connecting underutilized business assets with organizations that need equipment or infrastructure. It focuses on structured requirements, quantities, location, condition, availability, and practical asset lifecycle workflows.

The three intended utilization paths are **RENT, SELL, and REUSE**.

> **Project status:** The shared Supabase schema is applied and tracked in `supabase/migrations`. Vercel API routes support public marketplace reads, asset listing creation, requirement and request submission, owner request decisions, and owner-controlled rental bookings. Published assets and requester history are shared across devices; requesters retrieve their history with a one-time access key. Owner approval and date-checked rental booking creation are implemented through one-time owner capability keys. Multi-item requirements are implemented with independently matchable items and item-scoped requests. Supplier-level partial fulfilment is implemented with atomic quantity and budget checks. Endpoint-level rate limiting, security headers, and database privilege hardening are implemented; the MVP security review is complete with documented residual risks. Authentication is intentionally not part of this product.

---

## Table of Contents

- [The Problem](#the-problem)
- [The Proposed Solution](#the-proposed-solution)
- [Core Workflow](#core-workflow)
- [SmartMatch](#smartmatch)
- [MVP Scope and Status](#mvp-scope-and-status)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Repository Structure](#repository-structure)
- [Security Principles](#security-principles)
- [Documentation](#documentation)

## The Problem

Businesses, colleges, training institutes, and event organizers often have access to useful equipment that remains idle between projects, during off-peak periods, or after events. At the same time, other organizations need similar resources temporarily or in specific quantities.

This creates a resource-discovery gap:

- Owners may have unused capacity but no efficient way to make it discoverable.
- Requesters may struggle to find suitable assets for their required dates, quantity, location, and budget.
- Generic listing platforms do not necessarily represent business requirements such as bulk quantities, rental periods, condition, availability, and owner decisions.
- Organizations may purchase equipment even when suitable resources already exist nearby or elsewhere in their network.

The root problem is not simply unused inventory. It is the difficulty of discovering, evaluating, coordinating, and allocating existing resources against real demand.

### Problem overview

```mermaid
flowchart LR
    A["Business owns equipment"] --> B["Equipment becomes underutilized"]
    B --> C["Available capacity remains undiscovered"]
    D["Another organization needs equipment"] --> E["Suitable supply is difficult to find"]
    E --> F["Requester may buy new or miss the requirement"]
    C -. "Supply-demand gap" .- E
```

## The Proposed Solution

AssetLoop organizes asset supply and business demand through structured listings, multi-item requirements, explainable matching, and request tracking.

### Three utilization paths

| Path | Purpose | Intended outcome |
| --- | --- | --- |
| **RENT** | Temporary access for a defined period | Owner retains the asset; requester uses it when needed |
| **SELL** | Transfer surplus assets permanently | Owner recovers value from equipment no longer needed |
| **REUSE** | Redistribute useful surplus resources | Asset continues serving a useful purpose |

### Stakeholders

- **Asset owners:** Businesses and institutions with underutilized equipment.
- **Startups and small businesses:** Organizations seeking access without unnecessary purchases.
- **Event organizers:** Teams with temporary, date-specific, bulk requirements.
- **Training institutes and project teams:** Groups that need equipment for defined activities.
- **Reuse recipients:** Organizations able to put surplus resources to productive use.

## Core Workflow

```mermaid
flowchart TD
    A["Publish an asset listing"] --> B["Requester submits requirement"]
    B --> C["SmartMatch checks eligible supply"]
    C --> D["Requester selects a suitable listing"]
    D --> E["Request is submitted"]
    E --> F["Owner reviews the request"]
    F --> G{"Decision"}
    G -->|Approve| H["Confirm allocation"]
    G -->|Decline| I["Close request"]
    H --> J["Update quantity and booking status"]
```

1. A listing is created with category, quantity, condition, location, utilization path, price, and availability dates.
2. A requester submits one requirement containing one or more items, each with its own category, utilization path, quantity, minimum condition, and optional budget, plus shared dates and location.
3. SmartMatch filters and ranks listings and explains satisfied constraints and warnings.
4. The requester can split an item quantity across multiple supplier listings and submits a quantity-specific request to each supplier.
5. The request is validated by the server and stored with a pending status.
6. The listing owner retrieves requests with a one-time owner access key and can approve or decline each request.
7. An approved RENT request can be converted into a booking through an atomic database operation that rechecks date-overlapping inventory.

A match is not a booking. SmartMatch runs in the browser against published listings returned by the API, while the server revalidates category, path, condition, quantity, currency, budget and dates before storing a request. Pending requests do not reserve inventory. Owner decisions and booking management are protected by a high-entropy capability key; only its SHA-256 hash is stored in the database. An approved RENT request can create one booking. The database serializes booking creation per listing, calculates peak concurrent reservations across the requested date range, and rejects over-allocation. Booking status transitions are date- and state-constrained.

## SmartMatch

SmartMatch is implemented as a deterministic, explainable requirement-based discovery capability. It is not presented as AI.

**Eligibility criteria:**
- Utilization path and asset category.
- Minimum acceptable condition.
- Available quantity.
- Rental date availability.
- Location or service-area fit.
- Budget and currency compatibility.

**Expected result:** eligible listings with clear reasons for their ranking. If no listing satisfies the hard constraints, the system should explain why rather than fabricate a match.

A requirement can contain up to 20 independently matchable items. Each item is evaluated against listings by category, utilization path, condition, quantity, date coverage, location, budget and currency. Requests are submitted against a specific requirement item and listing. Rental availability is recalculated for the exact requested date range using peak concurrent reservations. Partial fulfilment supports multiple suppliers per item. Each supplier request can cover part of the required quantity; owner approval atomically checks aggregate approved quantity and aggregate approved cost against the item’s remaining demand and budget. Current match scoring checks category, minimum condition, quantity, date coverage, location, budget and currency compatibility. Match explanations show satisfied criteria and warnings.

## MVP Scope and Status

The shared listing and submission backend is connected. Asset listings persist in Supabase and are discoverable across devices. Requirement and request records are written to Supabase. Owners can retrieve requests for a listing and approve or decline them using a one-time capability key shown when the listing is created. The requester-side history remains cached in the originating browser; a general cross-device requester inbox is still pending.

| Capability | Status |
| --- | --- |
| React + TypeScript + Vite foundation and workspace navigation | Implemented |
| Supabase PostgreSQL schema with RLS enabled | Applied and tracked in migrations |
| Server-side Supabase client using a secret key outside browser code | Implemented |
| Public marketplace listing read with private contact fields excluded | Implemented |
| Asset listing creation and shared marketplace persistence | Implemented through API |
| Multi-item requirement submission (up to 20 items) | Persisted atomically with item-level records |
| Deterministic SmartMatch with condition, quantity, date, location, budget and currency fit | Implemented and covered by domain tests |
| Server-side request validation and persistence | Implemented through API |
| Owner request inbox and approve/decline decisions | Implemented for listings created after owner keys were introduced; key-protected server API |
| Owner-authorized booking creation with atomic overlapping-date inventory checks | Implemented through a database function and `/api/bookings` |
| Owner booking retrieval and date-constrained status management | Implemented through `/api/bookings` and the Bookings workspace |
| Date-range rental availability from concurrent upcoming/active bookings | Implemented through database calculations and SmartMatch refresh |
| Multi-item requirements and item-scoped requests | Implemented |
| Partial fulfilment of one item across multiple suppliers | Implemented with per-supplier quantities and atomic aggregate approval checks |
| Cross-device requester history | Implemented through a one-time requester access key; only its hash is stored |
| Endpoint-level rate limiting and abuse prevention | Implemented with atomic database-backed per-IP windows, hashed source identifiers, endpoint-specific thresholds, and HTTP 429 responses |
| Production security review | Reviewed; security headers and exposed-function privilege hardening applied; residual MVP risks documented |

Published asset listings are shared across devices. Requirement and request history is stored in the database and can be retrieved across devices using the one-time requester access key shown after requirement creation. Requirements created before requester keys were introduced do not have a key and are not yet recoverable through this inbox. Owner decisions are available through a bearer capability key generated at listing creation. The raw key is shown once and must be saved by the owner; only its SHA-256 hash is stored. Listings created before this capability was added have no owner key and cannot use the owner inbox until a safe recovery flow is designed. Payments, delivery, handover verification, and legal transfer are not implemented. No seeded business inventory or fabricated impact metrics are presented as real.

The repository includes automated domain tests and a CI workflow that runs linting, tests, and a production build.
## Technology Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19 + TypeScript |
| Build tooling | Vite 8 |
| Styling | Tailwind CSS v4 |
| UI primitives | shadcn/ui with Base UI |
| Routing | React Router 7 |
| Icons | Lucide React |
| Data platform | Supabase PostgreSQL |
| Server-side operations | Vercel Functions |
| Deployment target | Vercel |

## Getting Started

### Prerequisites
- Node.js 26
- npm

### Install and run

```bash
npm install
npm run dev
```

### Quality checks

```bash
npm run lint
npm test
npm run build
```

Vite prints the local development URL in the terminal.

### Environment

Copy `.env.example` to `.env.local` and provide the four values documented in [the deployment guide](docs/deployment.md). The two `VITE_*` values are public browser configuration; `SUPABASE_SECRET_KEY` is server-only and must never appear in browser code.

`npm run dev` starts the Vite frontend only. The `/api/*` routes require the Vercel Functions runtime (for example, `vercel dev`) or a deployed Vercel environment.

### Deployment

AssetLoop is configured for Vercel through `vercel.json`. Follow [the deployment guide](docs/deployment.md) to connect the Git repository, configure environment variables, deploy, and verify the live application.

## Repository Structure

```text
src/
├── app/                 # Application composition and routing
├── components/
│   ├── brand/           # Brand components
│   ├── layout/          # Shared application shell
│   └── ui/              # Reusable UI primitives
├── config/              # Environment and navigation configuration
├── features/            # Product feature modules
├── lib/                 # Shared utilities and data clients
├── styles/              # Global styles and design tokens
├── types/               # Shared TypeScript types
└── main.tsx             # Browser entry point

docs/
├── architecture.md
├── database-design.md
└── product-scope.md
```

## Security Principles

- Public access is not permission to perform every operation.
- No privileged credential belongs in browser code.
- Public reads and writes must have explicit, minimal data contracts.
- Sensitive owner operations require scoped server-side controls.
- Database constraints must protect inventory and booking invariants.
- Errors must not disclose implementation details or secrets.
- Security controls must be tested, not merely documented.
- Validate all public input on the server, expose only allowlisted public fields, and keep privileged credentials out of browser bundles.
- Apply Row Level Security, least-privilege grants, parameterized queries, endpoint-specific rate limits, and database constraints to the actual data operations. Rate-limit buckets store only a hash of the source address and endpoint scope; the database increments counters atomically.
- Keep page components separate from domain rules and data access; share validation and state-transition logic rather than duplicating it.
- Filter and paginate at the database layer, bound matching work, and make inventory changes atomic.
- Test the complete listing-to-request journey, including invalid input and concurrent allocation attempts.
- Use semantic structure, visible focus, associated form errors, keyboard support, and accessible status announcements throughout the interface.

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Product Scope](docs/product-scope.md)

---

AssetLoop is an actively developed MVP. The source code and deployed API are the authority for implemented functionality; diagrams and planned workflows describe the intended direction.
