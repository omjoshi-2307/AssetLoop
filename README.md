# AssetLoop

> **Don't let valuable business assets sit idle. Put them back to work.**

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

AssetLoop is a B2B-oriented platform concept for connecting underutilized business assets with organizations that need equipment or infrastructure. It focuses on structured requirements, quantities, location, condition, availability, and practical asset lifecycle workflows.

The three intended utilization paths are **RENT, SELL, and REUSE**.

> **Project status:** Active MVP development. The repository currently contains the React application foundation and workspace interface. The workflows described below are the product target; only features verified in the current codebase should be represented as implemented.

---

## Table of Contents

- [The Problem](#the-problem)
- [The Proposed Solution](#the-proposed-solution)
- [Core Workflow](#core-workflow)
- [SmartMatch](#smartmatch)
- [Six Judging Parameters](#six-judging-parameters)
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

1. An owner publishes an asset with category, quantity, condition, location, utilization path, and relevant terms.
2. A requester submits a structured requirement with item quantities, dates where relevant, location, and budget.
3. SmartMatch filters and ranks suitable listings.
4. The requester submits a request for a selected listing and quantity.
5. The owner reviews and accepts or declines.
6. An approved rental updates the booking record and reserved quantity through a controlled database operation.

A match is not a booking. Availability must be checked again when an allocation is confirmed.

## SmartMatch

SmartMatch is the planned requirement-based discovery capability. The first implementation should be deterministic and explainable—not presented as AI unless an actual AI capability is built.

**Eligibility criteria:**
- Utilization path and asset category.
- Required specifications and condition.
- Available quantity.
- Rental date availability.
- Location or service-area fit.
- Budget and currency compatibility.

**Expected result:** eligible listings with clear reasons for their ranking. If no listing satisfies the hard constraints, the system should explain why rather than fabricate a match.

For multi-item requirements, each item must be evaluated separately. Partial fulfillment across suppliers must show each supplier's actual contribution; it must never imply that one supplier can provide more than its available quantity.

## Six Judging Parameters — Integrated Into AssetLoop

The six judging parameters are built into AssetLoop's actual product workflow. They are not separate add-on features: each one shapes how asset listings, marketplace discovery, SmartMatch, requests, bookings, and the user interface are designed and implemented.

### How the six parameters apply to the AssetLoop workflow

| AssetLoop capability | Code Quality | Security | Efficiency | Testing | Accessibility | Problem Alignment |
| --- | --- | --- | --- | --- | --- | --- |
| **Asset listings** | Typed asset model and reusable listing form | Validate fields and restrict sensitive mutations | Paginated listing queries and indexed filters | Test required fields, quantities, and invalid values | Labelled fields and keyboard-operable forms | Makes idle equipment visible to potential users |
| **Marketplace** | Isolated search and filter logic | Return only public listing fields | Database filtering, pagination, and bounded results | Test filters, empty results, and stale listings | Semantic result structure and clear filter controls | Helps requesters discover existing supply |
| **Requirements** | Separate requirement and requirement-item models | Validate all submitted data server-side | Limit item counts and avoid unnecessary queries | Test multi-item quantities, dates, and budget constraints | Clear instructions and field-level errors | Converts fragmented demand into structured needs |
| **SmartMatch** | Independent, deterministic matching module | Treat requirement and listing data as untrusted | Filter candidates before scoring; avoid full-table scans | Test hard constraints, ranking, and no-match cases | Explain match reasons in readable text, not color alone | Connects real demand to suitable available assets |
| **Requests and bookings** | Explicit status model and domain operations | Controlled owner actions and database-enforced invariants | Atomic allocation and efficient availability checks | Test state transitions and concurrent booking attempts | Announce status changes and provide clear action labels | Turns discovery into traceable resource allocation |
| **Workspace and analytics** | Reusable components and typed data contracts | Exclude private operational data from public responses | Calculate summaries from bounded, relevant records | Test empty states and metric calculations | Responsive layout, visible focus, and accessible navigation | Helps users understand the status and utilization of resources |

### 1. Code Quality — Maintainable asset workflows

AssetLoop's asset, requirement, matching, request, and booking logic must remain separate from presentation code.

- Define strict TypeScript types for `AssetListing`, `Requirement`, `RequirementItem`, `AssetRequest`, and `Booking`.
- Keep SmartMatch scoring, rental date overlap, and available-quantity calculations in independently testable domain modules.
- Separate React pages and reusable components from database access and server-side operations.
- Use shared schemas and validation rules instead of duplicating business rules across forms and endpoints.
- Model request and booking statuses explicitly; reject unsupported state transitions.
- Keep functions focused, dependencies purposeful, and the npm lockfile committed.

**AssetLoop quality gate:** a change to listing, matching, or booking logic must not require copying business rules into multiple pages. The same domain rule must behave consistently wherever it is used.

### 2. Security — Safe public asset exchange

AssetLoop is a public application with no account or login workflow. This does not make unrestricted database access acceptable.

- Treat every listing, requirement, and request payload as untrusted.
- Validate data on the server, including identifiers, quantities, dates, currencies, and allowed status values.
- Keep privileged database credentials on the server; never expose service-role keys or database passwords in frontend code or `VITE_*` variables.
- Enable Row Level Security on exposed Supabase tables and grant only the minimum public access required.
- Expose only fields needed for public asset discovery; keep private contact data and internal records out of public responses.
- Route sensitive listing changes and owner decisions through narrow server-side operations with scoped, expiring action controls.
- Use parameterized queries, safe output rendering, request-size limits, rate limits, and generic client-facing errors.
- Enforce quantity, date, and booking-state invariants in the database—not only in React.

**AssetLoop security gate:** a public visitor may discover available assets and submit a valid requirement, but must not gain unrestricted control over listings, owner decisions, or inventory simply by calling an endpoint directly. Scoped action links are capability controls, not proof of a person's legal identity or business ownership. If a safe owner-action mechanism is not implemented, keep that sensitive operation unavailable.

### 3. Efficiency — Faster discovery, accurate availability

AssetLoop's main performance challenge is finding suitable supply for structured, potentially multi-item demand.

- Filter listings by utilization path, category, status, and location in the database before matching.
- Index fields used frequently in marketplace filtering and availability checks.
- Paginate marketplace results and retrieve only the columns needed by the interface.
- Use deterministic SmartMatch hard filters before applying ranking; do not score obviously ineligible listings.
- Bound the number of requirement items and candidate listings processed per request.
- Avoid N+1 queries, repeated full-table reads, and unnecessary React re-renders.
- Confirm rental availability through an atomic database operation at booking time.

**AssetLoop efficiency gate:** SmartMatch must return a bounded set of explainable candidates, and booking confirmation must not rely on stale availability calculated earlier in the browser.

### 4. Testing — Prove the complete utilization journey

Testing must verify AssetLoop's business rules, including failure and concurrency cases—not only whether pages render.

- **Listing tests:** valid asset creation, required fields, positive quantities, supported utilization paths.
- **Marketplace tests:** category and location filters, pagination, empty results, inactive listings.
- **Requirement tests:** multiple requested items, date validity, budget and currency validation.
- **SmartMatch tests:** category/specification compatibility, condition, quantity, date overlap, location, budget, and no-match explanations.
- **Request tests:** valid and invalid status transitions, duplicate submissions, expired action controls.
- **Booking tests:** availability re-checks, transaction rollback, and concurrent attempts that could otherwise oversell inventory.
- **Interface tests:** loading, empty, success, and error states, keyboard operation, and responsive layouts.
- Run `npm run lint` and `npm run build`; report test results only after actually running them.

**AssetLoop end-to-end acceptance test:** publish an asset → submit a requirement → receive eligible SmartMatch results → submit a request → process the permitted owner decision → confirm allocation → verify that remaining availability is correct.

### 5. Accessibility — Make every workflow usable

Accessibility applies to the complete listing-to-booking journey, not just the landing page.

- Use semantic page landmarks, logical heading order, and descriptive page titles.
- Give every listing and requirement input a visible label and helpful instructions.
- Ensure search, filters, forms, dialogs, and request actions work with a keyboard.
- Maintain visible focus indicators and predictable focus order.
- Give icon-only controls accessible names.
- Announce form errors and request/booking status changes to assistive technology.
- Use sufficient contrast in AssetLoop's monochrome interface and never communicate status through color alone.
- Support narrow screens, zoom, and reduced-motion preferences.

**AssetLoop accessibility gate:** a requester must be able to find a listing, enter a requirement, understand a match, and submit a request without relying on a mouse or visual-only status cues.

### 6. Problem Statement Alignment — Every feature must reduce idle resources

AssetLoop exists to address one root problem: useful business assets remain underutilized while other organizations struggle to discover suitable resources.

| Root problem | Direct AssetLoop response | How the response is validated |
| --- | --- | --- |
| Equipment sits idle and is difficult to offer | RENT, SELL, and REUSE asset listings | A real listing can be published with quantity, condition, location, and terms |
| Requesters cannot easily discover existing supply | Searchable marketplace | Search returns relevant persisted listings |
| Business requirements are fragmented or vague | Structured, multi-item requirements | A requester can specify item-level quantities and constraints |
| Search results may not meet actual needs | Requirement-based SmartMatch | Ineligible quantity, dates, condition, or budget are filtered out |
| Coordination happens through disconnected messages | Request review and status tracking | A request moves through valid, visible states |
| Availability can become inaccurate after approval | Booking and inventory updates | Concurrent requests cannot allocate more than available quantity |

Features such as payments, chat, logistics, or advanced analytics should be deferred unless they directly improve this core supply-to-demand workflow and can be implemented safely within the MVP.

**Impact must be evidence-based:** measure actual listed quantities, eligible matches, requests, and confirmed allocations from real records. Do not claim completed transactions, business verification, emissions reductions, or utilization improvements without reliable evidence.

### Definition of done across all six parameters

A core AssetLoop workflow is ready to demonstrate only when it:
- Solves a clearly identified asset-utilization or resource-discovery problem.
- Uses maintainable, typed, modular implementation.
- Validates public input and protects database operations.
- Handles realistic data volumes without unnecessary queries.
- Passes relevant functional, negative, and edge-case tests.
- Remains usable with keyboard navigation and assistive technology.
- Has implementation status and evidence documented accurately.

## MVP Scope and Status

The repository currently contains the React application foundation and workspace interface. Update this table as features are implemented and verified.

| Capability | Status |
| --- | --- |
| React + TypeScript + Vite foundation | Implemented |
| Application shell and workspace navigation | Implemented |
| Workspace page layouts and empty states | UI implemented |
| Persistent asset listing creation and management | Pending |
| Functional marketplace search | Pending |
| Structured multi-item requirements | Pending |
| Deterministic SmartMatch | Pending |
| Request submission and owner decisions | Pending |
| Booking and quantity integrity | Pending |
| Automated tests and accessibility verification | Pending |
| Production security review | Pending |

No seeded business inventory or fabricated impact metrics should be presented as real.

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
- Node.js 22 or later
- npm

### Install and run

```bash
npm install
npm run dev
```

### Quality checks

```bash
npm run lint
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

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Product Scope](docs/product-scope.md)

---

AssetLoop is an actively developed MVP. The source code is the authority for implemented functionality; product diagrams and planned workflows describe the intended direction.
