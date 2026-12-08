# AssetLoop — Product Scope

## 1. Product vision

**AssetLoop — Business Asset Utilization & Recovery Ecosystem**

**Product promise:** Don't let valuable business assets sit idle. Put them back to work.

AssetLoop connects organizations with underutilized equipment to organizations that need access to those resources. Its three lifecycle paths are **RENT**, **SELL**, and **REUSE**.

The product focuses on structured business requirements: quantities, dates, availability, location, condition, owner decisions, and explainable discovery.

## 2. Problem statement

Businesses and institutions may own useful equipment that remains idle between projects, during quiet periods, or after events. At the same time, startups, small businesses, training institutes, and event organizers need similar equipment but may not have the budget or long-term need to purchase it.

The two sides are difficult to connect efficiently:
- Suitable supply is difficult to discover.
- Requirements are often spread across calls, messages, and spreadsheets.
- Listings may omit quantity, condition, dates, or location.
- A category match does not prove that the requested quantity is available.
- Manual coordination makes requests and allocation status difficult to track.

AssetLoop aims to make existing supply discoverable and requirements actionable.

## 3. Participants and use cases

### Asset owner
A business or institution that controls equipment and can offer it for rental, sale, or reuse.

Needs:
- Publish accurate listings.
- Set quantities, condition, location, and terms.
- Review requests.
- Track allocation and returns.

### Requester
A startup, small business, institution, department, or project team seeking equipment.

Needs:
- Discover relevant assets.
- Compare quantity, condition, location, dates, and cost.
- Submit a structured request.
- Track the outcome.

### Event organizer
A priority requester scenario because events often need multiple categories in bulk for a defined period.

Example: 40 laptops, 5 projectors, and 40 chairs for a two-day event, within a defined budget and service area.

## 4. Core lifecycle workflows

### RENT
Temporary access while the owner retains the asset.

Required listing data:
- Asset name, category, specifications, and condition.
- Offered quantity.
- Location and service area.
- Rate, rate unit, and currency.
- Availability and rental terms.

Target workflow:
1. Publish a rental listing.
2. Submit requested quantity and dates.
3. Check date overlap and available quantity.
4. Submit a request.
5. Record the owner's decision.
6. Confirm the allocation atomically.
7. Track handover and return when those capabilities are implemented.

### SELL
Permanent transfer of surplus equipment.

Required listing data:
- Name, category, quantity, specifications, and condition.
- Asking price and currency.
- Location and handover terms.

The MVP may support enquiries and owner-recorded status. It must not imply that payments or legal transfer are platform-managed.

### REUSE
Redistribution or transfer of useful surplus resources.

Required listing data:
- Asset, quantity, condition, and suitability.
- Location and transfer terms.
- Any agreed cost or free-transfer terms.

Do not claim completed donation, recycling, or environmental accounting unless supported by implemented workflows and reliable evidence.

## 5. SmartMatch requirements

SmartMatch must be deterministic, explainable, and independently testable.

### Inputs
- Utilization path.
- Category and specifications.
- Required quantity.
- Rental start and end dates.
- Location or service area.
- Budget and currency.
- Minimum acceptable condition.

### Matching sequence
1. Validate and normalize the requirement.
2. Filter by active listing, utilization path, category, and specification.
3. Exclude unsuitable condition or inactive supply.
4. For rentals, check date overlap and available quantity.
5. Evaluate location and budget.
6. Rank eligible candidates with documented scoring.
7. Return match reasons and unmet constraints.

Never describe a category-only result as available. A bulk requirement may be fulfilled by several suppliers only when each contribution is explicit and independently checked.

## 6. MVP modules

| Module | Responsibility | Acceptance evidence |
| --- | --- | --- |
| Overview | Summaries derived from real workflow records | Metrics trace to persisted data; empty states and calculations are tested |
| Marketplace | Browse and filter active listings | Indexed, paginated filters return correct public records and accessible empty states |
| My Assets | Create and manage asset listings | Shared validation rules, positive quantities, and safe server-side mutations |
| Requirements | Submit multi-item needs | 1–20 independently defined items are persisted atomically; item limits, quantities, dates, and field-level errors are validated |
| SmartMatch | Find and explain eligible supply | Bounded deterministic matching, clear reasons, and tests for hard constraints and no-match cases |
| Requests | Submit and review requests | Server-validated transitions, duplicate/invalid request tests, and clear status announcements |
| Bookings | Track approved rental allocations | Atomic availability updates and concurrency tests prevent over-allocation |
| Analytics | Summarize actual utilization | Reproducible metrics from bounded queries, with no fabricated records |

## 7. Public workflow and owner-operation boundary

AssetLoop is intentionally designed as a public application without account-based access or account screens.

Public access must not grant unrestricted control over every record. The application must separate:
- Public listing discovery.
- Validated requirement and request submission.
- Sensitive listing edits and owner decisions.

Sensitive owner operations must be implemented through narrowly scoped server-side controls, such as high-entropy, expiring, single-use action links whose secret values are stored only as hashes. These controls must be scoped to a specific listing or request, rate-limited, revocable, and excluded from logs and analytics. Do not expose privileged database operations directly to the browser.

If a safe owner-action mechanism cannot be completed and tested, keep that operation unavailable rather than presenting an insecure public approval button.

## 8. Business rules and data integrity

1. Listing quantities must be positive integers.
2. Requested quantities must be positive and cannot exceed the currently eligible supply.
3. Rental end date must be on or after the start date.
4. Rental date ranges are inclusive at both ends throughout the current MVP.
5. Rental availability must use peak concurrent confirmed allocations across every day in the requested period; cancelled and completed bookings do not reserve units.
6. A match is not a reservation.
7. Approval must re-check availability inside an atomic database operation.
8. Concurrent approvals must not allocate the same units twice.
9. Status transitions must follow an explicit state machine.
10. Currency values are comparable only when their currencies match.
11. Public responses must not disclose private contact details, action secrets, or internal operational data.
12. Every server operation must validate identifiers and allowed state transitions.

### Implementation requirements across the workflows

Keep presentation components, domain calculations, data access, and server operations in separate, focused modules. Reuse typed contracts and validation rules for listings, requirement items, request states, and bookings so the same business rule cannot drift between screens.

Treat all submitted values as untrusted. Validate them at the server boundary, expose only the public fields needed for discovery, and protect database tables with least-privilege grants, Row Level Security, and constraints. Keep privileged credentials server-side. Sensitive owner operations must remain unavailable unless a scoped, expiring control is implemented and tested.

Marketplace filters and pagination belong in database queries. SmartMatch should evaluate a bounded candidate set, while rental approval must re-check and reserve inventory atomically. Avoid repeated full-table reads and duplicated calculations.

Verify each workflow with unit and integration tests, including malformed inputs, invalid state transitions, empty results, date overlap, and concurrent booking attempts. The interface should use semantic structure, visible keyboard focus, labelled controls, associated validation messages, sufficient contrast, and responsive layouts. A feature is not complete merely because its page renders.

## 10. Out of scope for the first MVP

- Integrated payments, escrow, or payouts.
- Automated logistics and delivery dispatch.
- Real-time chat or video.
- Advanced AI valuation or demand forecasting.
- Automated condition grading from photos.
- ERP and procurement integrations.
- Formal insurance, legal, or business verification services.
- Quantified emissions or ESG claims without a defensible methodology.

## 11. MVP acceptance journey

The core journey is complete only when:
1. A listing can be created with valid category, quantity, condition, location, mode, and terms.
2. A requester can submit a parent requirement containing multiple item records, each independently matchable and requestable.
3. SmartMatch returns only eligible listings with explanations.
4. A request can be submitted for a specific quantity and date range.
5. The owner decision is performed through a controlled operation.
6. Approval reserves the correct quantity atomically.
7. Concurrent requests cannot oversell the same inventory.
8. The resulting status is visible to the relevant participants through the supported public workflow.
9. Invalid and expired operations are rejected.
10. Automated tests cover the critical business rules.

## 12. Success indicators

Once real data exists, measure:
- Listed and available asset quantities.
- Rental and reuse allocation quantities.
- Request approval and completion rates.
- Time from requirement submission to eligible match.
- Owner-reported rental income or sale recovery value.

Do not publish fabricated metrics or quantified environmental impact.
