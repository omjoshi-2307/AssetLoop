# AssetLoop — Product Scope

## 1. Product vision

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

**Product promise:** Don't let valuable business assets sit idle. Put them back to work.

AssetLoop connects organizations that have underused equipment or infrastructure with organizations and event teams that need affordable access to those resources. It supports three asset lifecycle outcomes: **RENT**, **SELL**, and **REUSE**.

The product is not intended to be a generic consumer classifieds clone. Its core value is structured B2B asset utilization: quantities, dates, availability, location, owner decisions, and requirement-based discovery.

## 2. Problem statement

Businesses and institutions often own useful equipment that remains idle between projects, during quiet periods, or after an event. Meanwhile, startups, small businesses, training institutes, coworking spaces, and event organizers need equipment but may not have the budget or long-term need to purchase it.

The two sides are difficult to connect efficiently. A general listing alone does not solve the operational questions:

- Is the required quantity available?
- Is it available for the exact dates?
- Is the asset in an acceptable condition?
- Is the owner willing to rent, sell, or redistribute it?
- Is the location practical for the requester?
- Can an owner review and approve the request without double-booking the asset?

AssetLoop aims to make these details discoverable and actionable in one workflow.

## 3. Target users and roles

An organization can participate as both a supplier and a requester. Roles describe what a user is doing in a workflow, not necessarily mutually exclusive account types.

### Asset owner

A business, institution, or organization that controls equipment and can publish it for rental, sale, or reuse.

Typical needs:
- Record assets and quantities.
- Describe condition, location, and permitted use.
- Set rental rates and availability.
- Review incoming requests.
- Track confirmed bookings and asset returns.

### Requester

A startup, small business, department, project team, or institution seeking equipment.

Typical needs:
- Discover relevant assets.
- Compare availability, condition, location, and cost.
- Submit a structured enquiry or request.
- Track the owner's response.

### Event organizer

A hackathon, conference, workshop, training program, exhibition, or other event organizer. This is a priority requester scenario because event requirements are often temporary, date-specific, and high-volume.

Example requirement:
- 40 laptops
- 5 projectors
- 40 chairs
- Two-day rental period
- A specified delivery/pickup location
- A defined budget

The product should support a single structured requirement containing multiple asset categories and quantities, rather than forcing the organizer to search for each item as an unrelated consumer purchase.

## 4. Core asset lifecycle workflows

### RENT — temporary access and recurring value

Owners offer assets for a defined period while retaining ownership.

Required listing information:
- Asset name and category.
- Available quantity.
- Condition and relevant specifications.
- Location.
- Rental rate and rate unit (for example, per day or per week).
- Availability dates or calendar.
- Pickup/delivery terms.

Target workflow:
1. Owner publishes a rental listing.
2. Requester selects dates and quantity or submits a multi-item requirement.
3. The system checks that the requested quantity is available for the full period.
4. Request is sent to the owner.
5. Owner approves or declines.
6. Approval creates a confirmed booking and reserves the approved quantity.
7. Handover and return statuses can be recorded as later workflow steps.

### SELL — permanent ownership transfer

Owners publish surplus or decommissioned assets for sale.

Required listing information:
- Asset name, category, quantity, condition, and specifications.
- Asking price or price basis.
- Location and handover terms.
- Photos or supporting documents when available.

Target workflow:
1. Owner publishes a sale listing.
2. Buyer submits a purchase enquiry or offer.
3. Owner reviews and responds.
4. The parties coordinate the transaction outside the MVP unless a later payment feature is explicitly implemented.
5. Listing quantity/status is updated after the owner records completion.

### REUSE — extend useful asset life

Owners make suitable surplus resources available for redistribution, internal transfer, or circular reuse.

Required listing information:
- Asset and available quantity.
- Condition and suitability.
- Current location.
- Transfer or pickup terms.
- Whether the transfer is internal, free, or otherwise governed by an agreed arrangement.

Target workflow:
1. Owner publishes a reuse listing.
2. A requester identifies a suitable resource.
3. The owner reviews the reuse request.
4. The parties coordinate transfer.
5. The asset record is updated to reflect its new allocation.

REUSE should not be presented as a completed donation, recycling, or carbon-accounting service unless those capabilities are actually implemented.

## 5. Product differentiator: requirement-based SmartMatch

SmartMatch is the planned matching capability that connects structured demand to eligible supply.

### Inputs

- Asset category and optional specifications.
- Required quantity.
- Required start and end dates for rentals.
- Requester location or acceptable service area.
- Budget or price ceiling.
- Requested utilization path: RENT, SELL, or REUSE.

### Initial matching logic

The first implementation should be deterministic and explainable, not an opaque AI claim.

1. Filter out listings that do not match the requested utilization path and category.
2. Exclude listings that are inactive or do not meet essential condition/specification requirements.
3. For rentals, check date overlap and available quantity for the entire requested period.
4. Evaluate location/service-area suitability.
5. Compare the price with the requester's budget.
6. Rank eligible candidates using a documented score and show why each candidate matched or failed.

A result must never be described as available merely because its category matches. Quantity and date availability are essential rental constraints.

For a bulk request, the interface may show multiple eligible suppliers. Combining quantities across suppliers is a separate matching behavior and must clearly show the contribution and availability of each supplier; it must not silently imply that one supplier can fulfill the whole requirement.

### Explainability

Each match should show relevant reasons such as:
- Category and specification match.
- Quantity available.
- Date availability.
- Distance or service-area fit.
- Price within or above budget.

If no suitable match exists, show which constraints prevented a match rather than fabricating a result.

## 6. MVP modules and requirements

| Module | Intended responsibility | Current repository status |
| --- | --- | --- |
| Overview | KPIs, utilization summary, recent activity, sample listings | Initial UI implemented with demo data |
| Marketplace | Browse, search, and filter RENT/SELL/REUSE listings | Placeholder route |
| My Assets | Create, view, edit, and manage owned asset records | Placeholder route |
| Bookings | View rental requests, confirmed bookings, and date ranges | Placeholder route |
| Requests | Submit and review incoming/outgoing requests | Placeholder route |
| SmartMatch | Match structured requirements to suitable supply | Placeholder route |
| Analytics | Show utilization and recovery indicators from real records | Placeholder route |
| Settings | Organization profile and preferences | Placeholder route |

### MVP functional scope (planned)

- Asset listing CRUD with clear validation.
- RENT, SELL, and REUSE listing modes.
- Search and filters by category, location, mode, condition, and availability.
- Structured bulk requirements with multiple asset lines and quantities.
- Date-aware rental availability checks.
- Explainable rule-based SmartMatch.
- Request submission and owner accept/decline actions.
- Booking status and reserved-quantity updates.
- A dashboard based on persisted application records rather than hard-coded sample metrics.

### Explicitly out of scope for the first MVP

- Integrated payment processing or escrow.
- Automated delivery, transport, or logistics dispatch.
- Real-time chat or video calls.
- Advanced AI valuation or demand forecasting.
- Automated condition grading from photographs.
- ERP, CMMS, or procurement integrations.
- Insurance underwriting or legal verification services.
- Carbon-emissions calculations without a defensible methodology and source data.

These may be considered after the core lifecycle is reliable.

## 7. Important business rules

1. **Ownership and control:** Only an authorized owner or organization member may create or change that organization's asset listings.
2. **Quantity integrity:** A request cannot reserve more units than are available for the requested period.
3. **Date integrity:** Rental end date must be later than start date. Availability checks must consider overlapping confirmed reservations and any active holds.
4. **No double booking:** The final reservation operation must re-check availability atomically on the backend; a client-side check alone is insufficient.
5. **Owner approval:** A request is not a confirmed booking until the owner approves it and the reservation is successfully recorded.
6. **Status clarity:** Enquiry, pending request, approved booking, active rental, returned, declined, and cancelled states must not be conflated.
7. **Honest verification:** Do not label users or listings as verified without a real verification process.
8. **Transparent matching:** SmartMatch must show its constraints and reasons; it must not invent stock, availability, or prices.

## 8. Trust, operations, and business model

### Initial trust approach

The MVP should provide clear organization and owner details, asset condition descriptions, request history, and explicit approval states. Formal business verification, contracts, insurance, dispute handling, and audit-grade handover evidence are future capabilities unless implemented separately.

### Initial logistics approach

For the MVP, owners and requesters coordinate pickup or delivery directly and record agreed terms. AssetLoop should not imply that it operates a delivery network.

### Potential revenue model

Potential future revenue streams include a fee on completed rentals or sales, paid organization subscriptions, and promoted business listings. These are business hypotheses, not implemented payment features or validated revenue.

## 9. Current implementation versus roadmap

### Implemented in the current repository baseline

- React, TypeScript, and Vite project foundation.
- React Router configuration and shared application shell.
- Responsive desktop/mobile navigation.
- Sapphire & Slate styling foundation.
- Overview dashboard populated by local demonstration data.
- Interactive dashboard-level period, activity, listing, search, notification, and preview controls.
- Supabase client configuration boundary and environment template.

### Not yet implemented

- User authentication and organization membership.
- Persistent database records.
- Asset creation/editing workflows.
- Functional marketplace search over persisted listings.
- Requirement submission and SmartMatch.
- Rental availability reservation and booking lifecycle.
- Sale and reuse request processing.
- Production analytics and notifications.
- Payment, logistics, and formal verification integrations.

The implementation status should be updated whenever a feature is completed and validated. A visual placeholder is not a completed workflow.

## 10. MVP acceptance criteria

The MVP should not be considered functionally complete until a demonstrable end-to-end journey works:

1. An owner creates a listing with category, quantity, condition, location, mode, and relevant price/availability details.
2. An event organizer submits a multi-item requirement with quantities, dates, location, and budget.
3. SmartMatch returns only eligible listings and explains the match criteria.
4. The organizer submits a request for a selected quantity and date range.
5. The owner can approve or decline the request.
6. Approval reserves the correct quantity and prevents overlapping requests from overselling the same units.
7. The requester and owner can see the resulting status.
8. Dashboard summaries reflect the actual records and workflow changes.
9. Invalid inputs and unauthorized access are rejected.
10. Core workflows have automated tests for quantity, date overlap, approval, and authorization rules.

## 11. Product success indicators

Once real data exists, useful indicators include:
- Listed and available asset quantities.
- Share of listed assets actively rented or reused.
- Rental request approval and completion rates.
- Time from requirement submission to suitable match.
- Quantity of assets redeployed through reuse.
- Owner-reported rental income and sale recovery value.

Do not publish environmental impact or avoided-emissions figures without an explicit calculation method, assumptions, and reliable data sources.
