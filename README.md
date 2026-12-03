# ProspectCircuit

ProspectCircuit is an automated B2B sales agent concept for small teams. Enter an ideal customer profile and offer, review sample prospects and draft outreach, and simulate signing in, topping up and running a prepaid batch. The demo uses fictional companies and contact routes.

## Run locally

```sh
python3 -m http.server 4173 --directory public
node --test tests/demo.test.mjs
```

Open `http://localhost:4173`. Vercel serves the `public` directory without a build command.

Read the [product and release plan](PRODUCT-PLAN.md) for the paid service, credit rules, and PeopleDrivenAI pilot. The demo is a browser-only simulation.
