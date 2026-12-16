# Kaizen PMA · Property Agent requirements

**Owner** Shriya N. · **Markets** Qatar and Dubai · **Baseline** 15 December 2026

## Product boundary

A Property Agent takes an authorised owner instruction through listing readiness, marketing, enquiries, viewings, offer negotiation and an auditable handoff to leasing. The agent can coordinate post-offer and post-lease actions affecting assigned properties, but shared Kaizen modules own tenancy activation, contracts, payments, vendor approval and the financial ledger. Broker is a professional profile within Property Agent. Public users applying as an agent use the normal public identity path, supply market-specific licence details, and gain market permissions after verification. The local kit provides seeded identities and licence submissions while the full identity handoff is integrated.

Sources used were the live [Kaizen prototype](https://kaizenpma2.vercel.app/), its Property Agent dashboard and Company Administrator map, the saved **Kaizen PMA Enterprise Architecture and Implementation Roadmap** and **Pointwise Flow Diagrams**, the saved **Kaizen PMA Full Detailed Financial and Competitor Report**, and the saved frontend implementation bundle. The market benchmark covers relevant Qatar/Dubai discovery portals and regional property management products, with India and global references for comparable workflows. Vendor claims below reflect public documentation, which may not describe every plan or private workflow.

## Authority and handoffs

| Action | Property Agent | Owner | Company Admin / other Kaizen owner |
|---|---|---|---|
| Assign a property or delegate access | Request assignment, view and work the assigned scope | Authorise engagement for own property | Company Admin manages agency assignment, transfers and revocation. |
| Verify or suspend licence | Submit or renew market-specific evidence | View published verification status | Company Admin or authorised compliance reviewer verifies evidence and records reasons. |
| Accept an owner mandate | Accept or decline a dated mandate | Offer, amend or revoke own mandate | Compliance can review scope and supporting authority. |
| Publish a property advertisement | Create, submit, maintain and request withdrawal | Authorise the listing through the mandate | Authorised reviewer approves publishing after readiness and regulatory checks. Public website or connector publishes the approved projection. |
| Qualify enquiry and schedule viewing | Own assigned queue, capture consent and follow up | Receive relevant progress summaries | CRM controls routing and permission entitlements. |
| Award an offer | Capture and submit proposal, communicate authorised result | Accept, reject, negotiate or release the award | Leasing controls downstream contracting and handover. |
| Approve vendor, invoice or final closure | Coordinate and review assigned status | Select/approve vendor and final closure | Maintenance manages provider work orders. Finance approves ledger actions within its assigned authority. |
| Activate tenancy, process deposit or sign lease | Collect references and coordinate | Acts as contracting party within approved workflow | Shared leasing, document, payment and finance services verify required approvals and post the resulting states. |
| Apply AI output | Draft, review, edit and copy | May receive agent-reviewed communications | The appropriate user or business service authorises every publish, send, approval or transaction. |

## Competitor benchmark

| Reference | Public capability reviewed | Kaizen requirement | Source |
|---|---|---|---|
| Property Finder Qatar / UAE | Search agent or brokerage profiles, agent filters and verified-listing signals. UAE help describes licence details and official advertising verification. | Search by region, agency, licence and property focus. Show who verified each claim, as-of date and distinct licence, listing and performance indicators. | [Qatar agents](https://www.propertyfinder.qa/en/find-agent) · [Qatar brokerages](https://www.propertyfinder.qa/en/find-broker) · [UAE listing verification](https://help.propertyfinder.ae/hc/en-us/articles/38232187353746-How-Listings-Are-Verified-on-Property-Finder) |
| Bayut | Bayut's Profolio exposes listing and performance tools to agents. | Track agent activity, quality checks, traffic and enquiry conversion, and publish through permitted integrations only. | [Bayut Profolio](https://www.bayut.com/agentportal/profolio/) |
| Qatar Living Properties | Discovery and property search geared to Qatar. | Use Doha/Lusail district names, search across inventory, and keep common listing filters understandable to local customers. | [Qatar Living Properties platform](https://www.qatarliving.com/en/article/qatar-living-s-upgraded-properties-platform-for-smarter-faster-and-easier-property-search) |
| Saakin Qatar | Agency profiles expose advertising geography and active listings. | Make agency, market, specialisation and inventory associations easy to inspect on the broker directory. | [Saakin agencies](https://www.saakin.qa/real-estate-agencies) |
| Hudhud | Qatar-focused workflows for landlords, agencies, agents and tenants. | Support a clear bilingual, local operating flow and connect agent tasks to the lease and maintenance records rather than keeping a separate spreadsheet. | [Hudhud](https://management.hudhud.qa/) |
| MyAqaraty | Arabic and English workflows for property, tenants and payments. | Support RTL, Arabic search and useful default workflows that a small agency can run without extensive configuration. | [MyAqaraty](https://www.myaqaraty.com/) |
| PropertyPad | UAE property operations for multiple stakeholders with local document/cheque and reporting needs identified in Kaizen's competitor report. | Expose the relevant status from finance and document modules and distinguish operational activity from payment confirmation. | [PropertyPad](https://propertypad.ae/) |
| Ultra BMS | UAE-focused property management. | Design clean permissions across agency staff and shared administration, and support onboarding and imports as operational features. | [Ultra BMS](https://www.ultrabms.com/) |
| Buildium | Connected leasing, maintenance and accounting workflows. | Tie prospect activity to the unit and persistent role-owned records. Surface one status from each module. | [Buildium](https://www.buildium.com/) |
| AppFolio | Leasing CRM work queue and AI-to-agent handoff. | Show owner decisions, enquiries and viewing follow-ups in one queue. Draft with attributable context and leave action with the authorised user. | [AppFolio Leasing CRM](https://www.appfolio.com/services/leasingcrm) |
| Yardi Breeze | CRM follow-up, marketing, and online lease execution. | Separate operational readiness from legally signed leases. Carry approvals, templates and status into a shared leasing module. | [Yardi Breeze residential](https://www.yardibreeze.com/residential-features/) |
| NoBroker India | Tenant placement, agreements, rent collection assistance and inspections. | Support an explicit owner tenant-finder mandate, tenant coordination, agreement handoff and condition reporting. | [NoBroker tenant management](https://www.nobroker.in/prophub/property-management/tenant-management-service/) |

The hardest competitor to displace is often an agency’s current mix of WhatsApp, spreadsheets and listing portals. A map and an AI chatbot alone will not justify migration. Kaizen’s strongest pilot story is a single assignment-scoped workflow that makes stalled vacancies and approval delays visible, then proves whether leads reach viewings and approved offers faster.

## Basic requirements

| ID | Requirement and acceptance condition | Local kit |
|---|---|---|
| PA-01 | Public login and agent application, per-market licence number and expiry, supporting evidence, reviewer decision, renewal and role redirect. Pending or expired licence blocks regulated actions for that market. An agent may have multiple independently verified licences. | Local session and licence submissions, date gating, separate local review. Shared enrolment, evidence and verification sources pending. |
| PA-02 | Dashboard based on assigned records. Show property/unit counts, occupied/vacant units, active owner mandates, enquiries and expiring leases. Each number should reconcile to its records with the same scope/date filters. | Live KPIs and operational queues. |
| PA-03 | Assignment-based property and unit inventory. Capture identity, owner/agency authority, market, geography, unit identifier, purpose, beds, size, availability and asking terms. Drafts have explicit ownership and an audit record. | Property and rental-unit creation, read-only sale/upcoming inventory. Shared ownership and media approval pending. |
| PA-04 | Market explorer and listing details. Search by district, property or unit, filter portfolio type, bedroom count and purpose, toggle saved items and view availability/occupancy. Keep cards and markers linked, cluster pins and support an accessible list on small screens. | Live split map/list, bounds, pins, clustering and saved properties. |
| PA-05 | Broker Directory within Property Agent. Show display name, agency, brokerage, region, verification date, licence number/expiry, completed property count and separate owner/tenant reviews. Enable search and limit listings to legitimate verified profiles. | Verified fixtures, search and profile status. Counts/ratings are seeded. |
| PA-06 | Owner grants tenant-finder mandate with scope, expiry, instructions and fee basis. Agent accepts/declines. Owner may revoke. Publish only within an active mandate, active licence and reviewed advertising authority. | Separate demo owner/API; agent accepts, publication gate checks owner mandate. Evidence and compensation terms shared. |
| PA-07 | Listing draft, submission, review, return, publication and withdrawal. Listing freshness, explicit rent period, media, location, verification status, canonical URL and contact should be traceable. | Listing lifecycle and gates in local register. Public publish and robust content editing pending. |
| PA-08 | Enquiry capture and qualification with source, unit, due date, contact permissions, duplicate detection, status and chronology. Viewing appointment in the property timezone with attendance/no-show options and feedback. | Scoped enquiry and viewing, scheduling/statuses and related record validation. External intake, rescheduling and messaging pending. |
| PA-09 | Offer records capture rent, validity, requested terms, remarks, decision and approver. Protect against two accepted offers for one unit and stale state updates. Accepted offer starts handoff. | New, submitted, approved/rejected/released offers, optimistic locking, owner-only approval and onboarding handoff. |
| PA-10 | Leasing worklist shows active, upcoming and expired leases. Reminders, renewal follow-ups, document readiness and handover are visible to the assigned agent with role checks. | Lease status colours, date alerts and drafts. Signatures, deposits and tenant activation stay in shared modules. |
| PA-11 | Maintenance, condition, building health and commission information are readable through approved scopes. Owner retains vendor selection and closure. Finance retains reconciliation. | Assigned read-only projections and separately displayed QAR/AED figures. |
| PA-12 | Documents and GCC compliance. Register references, identify evidence and who reviewed it, see expiry dates, and avoid disclosing private contractual and identity data in client responses. | Metadata and demo advertising review. Upload/download, permissions on bytes and government checks pending. |
| PA-13 | In-app alerts for due/overdue tasks, lead follow-up, licence/mandate expiry, offer expiry and lease-related events. Separate seen state from underlying task status. | In-app reminders derived from dated work records, per-version read status. Other channels and licence reminders pending. |
| PA-14 | Responsive keyboard-operable UI with readable focus, status text, errors, empty screens and session transitions. Support English and Arabic, RTL graphics/buttons and market currency/time zone. | Responsive shell, Arabic nav and draft output; full localization and accessibility certification pending. |

## Advanced requirements

| ID | Requirement and measurable behaviour | Local status |
|---|---|---|
| PA-A1 | Optional company-authorised CRM access with assignment rules, contact consent, deduplication, round-robin routing and SLA clock. Keep basic leasing enquiries available when extended CRM is disabled. | Configurable CRM page and filtered work registers. Shared entitlement and routing pending. |
| PA-A2 | Search at scale using PostGIS viewport bounds, radius, nearest locations, GeoJSON/clustering with a result cap, paginated list and approved address provider. Never add private property rows to another role's marker payload. | Browser filtering, bounds and clustering on small assigned datasets. PostGIS and production map adapter pending. |
| PA-A3 | Authorised syndication queue for approved portals, external IDs, freshness, retries, receipts, deduplication and withdrawal. Import enquiries only from agreed sources. | Local listing state only. Requires portal agreements and public listing API. |
| PA-A4 | Lease handoff checklist for approved terms, jurisdiction-set documents, contract version, authorized registration/payment confirmation, room condition evidence, key handover and effective dates. Exposure follows need-to-know. | Onboarding record and readiness handoff. Contract automation is a larger Kaizen dependency. |
| PA-A5 | Broker performance calculated from completed distinct unit/process outcomes. Show completed count; show a conversion rate only with a disclosed denominator and date range. Separate verified owner and tenant averages and counts. Provide evidence, appeals and abuse monitoring. | Seeded count and two averages. Verified source events, moderation and audit of rating decisions pending. |
| PA-A6 | Reporting from controlled events. Track response time, elapsed vacancy, lead-to-viewing and viewing-to-offer conversion, approval age, unit readiness and agent attribution. CSV/export must preserve property and company scope. | Vacancy days, readiness, enquiries with completed viewings, and accepted offer count. Trend, attribution and export pending. |
| PA-A7 | Notifications via authorised email, messaging and calendar delivery with templates, opt-outs, rate limits, retries and a deduplicated event identifier. Use actual timezone/weekday in viewing messages. | In-app due list. Provider and calendar integrations pending. |
| PA-A8 | Document retention and private object storage, signed URL retrieval, per-object scope, scan/quarantine, evidence versions and deletion policy. | Register references only. |
| PA-A9 | Central SSO, role entitlement, company/branch/assignment scope, audit export, service metrics, query limits and recovery testing. Define p95 service targets and supported portfolio sizes in staging. | Spring Security demo session, CSRF, scoped reads, transactional mutations and history. SSO and staging performance validation pending. |

## Differentiating requirements

| ID | Capability | Acceptance and outcome |
|---|---|---|
| PA-U1 | **Vacancy Reduction Engine** | Age vacant units, show cleaning/MEP/inspection blockers, group actions by property, and compare conversion by market. Track median time from ready-to-market and vacant-to-accepted-offer by market. The local kit provides checklist writes, aging and basic conversion counts. Production must avoid treating asking-rent totals as realised losses. |
| PA-U2 | **Contextual map for leasing operations** | Keep cards, pins, saved properties and unit details in sync under the same agent authorization. Start with GCC overview and focus Qatar or Dubai in one click. Production should add captured listing media, configurable public address precision and due tasks surfaced from the selected asset. |
| PA-U3 | **Evidence-aware broker and owner mandate** | Show verified licence and checked date, separate owner/tenant ratings, count proven transactions, and carry the mandate through listing review and owner decisions. Measure time from mandate accepted to first qualified viewing. |
| PA-U4 | **Bilingual operational assistant** | Produce listing drafts, enquiry summaries, viewing prep, expiry follow-ups, owner update drafts and vacancy actions against selected assigned records. Show source references and whether output came from a template or model. Keep preview editable. Evaluate English/Arabic accuracy, invented figures, access-denial rate and edit-to-use rate. |
| PA-U5 | **GCC traceability** | Link advertisement checks, licensing, owner approval, tenant onboarding and condition records without duplicating people or lease records. Track time spent waiting on each approval and expired references. Local publication checks are generic fixtures. For example, Dubai DLD describes Madmoun QR verification, and Qatar’s Ministry of Justice provides individual brokerage licensing services. Confirm actual requirements by activity, entity and jurisdiction before go-live. [Dubai Land Department Madmoun](https://dubailand.gov.ae/en/news-media/dubai-land-department-provides-madmoun-service-to-verify-validity-of-real-estate-ads-via-qr-codes/) · [Qatar Ministry of Justice](https://moj.gov.qa/en/e-services/issuance-real-estate-brokerage-license-individual-broker) |

The larger Kaizen profitability, predictive building health, vendor accountability and condition-report systems are inputs from the owner, administration and maintenance modules. Shriya’s workspace needs delegated summaries and coordination actions from them. A standalone agent financial ledger or maintenance marketplace would duplicate those modules and undermine their approval boundaries.

## Release acceptance

| Scenario | Expected behaviour |
|---|---|
| Agent changes URL or AI input to another agent's property | 404 for out-of-scope object and no facts, marker, or export from the other agent's records. |
| Agent or anonymous client submits a privileged action | Missing session returns 401. Agent cannot approve an offer or publish a listing directly. Missing CSRF token on a session write returns 403. |
| Licence unverified, expired or covering a different market | Market-specific listing/offer actions are blocked server-side. Historical records remain subject to authorization. |
| Two reviewers accept offers on one unit, or a client repeats an old version | Only one active accepted offer. A stale status write fails with a 409 and leaves the newer record intact. |
| Unit unready or mandate or advertising review missing | Listing cannot enter approval or publish. Checklist changes and mandate revocation follow recorded actions. |
| Offer accepted | Agent can prepare onboarding, while unit occupancy and tenant roles remain governed by shared lease activation. |
| AI model unavailable | Request returns a labelled template fallback with existing scope checks and zero workflow writes. |
| Offline map tiles or untranslated contact text | Pin/list selection remains available. Locale and data limits are visible and covered in acceptance testing. |
| Two Gulf markets active | Market-local viewing times and separate QAR/AED amounts. No cross-currency total is accepted. |
