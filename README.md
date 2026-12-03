# ProspectCircuit

ProspectCircuit is an automated B2B sales agent concept for small teams. Try a campaign from customer profile through first touch, reply handling, booking, attendance and qualification. Select different buyers to see interest, an opt-out or no response. Export the campaign as CSV, or simulate signing in and running it with prepaid credits. All campaign activity uses fictional sample data.

## Run locally

```sh
python3 -m http.server 4173 --directory public
node --test tests/demo.test.mjs
```

Open `http://localhost:4173`. Vercel serves the `public` directory without a build command.

Read the [product and release plan](PRODUCT-PLAN.md) for the paid service, credit rules, and PeopleDrivenAI pilot. The demo is a browser-only simulation.
