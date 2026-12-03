import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDemo, segments, spendCredits, toCsv } from "../public/demo-data.mjs";

test("each segment has three fictional, traceable results", () => {
  for (const [name, preset] of Object.entries(segments)) {
    const results = buildDemo(name, preset);
    assert.equal(results.length, 3);
    assert.equal(new Set(results.map((lead) => lead.id)).size, 3);
    assert.ok(results.every((lead) => lead.contact.endsWith(".example.test") || /^\+1 202-555-01\d{2}$/.test(lead.contact)));
    assert.ok(results.every((lead) => lead.draft.includes(preset.offer) && lead.source.startsWith("Sample")));
  }
});

test("the signed-in wallet spends exactly the delivered prospect count", () => {
  assert.throws(() => spendCredits({ signedIn: false, credits: 25 }, 3), /demo user/);
  assert.throws(() => spendCredits({ signedIn: true, credits: 2 }, 3), /needs 3/);
  assert.throws(() => spendCredits({ signedIn: true, credits: 2 }, -1), /no eligible/);
  assert.deepEqual(spendCredits({ signedIn: true, credits: 25 }, 3), { signedIn: true, credits: 22 });
});

test("CSV protects user-supplied formula prefixes", () => {
  const leads = buildDemo("pest", { ...segments.pest, role: "=SUM(1,2)" });
  assert.match(toCsv(leads), /"'=SUM\(1,2\)"/);
  assert.throws(() => buildDemo("pest", { ...segments.pest, role: "  " }), /Fill in/);
});
