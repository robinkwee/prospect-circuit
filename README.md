# ProspectCircuit

ProspectCircuit is an automated B2B sales agent concept for small teams. Try a campaign from customer profile through first touch, reply handling, booking, attendance and qualification. Select different buyers to see interest, an opt-out or no response. Export the campaign as CSV, or simulate signing in and running it with prepaid credits. All campaign activity uses fictional sample data.

## Run locally

```sh
python3 -m http.server 4173 --directory public
node --test tests/demo.test.mjs
```

Open `http://localhost:4173`. Vercel serves the `public` directory without a build command.

Read the [product and release plan](PRODUCT-PLAN.md) for the paid service, credit rules, and PeopleDrivenAI pilot. The demo is a browser-only simulation.

## Private provider pilot

Use Node 22 and authorized provider keys in the process environment as
`APOLLO_API_KEY` and `HUNTER_API_KEY`, or point the corresponding `_FILE`
variables at secret files. The credential check is free and prints status only.

```sh
node scripts/provider-pilot.mjs check
node scripts/provider-pilot.mjs lookup /private/path/candidate.json
node --test tests/*.test.mjs
```

The candidate file contains `first_name`, `last_name` and an approved company `domain`.
Start with a role-confirmed candidate from the CRM-cleared account list.
A lookup can consume provider credits and prints a business email only when
Hunter reports it valid at that company domain. Keep inputs and output private.
The public demo uses fictional data, has no provider endpoint, and collects no payment.

## PeopleDrivenAI workspace

Run on a trusted machine with Node 22:

```sh
npm ci
npm start
```

Open `http://127.0.0.1:4175`. This is a private, single-operator workspace.
The server binds only to loopback. Use SSH forwarding for remote access.
SQLite persists leads and suppression in `.workspace/` by default. Set
`PC_DATA_DIR` to store data outside the checkout.

The PeopleDrivenAI profile targets Metro Manila HVAC and pest-control operators
with commercial clients, multiple crews, or recurring service. Start with the
owner or general manager. Operations and service managers can own the first
workflow fix. The worksheet starts with 25 company-sourced research records.

1. Set `APOLLO_API_KEY` and `HUNTER_API_KEY` from authorized accounts.
2. Check connections. Use **Find next 100 candidates** for a page of up to 100
   Metro Manila organizations. Review source evidence before outreach. Apollo
   company search can consume credits even if all records are duplicates.
3. Choose a buyer title or enter a known buyer, then request email verification.
   Provider verification can consume credits. Keep names and email addresses
   in the private workspace. The 1,000-account goal depends on actual coverage.
4. Review and approve each draft. Open it in the intended Google mailbox and
   confirm delivery in the workspace after sending. For single-message SMTP
   sending, set `PC_SMTP_HOST`, `PC_SMTP_PORT`, `PC_SMTP_USER` and
   `PC_SMTP_PASSWORD`. Default sender is `robin@peopledrivenai.org`.
   Set `PC_SENDER_EMAIL` and `PC_SENDER_NAME` for another approved sender.
   Check the mailbox or provider receipt before retrying any uncertain send.
5. Suppress accounts that opt out. Keep qualified attended audits as the
   campaign outcome rather than treating a draft or email as a booked call.

The public Vercel demo is served from `public/`. Live workspace routes and
runtime data are outside that directory.

### Managed SDR pilot

Open [the 60-day agency pilot plan](AGENCY-PILOT.md) for the offer, pricing
assumptions, qualification rules, and rollout. **Import accounts from CSV**
accepts Company Name and Website or Domain, plus optional Company Phone.
Imports enter research, and matching domains keep their previous records.

After a first touch is recorded as sent, use **Meeting outcomes** to log
positive replies, bookings, attendance, no-shows, and qualified attendance.
The scorecard shows unique accounts that reached each milestone. A direct
booking can advance without an email reply. The evidence note and qualification
checks are saved in the private database.

Optional: set `AI_GATEWAY_API_KEY` in the private service environment to
enable **Polish opening with AI**. It sends the company name, public
observation and discovery question to AI Gateway. The personalized opening
goes through normal review. The evidence-based draft works without a key.
