import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWorkspace } from "../workspace/server.mjs";
import { draftOpening } from "../workspace/ai-drafts.mjs";

test("workspace seeds real accounts, gates sending, and persists suppression", async () => {
  const directory = await mkdtemp(join(tmpdir(), "pc-workspace-"));
  const deliveries = [];
  const server = createWorkspace({ directory, mailer: { async sendMail(message) {
    deliveries.push(message);
    return { accepted: [message.to], messageId: "fake-accepted" };
  } } });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (name, data, origin = base) => fetch(base + "/api/" + name, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(data),
  });
  try {
    const { leads } = await fetch(base + "/api/workspace").then((response) => response.json());
    assert.equal(leads.length, 25);
    const importData = { vertical: "pest", csv: [
      "Company Name,Website,Company Phone,Email,Status",
      "Example Pest,https://www.example-pest.test/about,02 8647 7777,fake@example-pest.test,approved",
      "Missing domain,,,,",
    ].join("\n") };
    assert.deepEqual(await post("import", importData).then((response) => response.json()),
      { added: 1, duplicate: 0, skipped: 1 });
    assert.deepEqual(await post("import", importData).then((response) => response.json()),
      { added: 0, duplicate: 1, skipped: 1 });
    const imported = await fetch(base + "/api/workspace").then((response) => response.json());
    const added = imported.leads.find((entry) => entry.domain === "example-pest.test");
    assert.equal(added.status, "research");
    assert.equal(added.email, undefined);
    assert.equal(added.companyPhone, "02 8647 7777");

    const [lead] = leads;
    const { domain } = lead;
    assert.equal((await post("lead", { action: "send", domain, confirmed: true })).status, 409);
    assert.equal((await post("outcome", { domain, stage: "booked", meetingDate: "2025-11-10", notes: "Calendar record" })).status, 400);
    assert.equal((await post("draft", { domain, useAI: true })).status, 503);
    assert.equal((await post("draft", { domain }, "https://other.test")).status, 403);
    const draft = await post("draft", { domain }).then((response) => response.json());
    assert.match(draft.body, /15-minute Leak Audit/);
    assert.match(draft.body, /utm_source=prospectcircuit/);
    const approved = await post("lead", { ...lead, ...draft, email: "office@" + domain, role: "Owner",
      action: "approve", reviewed: true }).then((response) => response.json());
    assert.equal(approved.status, "approved");
    const compose = await post("lead", { action: "compose", domain, approvedAt: approved.approvedAt }).then((response) => response.json());
    assert.equal(new URL(compose.url).searchParams.get("to"), "office@" + domain);
    const send = { action: "send", domain, approvedAt: approved.approvedAt, confirmed: true };
    const results = await Promise.all([post("lead", send), post("lead", send)]);
    assert.deepEqual(results.map(({ status }) => status).sort(), [200, 409]);
    assert.equal(deliveries.length, 1);
    const outcome = (stage, fields = {}) => post("outcome", { domain, stage, notes: "Operator evidence", ...fields });
    assert.equal((await outcome("booked", { meetingDate: "2025-11-10" })).status, 200);
    assert.equal((await outcome("no-show")).status, 200);
    assert.equal((await outcome("booked", { meetingDate: "2025-11-12" })).status, 200);
    assert.equal((await outcome("held")).status, 200);
    assert.equal((await outcome("qualified")).status, 400);
    const criteria = { companyFit: true, decisionMaker: true, confirmedProblem: true };
    assert.equal((await outcome("qualified", criteria)).status, 200);
    assert.equal((await outcome("qualified", criteria)).status, 400);
    const scored = await fetch(base + "/api/workspace").then((response) => response.json());
    assert.deepEqual(scored.metrics.total, { accounts: 26, sent: 1, replied: 0, booked: 1, held: 1, qualified: 1 });
    assert.equal(scored.leads.find((entry) => entry.domain === domain).outcome.history.length, 5);
    const suppressed = await post("lead", { action: "suppress", domain }).then((response) => response.json());
    assert.equal(suppressed.status, "suppressed");
    assert.equal((await post("lead", send)).status, 409);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }
});

test("AI draft requests contain only the public evidence fields", async () => {
  const input = { company: "Example", observation: "Offers free inspections", question: "Who follows up?", email: "private@example.test" };
  const opening = await draftOpening(input, "test-token", async (url, request) => {
    assert.equal(url, "https://ai-gateway.vercel.sh/v1/chat/completions");
    assert.equal(JSON.parse(request.body).model, "openai/gpt-4.1-mini");
    assert.doesNotMatch(request.body, /private@example/);
    return Response.json({ choices: [{ message: { content: "I saw that your team offers free inspections." } }] });
  });
  assert.equal(opening, "I saw that your team offers free inspections.");
});
