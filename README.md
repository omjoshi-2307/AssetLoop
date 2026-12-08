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

## Six Judging Parameters

AssetLoop's engineering and product decisions will be evaluated against the six stated parameters. These are implementation standards, not claims that every requirement is already complete.

### 1. Code Quality

**Objective:** Keep the codebase readable, modular, maintainable, and predictable.

- Use strict TypeScript types for domain entities, request payloads, and workflow states.
- Separate UI components, domain logic, data access, and server-side operations.
- Keep reusable validation and matching logic in focused modules.
- Avoid duplicated business rules and oversized components.
- Use consistent naming, clear error handling, and small focused functions.
- Keep dependencies purposeful and commit the lockfile.
- Remove dead code, unused dependencies, debug statements, and misleading placeholders.

**Evidence:** understandable project structure, typed interfaces, lint results, build results, and reviewable implementation.

### 2. Security

**Objective:** Protect public workflows, business data, and database integrity.

- Treat all browser input as untrusted.
- Validate and normalize data at the server boundary; client validation is for usability only.
- Keep privileged database credentials exclusively in server-side environment variables.
- Never expose service-role keys, database passwords, or private secrets in frontend code or `VITE_*` variables.
- Enable Row Level Security on exposed database tables and grant only the minimum required access.
- Route sensitive mutations through controlled server-side operations.
- Use parameterized database queries and safe output rendering.
- Enforce quantity, date, and status invariants in PostgreSQL.
- Apply request-size limits, rate limits, and abuse controls to public write endpoints.
- Avoid leaking stack traces, secrets, private contact details, or internal database information in client errors.

**Important design constraint:** AssetLoop is designed without account-based access. Public browsing and submissions must therefore be separated from sensitive owner actions. Owner decisions and listing-management operations must use narrowly scoped, high-entropy, expiring, single-use action links or another explicitly reviewed server-side control. Never expose unrestricted owner controls merely because the interface is public.

### 3. Efficiency

**Objective:** Make discovery and allocation responsive without wasting compute or database resources.

- Index fields used for category, status, location, utilization path, and date-range filtering.
- Filter in the database before sending candidate listings to the browser.
- Use deterministic matching with documented hard filters and ranking rules.
- Avoid N+1 queries and repeated full-table reads.
- Paginate marketplace results and select only required columns.
- Use database constraints and transactions for capacity-sensitive operations.
- Avoid unnecessary re-renders and oversized frontend bundles.
- Measure query and workflow performance before claiming optimization.

**Evidence:** query plans where useful, bounded result sets, responsive matching, and no duplicate or conflicting allocations.

### 4. Testing

**Objective:** Verify that core workflows and failure conditions behave correctly.

- Unit-test validation, date-overlap calculations, quantity calculations, and SmartMatch scoring.
- Integration-test database constraints, server operations, and request status transitions.
- Test invalid, missing, oversized, and unexpected inputs.
- Test concurrent booking attempts to ensure available quantity cannot be oversold.
- Test public endpoint abuse controls and rejected operations.
- Test empty, loading, success, and error states in the interface.
- Run lint and production build checks before deployment.
- Keep test results reproducible; do not claim tests passed unless they were actually run.

**Core acceptance scenario:** create a listing, submit a requirement, obtain eligible matches, submit a request, record the owner's decision, and verify that the final allocation updates availability correctly.

### 5. Accessibility

**Objective:** Make the application usable across devices and interaction methods.

- Use semantic HTML landmarks and correctly ordered headings.
- Provide labels and instructions for every form control.
- Ensure all interactive workflows work with a keyboard.
- Maintain visible focus indicators and logical focus order.
- Provide meaningful accessible names for icon-only controls.
- Use sufficient text and component contrast within the monochrome design system.
- Associate validation errors with their fields and communicate status changes.
- Do not rely on color alone to communicate status.
- Respect reduced-motion preferences and avoid unnecessary animation.
- Verify layouts at narrow mobile widths and common desktop sizes.

**Evidence:** keyboard walkthroughs, accessible form labels, focus visibility, contrast checks, and responsive testing.

### 6. Problem Statement Alignment

**Objective:** Ensure every major feature addresses the root challenge: underutilized assets coexist with unmet resource requirements.

| Root challenge | AssetLoop response | Evidence required |
| --- | --- | --- |
| Idle assets are difficult to put to use | RENT, SELL, and REUSE listings | Create and manage real listings |
| Suitable supply is difficult to discover | Marketplace search and filters | Search persisted listings |
| Business needs are unstructured | Multi-item requirements and quantities | Submit and validate requirements |
| Search does not guarantee availability | Date- and quantity-aware SmartMatch | Matching and availability tests |
| Manual coordination is difficult to track | Requests and owner decisions | Demonstrate status transitions |
| Utilization is difficult to measure | Metrics derived from real records | Traceable calculations from persisted data |

Avoid features that do not strengthen this workflow. Do not claim verified businesses, completed transactions, emissions savings, or utilization improvements without evidence.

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
