# ProspectCircuit product plan

ProspectCircuit is an automated B2B sales agent for small teams that know whom they sell to but lack time to find and contact the right buyers. Take a customer profile and a first-meeting offer, find evidenced matches, and turn the approved prospects into a measurable meeting pipeline. PeopleDrivenAI is the first customer. Its pilot targets Metro Manila HVAC and pest-control companies with a free 15-minute Leak Audit.

## Market and position

11x Alice validates the end-to-end AI sales-development workflow. Its Growth plan starts at $36,000 a year, billed annually, with up to 2,000 new prospects a month. Pro and Enterprise are custom. Clay is an alternative for teams willing to assemble their research and outreach workflow. The initial ProspectCircuit hypothesis is that owners want a small prepaid batch, an evidence trail per lead, and a clear path from first contact to qualified attendance. A public demo lets them evaluate the workflow before buying. [11x pricing](https://www.11x.ai/products/alice/pricing) · [Clay pricing](https://www.clay.com/pricing)

Alice runs live prospect research, multichannel sequences, reply handling and calendar booking. ProspectCircuit’s demo lets a visitor follow the same sales stages with one sample campaign and see three outcomes. An interested buyer can book, attend and qualify. An opt-out ends the sequence. No response allows one follow-up before closing. The paid roadmap starts with evidence review and a supervised first touch. Live replies and calendar reconciliation follow once the pilot is verified. [Alice workflow](https://docs.11x.ai/alice/overview)

### Integration gaps and build order

| Priority | What Alice has live | What ProspectCircuit should ship |
| --- | --- | --- |
| Pilot | Connected inbox, real calendar availability and bi-directional CRM sync with ownership checks | Connect a permitted business inbox, Cal.com or Google Calendar, and Google Sheets. Read active company ownership before any outreach. Record reply, opt-out and calendar outcomes in the same campaign. |
| Next | Contact data, live buying signals, automated research and monitored sequences | Add one licensed enrichment source, measure Metro Manila coverage and cost, and add mailbox health, follow-up timing, and stop conditions. Integrate HubSpot when the first customer needs continuous CRM sync. |
| Later | LinkedIn, consented phone, SMS and WhatsApp, alongside email | Keep LinkedIn as a manual task until authorized access is available. Add other channels only after the pilot shows they solve a buyer or operator need. |

[11x integrations](https://docs.11x.ai/integrations) · [Alice workflow](https://docs.11x.ai/alice/overview)

| Proposed connection | Boundary for the paid product |
| --- | --- |
| Apollo | Search first, enrich only reviewed matches, and record the provider ID, date and acquisition cost. Product integration needs Apollo authorization. A customer-facing data product or resale may require a separate agreement. [Apollo API terms](https://www.apollo.io/terms/api) |
| Lusha | Evaluate the API as a second enrichment source for accounts with missing routes. Confirm written permission to embed or expose Lusha data before using it in the commercial app. [Lusha API and licensing](https://www.lusha.com/lusha-api/) |
| LinkedIn Sales Navigator | Store manually verified role evidence and source links in the pilot. Microsoft documents partner-gated Sales Navigator API access and says it is not currently accepting new partners. [Sales Navigator developer access](https://learn.microsoft.com/en-us/linkedin/sales/) |
| Floworks | Evaluate Alisha as an optional third-party execution service. Its materials describe CRM integration. Confirm a supported API or CRM handoff and how replies, opt-outs and meetings reconcile before treating it as a connector. [Floworks Alisha](https://www.floworks.ai/product/alisha) · [Floworks plans](https://www.floworks.ai/pricing) |

The public demo uses synthetic fixtures for its Apollo and Lusha previews. Keep provider-specific data and usage permissions attached to each paid record, including what can be exported to Sheets or shared with another tenant.

## Customer journey

| Step | Customer experience | Acceptance condition |
| --- | --- | --- |
| Try the demo | Pick a sample industry, edit the buyer profile and offer, approve a draft, simulate buyer responses and qualify an attended meeting. Export the current results or simulate a top-up. | Available without an account. Uses fictional data. No external searches, messages or payments. |
| Create a workspace | Sign in with an email link or Google, name the workspace and choose a market. The owner can add teammates later. | Server checks session and workspace membership on every private read and write. |
| Configure a campaign | Enter geography, company size and type, exclusions, buyer roles, offer, booking destination and language. Set contact limits. | Server validates inputs and shows the maximum credit cost and permitted source options. |
| Top up | Choose a pack, complete hosted checkout and get a receipt and wallet balance. | Grant credits only after verified payment. Closing checkout, duplicate events and failed payments do not change balance. |
| Research and review | The research agent finds companies, matches buyers and attaches source evidence for fit, role and business route. An operator reviews or rejects results. | No guessed addresses. Suppressed, duplicate or insufficiently evidenced results never settle a credit. |
| Contact | The outreach agent drafts a contextual email and a call brief. First release offers CSV, Google Sheets and opt-in email via a permitted provider after explicit approval. | Check channel eligibility, exact approved message, sender connection and latest suppression at dispatch. Human owners place phone calls in v1. |
| Measure | Track contacted, replied, booked, attended, qualified and won for each account. | One qualified attended meeting per unique meeting ID. An operator confirms qualification and the integration matches bookings and cancellations. |

The Paid MVP includes campaign creation, secure sign-in, payment, sourcing, review, CSV and Sheets handoff, first touch, and outcome logging. Calendar and reply sync follow the first supervised pilot. Add consented agent calling only after confirming the market rules and provider support. Use LinkedIn manually or through authorized access. Company sites, approved directories and licensed data providers supply automated research. Keep the evidence date and permission for each source. [LinkedIn terms](https://www.linkedin.com/legal/user-agreement) · [Philippine privacy guidance](https://privacy.gov.ph/right-to-object/)

## Pricing and unit economics

Test one credit per accepted, unique, contactable prospect with a sourced fit explanation and first-touch draft. A batch reserves one credit per requested result and settles only the accepted count. Release unused units for duplicates, suppressed contacts, zero matches, rejections and failed lookups. Exports and reviewing existing results use zero additional credits. A delivered lead is a prospect and creates no meeting guarantee. Keep credit costs for future channels out of the first offer until real provider costs are measured.

Each verified workspace gets 10 trial tokens once. For a campaign targeting up to 1,000 accepted leads, show fit and locked totals, then unlock the first 10 free and each additional verified email lead for one token. Enrich in batches as the workspace unlocks leads to avoid spending on unused inventory. Keep phone reveals out of the first offer.

| Proposed pack | One-time price | Price per token |
|---|---:|---:|
| Starter, 100 tokens | ₱2,990 | ₱29.90 |
| Growth, 300 tokens | ₱7,990 | ₱26.63 |
| Scale, 1,000 tokens | ₱24,900 | ₱24.90 |

Planning model at ₱64/USD, assuming $0.05–$0.10 in blended data charges per candidate and 65% acceptance: roughly ₱4,925–₱9,850 for 1,000 accepted leads. This is a sensitivity estimate. Paid SaaS data rights, plan minimums, labor, messaging and payment costs are outside it. With 10 trial leads and 990 paid at the bulk rate, a 65% contribution margin allows roughly ₱8,628 total variable cost per 1,000 delivered. Test 25 accounts before committing to the rate. Track provider spend, acceptance and time per accepted lead.

Start with Apollo for work email and Hunter for verification and email fallback. Apollo's standard email enrichment can charge one credit for a match, even without a usable email. Hunter's all-in-one verifier costs 0.5 credits per completed verification and finder costs one credit when an email is found. Lusha is a second-stage option for coverage gaps and phones once measured and licensed. Check applicable commercial rights before offering results in the paid product. [Apollo API pricing](https://docs.apollo.io/docs/api-pricing) · [Hunter API credits](https://help.hunter.io/en/articles/1970956-hunter-api) · [Lusha pricing](https://www.lusha.com/pricing/)

## System and permissions

- **Public web.** Vercel serves the public homepage and browser-only demo. Keep source data, credentials, payment keys and the paid campaign API out of the demo.
- **Private app.** Use a separate Vercel app surface with server-side auth and an isolated Supabase project. Implement owner and operator roles and workspace-scoped queries with RLS. Owner manages payments, connections and members. Operator can create runs and review drafts. Start with email-link sign-in and verify redirects and session cookies.
- **Data sources.** Keep provider integration adapters separate from campaign rules. Search with a licensed web search API and enrich with customer-approved sources. Store URLs, snippets, retrieval date and confidence. Check site or provider rights before caching or redistributing data.
- **Research and outreach.** Reuse the two specialist agents from the prototype behind typed tools. Run prospect research in a durable, bounded job. Treat all retrieved content as data. Require structured output and apply normalizers, deduplication, route eligibility and suppression in application code. Keep raw prompts and unneeded personal data out of general logs.
- **Pay and reserve.** Use a hosted checkout provider approved for the business, with PayMongo as a Philippines candidate. Derive price and credits from a server-side pack record. Validate webhook authentication, reconcile expected amount and currency, persist the event, and grant the purchase once. No raw payment details reach the app.
- **Sheets.** Use per-workspace Google OAuth with access limited to the selected file where supported. Push by stable lead ID, with retry protection and separate operator outcome fields. Offer CSV whenever Sheets is disconnected.
- **Outreach and meetings.** Let users connect a sender allowed for their use case. Resend is suitable only when opt-in matches its policy. For other campaigns, start with drafts and a seller-owned channel reviewed for that use. A separate dispatcher enforces approval, rate caps, sending hours, opt-outs and idempotency. Store provider refs and classify replies with manual override. Add Cal.com or Google Calendar sync for meetings and assign a human owner. [Resend acceptable use](https://resend.com/legal/acceptable-use)

## Records and workflow rules

| Record | Important fields and constraints |
| --- | --- |
| Workspace and membership | Workspace ID, user ID, role, unique workspace–user pair. Every campaign, prospect, credit entry and connection belongs to one workspace. |
| Campaign and run | Profile version, budget, max leads, run key, reserved/settled quantity, status, started and completed times, source adapter configuration. |
| Company, buyer and evidence | Normalized company domain, buyer identity when verified, channel route, source URL/date for each claim, source type, review and suppression state. Unique campaign/company key for the first pilot. |
| Dispatch | Approved content hash, reviewer, channel, campaign and prospect key, provider message ID, attempt state and delivery timestamps. |
| Meeting | Unique calendar UID within the workspace, lead key, booking state, scheduled time, attended flag, qualification and owner. Preserve cancellation and reschedule history. |
| Checkout and ledger | Provider checkout and event IDs, pack, amount/currency, workspace, signed event status, immutable grant/reserve/settle/release/refund entries and idempotency keys. Use integer minor units and integer credits. |
| Audit and privacy | Operator actions, source eligibility, suppression requests and retention/deletion status. Store secret references, never raw OAuth tokens in campaign records. |

Each credit mutation and its idempotency record is transactional. Reserve funds with an atomic balance check, make the worker retry with the same run ID, and settle each eligible lead with a unique ledger key. Cancellation releases unused reservations. Provider callbacks are reconciled against stored intent; duplicates return success without a second charge. After an ambiguous send, recover by provider ID or hold the record for review. Support can freeze a workspace, stop queued activity, reconcile a payment, and make an auditable adjustment.

## Pilot, release and success

| Phase | Deliverable | Exit criteria |
| --- | --- | --- |
| Public demo | Interactive profile, sample buyers, drafts, CSV and simulated wallet on GitHub and Vercel. | Anonymous flow works on desktop and mobile and makes no outbound calls or charges. |
| PeopleDrivenAI pilot | Review 25 eligible Metro Manila accounts across HVAC and pest control. Use fit sources and the free Leak Audit. Track contact, booking, attendance and qualification in Sheets. | Founder approves buyer criteria and outreach. Record data costs, operator time and delivery outcomes. Confirm prospects who meet the criteria attend and would justify another batch. |
| Paid beta | Ship sign-in, workspace isolation, prepaid checkout, ledger, bounded research and review, exports, and a supervised sender workflow. | Test signed-out access, tenant separation, insufficient balance, simultaneous runs, canceled runs, fake/duplicate payment events, provider timeouts, suppression and sends retried after uncertainty. Complete a payment sandbox pass, then one controlled charge and refund with approval. |
| Expansion | Add approved follow-ups, reply routing, calendar sync, team roles and integrations against validated demand. | Add a second customer and market without custom code. Monitor charge accuracy, bounce/complaint rates, cost per accepted prospect and qualified attendance. Define a rollback path for every release. |

Primary KPI is qualified meetings attended per eligible account. Report the denominator and cohort, and track cost per qualified attended meeting, outcomes by source and offer, contact accuracy, gross margin, repeat top-ups, and opt-outs. For the pilot, a qualified meeting requires attendance, a relevant operational need, and an accountable buyer or clear referral. Review the first 25 accounts weekly. Assess results against the customer's current process before increasing send volume.
