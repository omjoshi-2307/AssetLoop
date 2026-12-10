<!--
  ASSETLOOP · EDITORIAL PRODUCT README
  Visual system: charcoal / tangerine / butter / sage / blush.
  Custom SVG artwork lives in assets/readme/.
-->

<div align="center">
  <img src="https://raw.githubusercontent.com/omjoshi-2307/AssetLoop/main/assets/readme/hero.svg" width="100%" alt="AssetLoop — Don't let valuable business assets sit idle. Put them back to work." />
  <br/>
  <a href="https://assetloop-platform.vercel.app/"><img src="https://img.shields.io/badge/LIVE_DEMO-Visit_AssetLoop-D6A45D?style=for-the-badge&labelColor=171816" alt="Live demo" /></a>
  <a href="https://github.com/omjoshi-2307/AssetLoop/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/omjoshi-2307/AssetLoop/ci.yml?branch=main&style=for-the-badge&label=QUALITY%20CHECKS&labelColor=171816" alt="GitHub Actions quality checks" /></a>
  <a href="https://github.com/omjoshi-2307/AssetLoop"><img src="https://img.shields.io/badge/STACK-React_%2B_Supabase-C9D2A0?style=for-the-badge&labelColor=171816" alt="React and Supabase" /></a>
  <br/><br/>
  <img src="https://readme-typing-svg.demolab.com?font=DM+Mono&weight=500&size=15&duration=3000&pause=900&color=D6A45D&center=true&vCenter=true&width=720&lines=Discover+underutilized+business+assets;Match+real+requirements+with+available+supply;Coordinate+RENT+%C2%B7+SELL+%C2%B7+REUSE" alt="AssetLoop product tagline" />
</div>

<br/>

<div align="center">
  <sub><strong>BUSINESS ASSET UTILIZATION & RECOVERY</strong></sub>
  <br/>
  <sub>A structured marketplace for organizations to discover, request, and coordinate the productive use of existing resources.</sub>
</div>

---

## 00 / At a glance

AssetLoop is a B2B-oriented asset utilization platform that connects organizations with underused equipment, infrastructure, and surplus resources. It turns asset discovery into a structured workflow built around **what is available, what is needed, when it is needed, and how much can be allocated**.

Instead of treating every requirement as a simple product search, AssetLoop supports item-level demand, quantity-aware matching, partial fulfilment, owner decisions, and date-checked rental bookings.

| Project | Details |
| --- | --- |
| **Live application** | [assetloop-platform.vercel.app](https://assetloop-platform.vercel.app/) |
| **Repository** | [omjoshi-2307/AssetLoop](https://github.com/omjoshi-2307/AssetLoop) |
| **Product model** | RENT · SELL · REUSE |
| **Frontend** | React 19 · TypeScript · Vite 8 |
| **Backend** | Vercel Functions · Supabase PostgreSQL |
| **Quality pipeline** | GitHub Actions — lint, tests, production build |

## 01 / The utilization model

One asset can create value in different ways. AssetLoop brings three utilization paths into one discovery and coordination experience.

<p align="center">
  <img src="https://raw.githubusercontent.com/omjoshi-2307/AssetLoop/main/assets/readme/utilization-model.svg" width="100%" alt="AssetLoop utilization model: RENT for temporary access, SELL to recover value, and REUSE to extend an asset's useful life." />
</p>

- **RENT** — make equipment available for a defined period while retaining ownership.
- **SELL** — recover value from surplus assets through a permanent transfer.
- **REUSE** — redirect useful resources to another organization instead of leaving them idle.

## 02 / How AssetLoop works

<p align="center">
  <img src="https://raw.githubusercontent.com/omjoshi-2307/AssetLoop/main/assets/readme/workflow.svg" width="100%" alt="AssetLoop workflow: publish, describe, SmartMatch, request, owner review and rental booking." />
</p>

1. **Publish supply** — an owner creates an asset listing with category, quantity, condition, location, utilization path, price, and availability details.
2. **Describe demand** — a requester creates a requirement with up to 20 independently matchable items, shared context, and item-specific constraints.
3. **Discover with SmartMatch** — the client evaluates published listings and explains fit across the requirement criteria.
4. **Split when needed** — one requirement item can be fulfilled by multiple suppliers, each receiving a quantity-specific request.
5. **Coordinate decisions** — the owner retrieves requests and approves or declines them using the listing's owner access key.
6. **Book rentals** — an approved RENT request can be converted into a booking after the database rechecks overlapping-date inventory.

<sub>Important distinction: a SmartMatch result is not a reservation. Pending requests do not reserve inventory.</sub>

## 03 / Product capabilities

<sub>Implementation status reflects the repository's current code and database workflow. It is not a claim that every production scenario has been independently end-to-end tested.</sub>

### Marketplace & listings

- Public marketplace reads backed by shared Supabase data.
- Asset listing creation through server API routes.
- Public listing responses exclude private owner contact fields.
- Utilization paths, categories, quantity, condition, location, price, and availability are represented in the listing model.

### Requirements & SmartMatch

- Requirements can contain up to **20 items**.
- Each item can define its own category, utilization path, quantity, minimum condition, and optional budget.
- Deterministic, explainable matching evaluates category, path, condition, quantity, date coverage, location, budget, and currency compatibility.
- Matching runs in the browser against published listings returned by the API.
- Match explanations expose satisfied criteria and warnings; SmartMatch is rule-based, **not an AI model**.

### Partial fulfilment

- A single requirement item can be split across multiple supplier listings.
- Each supplier receives a request scoped to its own listing and quantity.
- Owner approval checks aggregate approved quantity and cost against the item's remaining demand and budget.
- Database-side checks protect the aggregate allocation operation.

### Owner inbox & decisions

- Owners can retrieve listing requests with a one-time owner capability key.
- Requests can be approved or declined through protected server endpoints.
- Raw owner keys are shown once; only their SHA-256 hashes are stored.
- Listings created before owner keys were introduced do not have a key and cannot use the owner inbox without a recovery flow.

### Rental bookings

- An approved RENT request can create a booking.
- Date-range availability considers concurrent upcoming and active bookings.
- Booking creation rechecks peak concurrent reservations at the database layer to prevent over-allocation.
- Owner booking retrieval and constrained booking-status transitions are implemented.
- SELL and REUSE approvals do not currently have equivalent inventory reservation enforcement.

### Requester history & platform safeguards

- Requesters can retrieve their requirement and request history across devices using a one-time requester access key.
- Only the hash of the requester key is stored.
- Endpoint-level rate limiting uses atomic database-backed windows and hashed source identifiers.
- Security headers and database privilege hardening are applied.
- A production security review is documented, including residual MVP risks.

## 04 / Implementation status

| Area | Current status |
| --- | --- |
| Public marketplace and shared listing persistence | **Implemented** |
| Asset listing creation | **Implemented** |
| RENT / SELL / REUSE listing paths | **Implemented in listing and requirement flows** |
| Multi-item requirements (up to 20 items) | **Implemented** |
| Deterministic SmartMatch | **Implemented** |
| Server-side request validation and persistence | **Implemented** |
| Supplier-level partial fulfilment | **Implemented** |
| Owner request inbox and approve / decline | **Implemented with capability keys** |
| Cross-device requester history | **Implemented with requester access keys** |
| Date-range rental availability | **Implemented** |
| Rental booking creation and management | **Implemented for RENT workflows** |
| Endpoint rate limiting and security hardening | **Implemented** |
| Conventional account authentication | **Not part of the current product model** |
| Online payments, refunds, delivery, and handover verification | **Not implemented** |
| Ratings, reviews, and real-time chat | **Not implemented** |
| Full organization verification and admin operations | **Not implemented** |

### Known boundaries

- **Capability-key access:** owner and requester access depends on saving the one-time key. There is no conventional account login or key recovery flow.
- **Legacy owner records:** listings created before owner capability keys were introduced cannot access the owner inbox through the current key flow.
- **Legacy requester records:** requirements created before requester keys were introduced are not recoverable through the cross-device requester inbox.
- **Rental-only reservation checks:** date-overlap inventory enforcement applies to RENT bookings. SELL and REUSE do not yet have equivalent reservation/decrement logic.
- **Pending requests:** submitting a request does not hold or reserve inventory.
- **Matching is advisory:** SmartMatch helps discover suitable listings; the server validates requests, and booking creation performs the authoritative rental inventory check.
- **No transaction layer:** payment processing, refunds, delivery logistics, handover verification, and legal transfer workflows are outside the current implementation.

## 05 / Architecture

AssetLoop keeps browser-facing product experiences separate from privileged operations. The frontend calls serverless API routes; those routes use server-side credentials to interact with Supabase. Database constraints and functions enforce critical allocation and booking invariants.

```mermaid
flowchart LR
    U[Requester / Owner] --> FE[React + TypeScript]
    FE --> API[Vercel API Functions]
    API --> DB[(Supabase PostgreSQL)]
    DB --> RLS[Row Level Security]
    DB --> TX[Atomic allocation & booking checks]
    FE --> MATCH[Deterministic SmartMatch]
    MATCH --> FE
```

### Technology palette

| Layer | Technologies |
| --- | --- |
| Application | React 19 · TypeScript · React Router 7 |
| Build & styling | Vite 8 · Tailwind CSS 4 |
| UI | shadcn/ui · Base UI · Lucide React |
| API | Vercel Serverless Functions |
| Database | Supabase PostgreSQL |
| Data access | Supabase JS client · server-side privileged client |
| Quality | ESLint · Node.js test runner · GitHub Actions |
| Deployment | Vercel |

### Repository map

```text
AssetLoop/
├── api/                       # Vercel API routes and shared backend helpers
├── assets/readme/             # README visual identity and workflow illustrations
├── docs/                      # Architecture, product, database, deployment, security
├── src/
│   ├── app/                   # App composition, providers, routing
│   ├── components/            # Brand, layout, and reusable UI
│   ├── features/
│   │   ├── landing/            # Public landing experience
│   │   ├── dashboard/          # Overview workspace
│   │   └── workspace/          # Product workflows, API, domain, store
│   ├── lib/                   # Shared utilities and Supabase client
│   └── styles/                # Global styles and design tokens
├── supabase/migrations/       # Versioned database schema and functions
├── tests/                     # Backend, domain, rate-limit, history tests
├── .github/workflows/         # CI quality pipeline
└── vercel.json                # Deployment and API routing configuration
```

## 06 / Security principles

- Keep privileged Supabase credentials on the server; never expose them in browser bundles.
- Use explicit public response contracts and exclude private owner information from public listing reads.
- Apply Row Level Security, least-privilege grants, parameterized operations, and database constraints.
- Protect owner and requester operations with scoped, high-entropy capability keys; store hashes rather than raw keys.
- Apply endpoint-specific rate limits and avoid retaining raw source addresses in rate-limit buckets.
- Revalidate public input on the server and make inventory-sensitive operations atomic.
- Document residual risks instead of presenting an MVP review as a penetration test.

Read the [Security Review](docs/security-review.md) for the scope of the review and its remaining risks.

## 07 / Run locally

### Prerequisites

- Node.js 26
- npm
- Supabase project credentials for backend-connected workflows

### Install dependencies

```bash
npm install
```

### Configure environment

Copy `.env.example` to `.env.local` and provide the values described in the [Deployment Guide](docs/deployment.md).

The `VITE_*` variables are browser-visible configuration. `SUPABASE_SECRET_KEY` is server-only and must never be exposed to client-side code.

### Start the frontend

```bash
npm run dev
```

Vite starts the frontend and prints its local URL. The `/api/*` routes require the Vercel Functions runtime, such as `vercel dev`, or a deployed Vercel environment; `npm run dev` alone does not run those API functions.

### Quality checks

```bash
npm run lint
npm test
npm run build
```

The GitHub Actions workflow runs these checks on pushes and pull requests targeting `main`.

## 08 / Documentation

- [Architecture](docs/architecture.md)
- [Product Scope](docs/product-scope.md)
- [Database Design](docs/database-design.md)
- [Deployment Guide](docs/deployment.md)
- [Security Review](docs/security-review.md)

---

<div align="center">
  <img src="https://raw.githubusercontent.com/omjoshi-2307/AssetLoop/main/assets/readme/hero.svg" width="100%" alt="AssetLoop — Discover better use for what already exists." />
  <br/><br/>
  <strong>ASSETLOOP</strong>
  <br/>
  <sub>Discover better use for what already exists.</sub>
  <br/><br/>
  <a href="https://assetloop-platform.vercel.app/">LIVE DEMO</a>
  &nbsp;·&nbsp;
  <a href="https://github.com/omjoshi-2307/AssetLoop">SOURCE CODE</a>
  &nbsp;·&nbsp;
  <a href="docs/architecture.md">ARCHITECTURE</a>
  &nbsp;·&nbsp;
  <a href="LICENSE">MIT LICENSE</a>
  <br/><br/>
  <sub>Built with React · TypeScript · Vercel · Supabase</sub>
  <br/>
  <sub>RENT &nbsp;·&nbsp; SELL &nbsp;·&nbsp; REUSE</sub>
  <br/><br/>
  <sub>© 2026 Om Arun Joshi. Released under the MIT License.</sub>
</div>
