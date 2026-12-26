# Integrating the Property Agent module into Kaizen

The source layout mirrors the Kaizen repository. The UI belongs in `apps/management-portal`. Java code belongs inside `backend/kaizen-api`, with agent coordination under `com.kaizen.pma.modules.agent`. Keep the public website, staff portal and React Native mobile application as separate application entry points using the same REST/OpenAPI contract. The landing prototype's FastAPI copy was disregarded in favour of the saved Java/Spring architecture.

```mermaid
flowchart TD
  A["Next.js Property Agent workspace"] --> B["Kaizen REST gateway"]
  B --> C["Spring Security and assigned-portfolio policy"]
  C --> D["Property Agent workflows"]
  D --> E["Shared business modules"]
  D --> F["Agent assistant"]
  E --> G["PostgreSQL and PostGIS"]
  F --> H["Local Ollama or approved inference"]
```

## Where the local interfaces connect

| Local interface | Kaizen production owner | Integration |
|---|---|---|
| `LocalSecurity`, `SessionController`, demo usernames | Identity and gateway | Replace form fixtures with Kaizen's public-account identity and approved role claims. Validate the token or session server-side. Resolve company, branch, jurisdiction, delegation and property assignment before reading. Reuse the gateway's existing cookie and CSRF model. The private staff login is for authorised staff. |
| `pa_property`, `pa_unit` | Portfolio and property | Reuse canonical property and unit UUIDs and assignment relations. Replace the local automatic owner with the verified owner relationship. Capture media, property permissions, ownership, provenance and draft reviews in their source modules. Replace client-side portfolio filtering at scale with paginated, bounded REST queries and PostGIS. |
| `pa_broker`, `pa_market_licence` | Agent and broker | Convert the local verification action into a documented application review and evidence workflow. Derive separate rating averages, volumes and deal counts from verified completed transactions. Keep evidence private. |
| `pa_work` leasing workflow rows | Listings, leasing, CRM and owner | Publish domain commands through established application services. Establish independent lifecycle aggregates and stable identifiers. Map an owner approval to the shared offer, not to a copy. Generate only approved public listing projections. |
| `pa_work` read-only records | Lease, finance, maintenance, asset health, condition and documents | Read permitted projections using trusted relationship checks. Feed status, dates and versioned references from source events or synchronous facades. |
| `pa_audit`, `pa_notification_read` | Audit and notifications | Preserve actor, company, jurisdiction, UTC timestamp, resource, previous/current state and correlation ID. Use after-commit events or an outbox for notifications. Add delivery preferences, deduplication, retries and dead-letter handling. |
| `AgentAssistant` | Dedicated AI module | Keep authorization and retrieval separate from generation. Use the common adapter, tracking and approval boundary. Integrate Spring AI and Ollama or an approved inference service when the rest of the app defines that contract. |

### Integrate safely

1. Run this ZIP against a separate PostgreSQL database and verify it locally. The source tree of the live backend and a current generated OpenAPI document were unavailable for this implementation. The Library frontend bundle shows that the existing portal already has its own Firebase, staff gate, and a MapLibre style hook. Reuse those entry points once the matching backend contracts can be checked.
2. Create a feature branch in Kaizen. Add the Property Agent entry route through the existing sign-in and role redirect. Move agent pages and CSS under the agent namespace to avoid overriding global portal styles. Reuse the portal's nav, identity and map components where they meet the same interaction requirements.
3. Remove the `demo` security/session and review adapters from the integration branch. Bring over application commands and API DTOs after defining the company memberships and ABAC policies with the shared modules. Retain the local project independently for Shriya's test runs. Do not add Flyway V1/V2 to a database that already has a migration history.
4. Adapt and merge migrations through Kaizen's next available Flyway versions. Import the OpenAPI client-generation workflow into the main portal and verify its central gateway prefix before changing frontend routes. The workspace in this ZIP has its API at `/api/v1/agent`. The Next.js rewrite is the local development gateway, not a deployed Spring Cloud Gateway or production ingress.
5. Test this agent with at least two companies, two independent owners, expired licences and revoked assignments. Cover direct record, pagination, map marker, export, document and AI access independently. Verify both URLs the browser renders and unauthorized API requests. Test simultaneous offers on one unit and stale status updates. Check UTC storage and market-local date display.
6. Connect secure private storage, PostGIS, notifications, signed lease/regulatory workflows and analytics as their shared modules become available. The local transactional schema intentionally needs only PostgreSQL 17. Validate data residency, retention, logging and deletion in staging before real customer data. The workspace uses an illustrative permission model and is not a compliance certification.

## REST contract

| Endpoint group | What Shriya can call |
|---|---|
| `/api/v1/session` | GET CSRF token. POST form login and logout via Spring Security filters. Filter-owned login/logout are described here since springdoc documents controllers by default. |
| `/api/v1/agent/me`, `/dashboard`, `/brokers`, `/licences/{market}` | Session profile, aggregate counts, search data and licence submissions |
| `/api/v1/agent/properties`, `/units` | Assigned properties and units, create local drafts, add units, save map entries, update readiness |
| `/api/v1/agent/work` | Assigned work register, create supported agent-side records, transition with a version, retrieve record history |
| `/api/v1/agent/notifications` | Derived due reminders with per-user and per-version read state |
| `/api/v1/agent/assistant/draft` | Contextual draft preview with source identifiers and provider label |
| `/api/v1/agent-review` | Separate local owner/admin accounts for mandate creation, offer decisions, listing and compliance review, and licence verification |

The service uses 401 for a missing session, 403 for a forbidden capability or missing CSRF token, 404 for records outside the caller's scope, and 409 for stale versions or failed workflow preconditions. It uses 400 for invalid payloads and relationships. PostgreSQL enforces consistency for one accepted local offer and one published local listing per unit. A version mismatch never overwrites a newer state. QAR and AED are derived from each assigned property's market and are displayed separately. The sales and upcoming-project markers are readable inventory in this kit. The executable transaction pipeline covers residential and commercial rentals.

## Design choices with follow-up integration

- The agent can read assigned property and unit records, accepted mandate state, and delegated operational projections. The agent cannot activate a tenancy, approve their own listing, sign a lease, accept an offer for an owner, choose a maintenance vendor, close a vendor job, or trigger payment.
- Offers and published listings in the local register use explicit states. Production needs scheduled expiry/withdrawal and outside-channel synchronization. A revoked local mandate withdraws published local listings for its property. Release an accepted offer through the owner review endpoint. Joint ownership, deposit refunds, signatures and legally binding decisions belong to shared modules.
- The local assistant has task buttons and editable previews. It offers no free-form chat, tools or public mutations. Ollama processes the scoped draft on a loopback endpoint with a timeout. Shared AI needs model policies, input classification, evidence retrieval, per-company quotas, and observability.
- Map cards use neutral building icons for synthetic inventory. The prototype's real listing photography, Google Maps style, and company-admin financial tabs are not required to run the local app. When using the shared map adapter, retain attribution and avoid sending private inventory or exact unit addresses to an unapproved provider.
