# AssetLoop — Product Scope

## 1. Product Overview

**AssetLoop** is a B2B Business Asset Utilization & Recovery Ecosystem built to help enterprises, mid-market operators, and industrial teams eliminate idle asset waste. Across construction, manufacturing, logistics, facilities, and corporate IT/lab operations, high-value equipment frequently sits underutilized in one division or warehouse while another team pays full price to rent or purchase equivalent hardware.

AssetLoop unifies internal redeployment and trusted external B2B recovery into one operational platform centered on three workflows: **RENT**, **SELL**, and **REUSE**.

## 2. Target Users

- **Operations & Fleet Managers (Supply Owners):** Track owned assets, surface idle capacity, set rental rates or reuse availability, and manage handovers/returns.
- **Project Leads & Procurement Teams (Demand Seekers):** Discover available internal or partner assets quickly before commissioning new capital purchases or external rentals.
- **Finance & Capital Recovery Leads:** Monetize surplus or end-of-project equipment through structured B2B sales and track utilization ROI.
- **Sustainability & Circularity Officers:** Measure avoided capex, asset lifecycle extension, and internal reuse adoption.
- **Organization Administrators:** Manage workspace settings, team permissions, approval rules, and partner network visibility.

## 3. Core Lifecycle Workflows: RENT, SELL, and REUSE

### RENT — Short- and Medium-Term Utilization
- Owners publish idle assets with availability calendars, location, condition grade, and daily/weekly/monthly rates.
- Borrowers submit dated booking requests with project or site details.
- Approval transitions the booking through confirmed reservation, handover check-in, active deployment, and return inspection.

### SELL — Capital Recovery for Surplus Assets
- Owners mark decommissioned, excess, or end-of-project equipment for outright B2B sale with valuation/asking price and technical specs.
- Verified buyers submit purchase requests or structured offers.
- Confirmed transactions record disposition status and recovered capital value.

### REUSE — Internal & Circular Redeployment
- Organizations list surplus materials, fixtures, tools, or equipment for zero-capex internal transfer across departments/sites or circular B2B reuse.
- Requests track transfer justification, pickup/relocation logistics, and receiving department ownership.
- **SmartMatch** proactively connects surplus/idle supply with open requests across departments or approved partners to maximize reuse before purchasing new assets.

## 4. Core Platform Modules

1. **Overview (`/`)** — High-level operational summary: active utilization rate, idle asset pool, pending approvals, and recovered value.
2. **Marketplace (`/marketplace`)** — Search and filter B2B asset listings across `RENT`, `SELL`, and `REUSE` modes by category, location, condition, and availability.
3. **My Assets (`/assets`)** — Central inventory registry for adding assets, updating condition/maintenance status, and toggling listing availability.
4. **Bookings (`/bookings`)** — Calendar and timeline tracking for active rentals, upcoming handovers, and overdue returns.
5. **Requests (`/requests`)** — Unified queue for reviewing inbound requests on owned assets and monitoring outbound requests to other teams/orgs.
6. **SmartMatch (`/smartmatch`)** — Automated supply-to-demand pairing engine matching surplus assets against project needs and demand requests.
7. **Analytics (`/analytics`)** — Utilization efficiency, rental revenue, sale recovery totals, avoided procurement spend, and circular reuse metrics.
8. **Settings (`/settings`)** — Organization profile, team roles, approval defaults, and notification preferences.

## 5. MVP Scope & Future Possibilities

### Phase 1 (Current — Foundation)
- Clean Vite + React + TypeScript + Tailwind CSS v4 + `shadcn/ui` baseline
- Central React Router configuration with placeholder routes for all 8 core modules
- Supabase client boundary, environment configuration template, and engineering documentation
- **Sapphire & Slate** design token specification ready for UI implementation

### MVP Scope (Upcoming Phases)
- Organization-scoped authentication and role management via Supabase Auth + RLS
- Complete **Sapphire & Slate** responsive dashboard shell and reusable data tables/cards
- Asset CRUD, availability status, and multi-mode (`RENT` / `SELL` / `REUSE`) listing workflows
- Request submission, approval state machine, and booking schedule tracking
- Rule-based SmartMatch recommendations and core utilization/recovery KPIs

### Future Possibilities
- IoT / telematics utilization feeds to automatically flag underused equipment
- ERP, CMMS, and procurement system integrations (e.g., NetSuite, SAP, Procore)
- AI-assisted asset valuation, condition grading from inspection photos, and demand forecasting
- Automated ESG / carbon-avoidance reporting for circular reuse audits
- Escrowed B2B settlement, invoicing, and insurance verification workflows
