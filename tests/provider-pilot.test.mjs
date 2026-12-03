import assert from "node:assert/strict";
import test from "node:test";
import { runPilot } from "../scripts/provider-pilot.mjs";

const candidate = { first_name: "Alex", last_name: "Example", domain: "example.test" };
const keys = { Apollo: "apollo-test", Hunter: "hunter-test" };

test("Apollo matches the candidate and Hunter verifies the work email", async () => {
  const calls = [];
  const result = await runPilot("lookup", candidate, keys, async (url, options) => {
    calls.push(url.pathname);
    if (url.host === "api.apollo.io") {
      assert.equal(options.headers["X-API-KEY"], keys.Apollo);
      assert.deepEqual(JSON.parse(options.body), { ...candidate, reveal_personal_emails: false, reveal_phone_number: false });
      return Response.json({ person: { email: "alex@example.test" } });
    }
    assert.equal(options.headers["X-API-KEY"], keys.Hunter);
    assert.equal(url.searchParams.get("email"), "alex@example.test");
    return Response.json({ data: { status: "valid" } });
  });
  assert.deepEqual(calls, ["/api/v1/people/match", "/v2/email-verifier"]);
  assert.equal(result.email, "alex@example.test");
  assert.equal(result.emailSource, "Apollo");
});

test("Hunter finds a work email when Apollo has no business-domain route", async () => {
  const result = await runPilot("lookup", candidate, keys, async (url) => {
    if (url.host === "api.apollo.io") return Response.json({ person: { email: "alex@other.test" } });
    assert.equal(url.pathname, "/v2/email-finder");
    assert.equal(url.searchParams.get("domain"), candidate.domain);
    return Response.json({ data: { email: "alex@example.test", verification: { status: "valid" } } });
  });
  assert.equal(result.emailSource, "Hunter");
});

test("catch-all addresses are excluded and pending verifications can be retried", async () => {
  const fetcher = (status) => async (url) => {
    if (url.host === "api.apollo.io") return Response.json({ person: { email: "alex@example.test" } });
    return Response.json({ data: { email: "alex@example.test", status: "accept_all", verification: { status: "accept_all" } } }, { status });
  };
  assert.equal((await runPilot("lookup", candidate, keys, fetcher(200))).email, null);
  await assert.rejects(runPilot("lookup", candidate, keys, fetcher(202)), /incomplete/);
});
