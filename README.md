# AssetLoop

> **Don't let valuable business assets sit idle. Put them back to work.**

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

AssetLoop is a B2B-oriented platform concept for connecting underutilized business assets with organizations that need equipment or infrastructure. It focuses on structured requirements, quantities, location, condition, availability, and practical asset lifecycle workflows.

The three intended utilization paths are **RENT, SELL, and REUSE**.

> **Project status:** The interactive browser-local MVP is implemented. Asset listings, marketplace filters, structured single-item requirements, deterministic SmartMatch, request decisions, rental bookings, availability calculations, and activity summaries work with records stored in the current browser. This is a functional prototype—not yet a shared multi-business service. Cross-device persistence, trusted owner controls, and the production data layer remain outstanding.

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
2. A requester submits a single-category requirement with quantity, minimum condition, dates, location, and optional total budget.
3. SmartMatch filters and ranks listings and explains satisfied constraints and warnings.
4. The requester submits a request for a selected listing and quantity.
5. The request is approved or declined in the local prototype.
6. An approved rental creates a booking; approved SELL and REUSE requests reduce the listed quantity.

A match is not a booking. Availability is checked again when a rental request is approved. These domain rules currently run in the browser against browser-local records; database-enforced allocation and trusted owner controls are not yet connected.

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

The current form handles one asset category per requirement. Multi-item requests and partial fulfillment across suppliers are future work. Current match scoring checks category, minimum condition, quantity, date coverage, location, and total budget. Match explanations show satisfied criteria and warnings.

## MVP Scope and Status

The core interaction loop is implemented as a browser-local prototype. Records persist in the current browser's local storage and can be used to exercise the workflow end to end.

| Capability | Status |
| --- | --- |
| React + TypeScript + Vite foundation and workspace navigation | Implemented |
| Create and manage asset listings | Implemented locally |
| Marketplace search and category/path/location filters | Implemented locally |
| Structured single-category requirement submission | Implemented locally |
| Deterministic SmartMatch with condition, quantity, date, location and budget fit | Implemented and covered by domain tests |
| Request submission and local approve/decline decisions | Implemented locally |
| Rental booking creation and overlapping-date availability | Implemented locally |
| SELL and REUSE quantity reduction after approval | Implemented locally |
| Overview and analytics from actual local records | Implemented locally |
| Multi-item requirements and partial fulfilment across suppliers | Pending |
| Shared database persistence and cross-business discovery | Pending |
| Trusted owner decision controls and production security review | Pending |

Local records are not shared across devices or businesses. Request decisions in this prototype do not prove listing ownership or send notifications. Payments, delivery, handover verification, and legal transfer are not implemented. No seeded business inventory or fabricated impact metrics are presented as real.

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
| Server-side operations | Vercel Functions (planned) |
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

Copy `.env.example` to `.env.local` when connecting the data platform. Only browser-safe project configuration and publishable keys may use `VITE_*` variables. Privileged credentials must remain server-side.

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
- Apply Row Level Security, least-privilege grants, parameterized queries, rate limits, and database constraints to the actual data operations.
- Keep page components separate from domain rules and data access; share validation and state-transition logic rather than duplicating it.
- Filter and paginate at the database layer, bound matching work, and make inventory changes atomic.
- Test the complete listing-to-request journey, including invalid input and concurrent allocation attempts.
- Use semantic structure, visible focus, associated form errors, keyboard support, and accessible status announcements throughout the interface.

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Product Scope](docs/product-scope.md)

---

AssetLoop is an actively developed MVP. The source code is the authority for implemented functionality; product diagrams and planned workflows describe the intended direction.
