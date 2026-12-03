import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWorkspace } from "../workspace/server.mjs";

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
    const [lead] = leads;
    const { domain } = lead;
    assert.equal((await post("lead", { action: "send", domain, confirmed: true })).status, 409);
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
    const suppressed = await post("lead", { action: "suppress", domain }).then((response) => response.json());
    assert.equal(suppressed.status, "suppressed");
    assert.equal((await post("lead", send)).status, 409);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(directory, { recursive: true, force: true });
  }
});
