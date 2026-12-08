# AssetLoop

> **Don't let valuable business assets sit idle. Put them back to work.**

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

AssetLoop is a B2B-oriented ecosystem concept designed to help organizations put underutilized equipment and infrastructure back to productive use. It connects asset owners with businesses, institutions, startups, and event organizers that need affordable access to resources.

AssetLoop is centered on three practical lifecycle paths: **RENT, SELL, and REUSE**. It is not intended to be a generic classifieds website; its focus is structured business requirements, quantity, location, condition, availability, owner decisions, and asset lifecycle workflows.

> **Project status:** Active MVP development. This README explains the problem, intended solution, and target workflow in detail. The current repository has the React application foundation and workspace UI; persistent records, authentication, marketplace operations, SmartMatch, and booking workflows are not yet implemented. Product diagrams below represent the intended solution, not claims of currently working functionality.

---

## Table of Contents

- [The Problem](#the-problem)
- [Why the Problem Matters](#why-the-problem-matters)
- [Who Faces the Problem](#who-faces-the-problem)
- [The AssetLoop Ecosystem](#the-assetloop-ecosystem)
- [Three Asset Lifecycle Paths](#three-asset-lifecycle-paths)
- [End-to-End Target Workflow](#end-to-end-target-workflow)
- [SmartMatch: Requirement-Based Discovery](#smartmatch-requirement-based-discovery)
- [Illustrative Use Case](#illustrative-use-case)
- [Problem-to-Solution Alignment](#problem-to-solution-alignment)
- [Expected Impact and Measurement](#expected-impact-and-measurement)
- [MVP Scope and Current Status](#mvp-scope-and-current-status)
- [Technology Stack](#technology-stack)
- [Getting Started](#getting-started)
- [Repository Structure](#repository-structure)
- [Design Principles](#design-principles)
- [Roadmap](#roadmap)
- [Security and Data Handling](#security-and-data-handling)
- [Documentation](#documentation)

---

## The Problem

Businesses and institutions frequently own assets that are useful but not continuously utilized. Equipment may remain idle between projects, during off-peak periods, after events, or when operational needs change. Examples include laptops, monitors, projectors, chairs, tools, lab equipment, and other infrastructure.

At the same time, other organizations may need the same resources for a limited period or in a particular quantity. Startups, small businesses, training institutes, coworking spaces, project teams, and event organizers may be unable—or have no practical reason—to purchase equipment that they only need temporarily.

This creates a **supply-and-demand discovery gap**:

- Owners have available capacity but may not know who needs it.
- Requesters have requirements but cannot easily discover suitable nearby or date-available assets.
- General listing platforms may not capture business-specific details such as bulk quantities, rental periods, condition, owner approval, or return/handover status.
- Unnecessary purchases can occur when existing resources are difficult to find or access.

### Problem at a glance

```mermaid
flowchart LR
    A["Organization owns equipment"] --> B["Equipment becomes idle or underused"]
    B --> C["Owner's capacity and value remain untapped"]
    D["Another business needs equipment"] --> E["Requirement is difficult to discover and fulfill"]
    E --> F["Requester may buy new, incur avoidable cost, or miss a need"]
    C -. "Disconnected supply" .- E
```

The core challenge is not simply that assets exist or that people need assets. It is that **available business resources and real requirements are difficult to discover, compare, coordinate, and allocate reliably**.

## Why the Problem Matters

The problem affects both sides of the ecosystem:

| Asset supply side | Asset demand side |
| --- | --- |
| Useful equipment may sit idle. | Needed equipment may be expensive to purchase. |
| Idle capacity may generate no income or recovery value. | Temporary needs can become long-term ownership costs. |
| Surplus resources can occupy storage space. | Finding the right quantity, dates, and location can take time. |
| Owners may handle enquiries manually across channels. | Requesters may contact multiple suppliers individually. |

AssetLoop's intended value is to make existing supply more discoverable and requirements more structured—so organizations can explore access, transfer, or reuse before defaulting to a new purchase.

## Who Faces the Problem?

AssetLoop treats organizations as participants that may act as both suppliers and requesters. These are workflow roles rather than mutually exclusive account types.

| Stakeholder | Root need | How AssetLoop intends to help |
| --- | --- | --- |
| **Asset owners** — businesses, institutions, departments | Put idle assets to use, earn rental income, or recover value | Publish assets with quantity, condition, location, mode, and terms |
| **Startups and small businesses** | Access resources without unnecessary capital expenditure | Discover suitable rental or sale listings |
| **Event organizers** — hackathons, workshops, conferences | Fulfill temporary and often bulk requirements | Submit structured multi-item requirements |
| **Training institutes and project teams** | Find equipment for defined programs or projects | Search and request assets for planned periods |
| **Reuse recipients / other organizations** | Obtain useful surplus resources | Discover assets offered for redistribution or reuse |

## The AssetLoop Ecosystem

The intended ecosystem connects asset owners, requesters, and a structured discovery-and-request process.

```mermaid
flowchart TB
    Owner["Asset Owners\nBusinesses • Institutions"]
    Requester["Requesters\nStartups • SMEs • Teams"]
    Events["Event Organizers\nHackathons • Workshops"]
    Loop["AssetLoop Ecosystem"]
    Inventory["Asset Listings\nCategory • Quantity • Condition\nLocation • Mode • Terms"]
    Need["Structured Requirements\nItems • Quantity • Dates\nLocation • Budget"]
    Match["SmartMatch\nEligibility filters + explainable ranking"]
    Request["Request & Owner Review"]
    Outcome["Rental • Sale Enquiry • Reuse Transfer"]

    Owner --> Inventory
    Requester --> Need
    Events --> Need
    Inventory --> Loop
    Need --> Loop
    Loop --> Match
    Match --> Request
    Request --> Outcome
```

**Key idea:** AssetLoop organizes business asset supply and demand around the information needed to make a suitable, actionable request. Matching does not itself guarantee availability or transaction completion; owner approval and reliable workflow rules remain essential.

## Three Asset Lifecycle Paths

AssetLoop supports three intended outcomes for underutilized assets:

### 1. RENT — Temporary access, retained ownership

Owners offer assets for a defined period and may earn recurring value while retaining ownership. Requesters get access to equipment they need temporarily.

**Relevant details:** quantity, rental rate and unit, start/end dates, condition, location, availability, pickup/delivery terms.

### 2. SELL — Recover value from surplus assets

Owners offer assets they no longer need. A buyer can discover the asset and submit a purchase enquiry. Sale completion and payment are not represented as platform-managed unless those features are implemented.

**Relevant details:** asking price, condition, quantity, specifications, location, handover terms.

### 3. REUSE — Extend useful asset life

Suitable surplus resources can be redistributed or transferred to another organization rather than left unused. Reuse arrangements depend on owner approval and agreed transfer terms.

**Relevant details:** quantity, condition, suitability, location, transfer/pickup terms.

```mermaid
flowchart TD
    Asset["Underutilized Business Asset"]
    Asset --> Rent["RENT\nTemporary access"]
    Asset --> Sell["SELL\nPermanent transfer"]
    Asset --> Reuse["REUSE\nRedistribution"]
    Rent --> RentOutcome["Owner retains asset\nRequester uses for a defined period"]
    Sell --> SellOutcome["Owner recovers value\nBuyer acquires surplus asset"]
    Reuse --> ReuseOutcome["Useful life is extended\nResource is reallocated"]
```

## End-to-End Target Workflow

The target MVP workflow is designed to connect the problem to a concrete, manageable outcome.

```mermaid
flowchart LR
    A["1. List Assets"] --> B["2. Submit Requirement"]
    B --> C["3. SmartMatch"]
    C --> D["4. Send Request"]
    D --> E["5. Owner Reviews"]
    E --> F{"Decision"}
    F -->|Approve| G["6. Confirm & Track"]
    F -->|Decline| H["Request Closed"]
    G --> I["Availability / Status Updated"]
```

1. **List assets:** The owner records category, quantity, condition, location, utilization path, and relevant terms.
2. **Submit a requirement:** The requester describes required items, quantities, dates (when applicable), location, and budget.
3. **Find suitable options:** SmartMatch filters and ranks eligible supply using defined criteria.
4. **Send a request:** The requester sends a structured request for a selected listing or supplier.
5. **Owner review:** The owner accepts or declines based on actual capacity and terms.
6. **Confirm and track:** The approved request is recorded; rental quantity and date availability must be updated consistently.

This is the intended workflow, not a claim that every step is already available in the current build.

## SmartMatch: Requirement-Based Discovery

SmartMatch is AssetLoop's planned differentiator. Rather than relying only on broad keyword search, it is intended to compare a structured requirement against listing eligibility and fit.

### Matching inputs

- **Asset category and specifications** — does the listing provide the type of resource requested?
- **Quantity** — can the supplier meet the required quantity, or clearly contribute a partial quantity?
- **Location / service area** — is the asset accessible for the requester?
- **Availability dates** — for rental, is the requested quantity available throughout the requested period?
- **Budget** — does the listing price fit the requester's price ceiling?
- **Lifecycle path** — is the asset offered for RENT, SELL, or REUSE as requested?
- **Condition** — does it meet the requirement's minimum acceptable condition?

### Intended matching sequence

```mermaid
flowchart TD
    R["Structured Requirement"] --> P["Filter by RENT / SELL / REUSE"]
    P --> C["Category & Specification Check"]
    C --> Q["Quantity Eligibility"]
    Q --> D["Date Availability Check\n(for rental)"]
    D --> L["Location / Service-Area Fit"]
    L --> B["Budget & Condition Fit"]
    B --> Rank["Explainable Ranking"]
    Rank --> Result["Eligible Results + Match Reasons"]
    C -->|Not eligible| Exclude["Exclude candidate"]
    Q -->|Insufficient quantity| Exclude
    D -->|Unavailable dates| Exclude
```

The first implementation should use deterministic, explainable rules rather than an opaque AI claim. A result should not be called available solely because its category matches. Quantity and date availability are critical rental constraints.

A match may explain reasons such as category/specification fit, available quantity, date fit, location suitability, or price relative to budget. If no match exists, the system should report which constraints prevented a match rather than inventing results.

For a bulk requirement, multiple suppliers may contribute only if the product explicitly represents each supplier's quantity and availability. It must not imply that one supplier fulfills the entire requirement when it does not.

## Illustrative Use Case

### A two-day campus hackathon

An event organizer needs:

- 40 laptops
- 5 projectors
- 40 chairs
- A two-day rental period
- A practical pickup or delivery location
- A defined budget

Without a structured ecosystem, the organizer may need to search and contact suppliers separately, track replies manually, and confirm availability item by item.

**AssetLoop's intended journey:**

1. The organizer creates a multi-item requirement.
2. SmartMatch checks each item against relevant listings, quantity, dates, location, and budget.
3. The organizer sees eligible options and the reasons they match.
4. The organizer sends requests to selected owners.
5. Owners review and approve only what they can actually supply.
6. The organizer tracks request and booking statuses.

This example illustrates the product's intended alignment with temporary, bulk, real-world resource needs. It is not a live transaction or a claim of currently available inventory.

## Problem-to-Solution Alignment

This mapping is the foundation of AssetLoop's **Problem Statement Alignment**:

| Root challenge | Product response | Intended value | Evidence to demonstrate when implemented |
| --- | --- | --- | --- |
| Idle assets are hard to monetize or allocate | RENT, SELL, and REUSE listing paths | More options to put surplus assets to work | Listings and owner workflow |
| Requesters struggle to find suitable resources | Structured marketplace discovery | Easier discovery of relevant supply | Functional search and filters |
| Requirements are fragmented or unstructured | Multi-item requirements with quantities and dates | Better-defined demand | Requirement creation and validation |
| Generic search does not ensure availability | SmartMatch eligibility rules | Fewer unsuitable results | Matching tests and reason explanations |
| Manual coordination is difficult to track | Request, owner decision, and booking statuses | Clearer operational handoff | End-to-end workflow |
| Asset use and recovery are hard to measure | Analytics based on persisted workflow records | Evidence-based utilization insights | Real-data metrics with documented definitions |

### What AssetLoop is—and is not

**AssetLoop is:**
- A B2B-oriented business asset utilization and recovery ecosystem.
- Structured around asset supply, business requirements, and owner approval.
- Designed to support rental, sale, and reuse paths.
- Intended to prioritize explainable, availability-aware matching.

**AssetLoop is not (in the MVP):**
- A generic consumer classifieds clone.
- A payment escrow or payment processor.
- A delivery or logistics operator.
- A formal asset verification, insurance, or dispute-resolution service.
- An environmental impact calculator without a defensible methodology.

## Expected Impact and Measurement

AssetLoop's impact should be demonstrated with real records and clearly defined metrics—not invented statistics.

| Impact area | Potential indicator | Measurement approach (once data exists) |
| --- | --- | --- |
| Asset utilization | Quantity or share of listed assets allocated for use | Compare listed quantity with active rental/reuse allocations |
| Resource discovery | Time to identify suitable supply | Measure time from requirement creation to eligible match |
| Owner value recovery | Rental income or sale value recorded by owners | Aggregate owner-reported or platform-recorded transaction values |
| Request fulfillment | Request approval and completion rates | Track status transitions across requests |
| Circular reuse | Quantity of assets redistributed | Count completed reuse allocations |
| Operational efficiency | Time spent coordinating requests | Measure workflow timestamps where available |

Environmental benefits, avoided purchases, or avoided emissions should not be claimed as quantified outcomes unless AssetLoop establishes a transparent calculation method, assumptions, and reliable source data.

## MVP Scope and Current Status

The current repository contains the application foundation and initial workspace interface. The product workflow above is planned functionality.

| Capability | Status in repository |
| --- | --- |
| React + TypeScript + Vite foundation | Implemented |
| Responsive app shell and navigation | Implemented |
| Workspace overview with honest empty states | Implemented |
| Dedicated workspace page layouts | UI implemented; domain operations not connected |
| Supabase client and environment boundary | Configured foundation |
| Authentication and organization membership | Not implemented |
| Persistent asset records and CRUD | Not implemented |
| Functional marketplace search over live listings | Not implemented |
| Structured requirement submission | Not implemented |
| SmartMatch logic and results | Not implemented |
| Request approval and booking lifecycle | Not implemented |
| Production analytics and notifications | Not implemented |
| Payments, logistics, and formal verification | Out of MVP scope |

The interface does not use seeded business records or fabricated metrics. Empty states and disabled controls are intentional until the corresponding backend workflow exists.

## Technology Stack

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

## Getting Started

### Prerequisites

- Node.js 22 or later
- npm

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

Vite prints the local development URL in the terminal (normally `http://localhost:5173`).

### Run checks

```bash
npm run lint
npm run build
```

### Environment configuration

The current workspace shell can run without Supabase credentials; it does not seed or display business records.

For future Supabase integration, copy `.env.example` to `.env.local` and provide the browser-safe project URL and publishable/anon key:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Never put a Supabase service-role key, database password, or other private secret in a `VITE_*` variable or frontend source. Vite exposes `VITE_*` values to the browser.

## Repository Structure

```text
src/
├── app/                 # Application composition, providers, and router
├── components/
│   ├── brand/           # AssetLoop brand component
│   ├── layout/          # Shared application shell
│   └── ui/              # Reusable shadcn/ui primitives
├── config/              # Environment and navigation configuration
├── features/
│   ├── landing/         # Public landing page
│   ├── dashboard/       # Workspace overview
│   └── workspace/      # Dedicated workspace page layouts
├── lib/                 # Shared utilities and Supabase client boundary
├── styles/              # Global styles and design tokens
├── types/               # Shared TypeScript types
└── main.tsx              # Browser entry point

docs/
├── architecture.md       # Current architecture and planned backend design
├── database-design.md   # Proposed database model and integrity rules
└── product-scope.md     # Product requirements, MVP scope, and roadmap
```

## Design Principles

- **Problem-first:** Each major feature must connect to a root challenge or stakeholder need.
- **Workflow over decoration:** Visual polish should support real operations, not imply functionality that is absent.
- **Explainability:** Matching criteria and status transitions should be understandable.
- **Data integrity:** Quantity, availability, and booking rules must be enforced by trusted backend operations.
- **Honest product states:** Do not fabricate inventory, match results, user verification, analytics, or impact.
- **Accessible by design:** Semantic structure, keyboard support, clear labels, and sufficient contrast are requirements.
- **Monochrome visual identity:** Primary black (`#0d0d0d`), charcoal (`#2b2b2b`), and light surface (`#e6e6e6`).

## Roadmap

1. **Foundation and workspace shell** — completed in the current repository baseline.
2. **Problem alignment and product documentation** — articulate stakeholders, workflows, and MVP boundaries.
3. **Asset management and marketplace** — create and manage listings with meaningful search and filters.
4. **Requirements and SmartMatch** — capture bulk needs and rank supply using deterministic eligibility rules.
5. **Requests and bookings** — implement owner decisions, date/quantity checks, and lifecycle status transitions.
6. **Persistence, security, and reliability** — connect Supabase, add authorization and Row Level Security, and establish automated tests.
7. **Analytics and impact evidence** — derive indicators from real records with documented definitions.

## Security and Data Handling

- Do not commit local environment files or credentials.
- Treat all browser-provided data as untrusted and validate it before use.
- Enforce organization-level access in the backend with PostgreSQL Row Level Security; frontend route checks are not an authorization boundary.
- Re-check rental availability atomically on the backend before confirming a booking.
- Do not claim a business, owner, or listing is verified unless a real verification process exists.

## Documentation

- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [Product Scope](docs/product-scope.md)

---

AssetLoop is an actively developed MVP. The repository is the source of truth for implemented functionality; diagrams and workflow descriptions in this README explain the intended product direction.
