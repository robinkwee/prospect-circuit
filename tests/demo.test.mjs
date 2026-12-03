import { test } from "node:test";
import assert from "node:assert/strict";
import { advanceLead, buildDemo, segments, spendCredits, toCsv } from "../public/demo-data.mjs";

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

test("provider previews preserve fictional routes and carry source labels into exports", () => {
  const leads = buildDemo("pest", { ...segments.pest, contactSource: "lusha" });
  assert.equal(leads[0].contactSource, "Lusha preview");
  assert.equal(leads[0].contact, segments.pest.leads[0].contact);
  assert.match(toCsv(leads), /"Lusha preview"/);
  assert.throws(() => buildDemo("pest", { ...segments.pest, contactSource: "constructor" }), /sample data source/);
});

test("the Redstar campaign pairs BeatRoute with distribution buyers", () => {
  const leads = buildDemo("redstar", segments.redstar);
  assert.deepEqual(leads.map((lead) => lead.role), [
    "Head of Sales Operations", "General Manager", "Route-to-Market Director",
  ]);
  assert.ok(leads.every((lead) => lead.market === "Philippines" && /BeatRoute/.test(lead.draft)));
  assert.match(leads[0].draft, /distributor orders.*outlet coverage/);
  assert.equal(buildDemo("redstar", { ...segments.redstar, role: "Commercial Director" })[1].role, "Commercial Director");
  assert.doesNotMatch(buildDemo("hvac", segments.hvac)[0].draft, /Redstar|BeatRoute/);
});

test("selected decision-makers control sample roles and outreach", () => {
  const roles = ["Sales Director", "Head of Distribution"];
  const input = { ...segments.redstar, roles };
  const leads = buildDemo("redstar", input);
  assert.deepEqual(leads.map((lead) => lead.role), ["Sales Director", "Head of Distribution", "Sales Director"]);
  assert.ok(leads.every((lead) => lead.draft.includes(lead.role)));
  assert.throws(() => buildDemo("redstar", { ...input, roles: [] }), /at least one decision-maker/);
});

test("an interested buyer must book, attend and qualify in order", () => {
  let [lead] = buildDemo("hvac", segments.hvac);
  for (const stage of ["contacted", "interested", "booked", "attended", "qualified"]) {
    lead = advanceLead(lead);
    assert.equal(lead.stage, stage);
    assert.match(toCsv([lead]), stage === "qualified" ? /,"Yes"$/ : /,"No"$/);
  }
  assert.equal(advanceLead(lead), lead);
});

test("an opt-out ends outreach and no reply permits one follow-up", () => {
  const [, optedOut, silent] = buildDemo("hvac", segments.hvac);
  const suppressed = advanceLead(advanceLead(optedOut));
  assert.equal(suppressed.stage, "optedOut");
  assert.equal(advanceLead(suppressed), suppressed);

  let lead = silent;
  for (const stage of ["contacted", "noReply", "followedUp", "closed"]) {
    lead = advanceLead(lead);
    assert.equal(lead.stage, stage);
  }
  assert.equal(advanceLead(lead), lead);
});
