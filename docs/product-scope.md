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
| Overview | Summaries derived from real workflow records | Metrics trace to persisted data |
| Marketplace | Browse and filter active listings | Filters return correct records |
| My Assets | Create and manage asset listings | Validated create/update flows |
| Requirements | Submit multi-item needs | Quantities and dates validated |
| SmartMatch | Find and explain eligible supply | Deterministic matching tests |
| Requests | Submit and review requests | Correct status transitions |
| Bookings | Track approved rental allocations | No overbooking under concurrency |
| Analytics | Summarize actual utilization | Reproducible metric definitions |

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
3. Rental end date must be later than start date.
4. Use one consistent date interval convention; start-inclusive/end-exclusive intervals are recommended.
5. Overlapping confirmed allocations must be included in availability calculations.
6. A match is not a reservation.
7. Approval must re-check availability inside an atomic database operation.
8. Concurrent approvals must not allocate the same units twice.
9. Status transitions must follow an explicit state machine.
10. Currency values are comparable only when their currencies match.
11. Public responses must not disclose private contact details, action secrets, or internal operational data.
12. Every server operation must validate identifiers and allowed state transitions.

## 9. Six judging parameters

### Code Quality
- Strict TypeScript domain types.
- Separation of presentation, domain logic, data access, and server operations.
- Reusable validation and matching modules.
- Small, cohesive components and functions.
- Consistent naming and error handling.
- No dead code or misleading placeholders.

### Security
- Untrusted-input validation at server boundaries.
- Minimal database grants and Row Level Security on exposed tables.
- No privileged keys in browser bundles.
- Parameterized queries and safe output rendering.
- Scoped owner action controls, expiry, revocation, and rate limits.
- Database constraints for quantity, date, and state invariants.
- Safe error messages and secret-free logs.

### Efficiency
- Index common marketplace filters and date lookups.
- Filter and paginate at the database layer.
- Avoid N+1 queries and over-fetching.
- Use deterministic matching with bounded candidate sets.
- Use transactions for inventory changes.
- Monitor query plans and frontend bundle size.

### Testing
- Unit tests for validation, matching, date overlap, and quantity calculations.
- Integration tests for database constraints and server operations.
- Concurrency tests for booking approval.
- Negative tests for invalid payloads and expired/reused action links.
- UI tests for empty, loading, success, and error states.
- Reproducible lint and production build checks.

### Accessibility
- Semantic landmarks and heading hierarchy.
- Labels and instructions for all form controls.
- Full keyboard operation and visible focus.
- Accessible names for icon-only controls.
- Sufficient contrast and no color-only status indicators.
- Programmatically associated validation messages.
- Responsive layouts and reduced-motion support.

### Problem Statement Alignment
Every major feature must map to one of the root challenges:
- Underutilized assets → RENT, SELL, REUSE listings.
- Poor discovery → searchable marketplace.
- Unstructured demand → multi-item requirements.
- Unsuitable search results → quantity/date-aware SmartMatch.
- Manual coordination → request and allocation tracking.
- Unmeasured utilization → metrics based on real records.

Features that do not strengthen this path should be deferred.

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
2. A requester can submit a multi-item requirement.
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
