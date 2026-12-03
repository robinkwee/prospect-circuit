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
