import { advanceLead, buildDemo, freeTokens, packs, segments, spendCredits, stages, toCsv } from "./demo-data.mjs";

const el = (id) => document.getElementById(id);
const form = el("campaign-form");
const rows = el("lead-rows");
const detail = el("detail-dialog");
const workspace = el("workspace-dialog");
const status = el("run-status");
const flowAction = el("flow-action");
const flowSteps = document.querySelectorAll(".flow-steps li");
const redstarPilot = location.pathname.replace(/\/$/, "") === "/redstar";
let wallet = { signedIn: false, credits: 0 };
let pack = 100;
let activeDraft = "";
let leads = [];
let selectedId = "";

function node(tag, text, style) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (style) item.className = style;
  return item;
}

function inputs() {
  if (!form.reportValidity()) return null;
  const roles = [...new FormData(form).getAll("buyer-role"), el("role").value];
  return buildDemo(el("segment").value, {
    market: el("market").value,
    roles,
    offer: el("offer").value,
    contactSource: el("source").value,
  });
}

function showLead(lead) {
  el("detail-title").textContent = lead.company;
  activeDraft = lead.draft;
  el("copy-state").textContent = "";
  const content = el("detail-content");
  content.replaceChildren(
    node("p", `${lead.role} · ${lead.channel} · ${lead.fit}% sample fit`, "detail-meta"),
    node("p", lead.signal + " " + lead.source + ".", "detail-evidence"),
    node("p", `Sample route: ${lead.contact}`, "detail-meta"),
    node("p", `Simulated data source: ${lead.contactSource}`, "detail-meta"),
    node("h3", lead.channel === "Call" ? "Call brief" : "Email draft"),
  );
  if (lead.channel === "Email") content.append(node("p", lead.subject, "detail-meta"));
  content.append(node("p", lead.draft, "draft"));
  el("approve-outreach").hidden = lead.stage !== "draft";
  detail.showModal();
}

function render(result, heading, note) {
  leads = result;
  selectedId = result[0].id;
  el("results-heading").textContent = heading;
  status.textContent = note;
  renderJourney();
}

function selectedLead() {
  return leads.find((lead) => lead.id === selectedId);
}

function renderJourney() {
  const lead = selectedLead();
  const stage = stages[lead.stage];
  el("flow-company").textContent = lead.company;
  el("flow-note").textContent = lead.stage === "qualified" && lead.qualificationNote ? lead.qualificationNote : stage.note;
  flowAction.hidden = !stage.action;
  flowAction.textContent = stage.action ?? "";
  el("review-draft").hidden = lead.stage === "draft";
  flowSteps.forEach((step, index) => {
    step.classList.toggle("step-done", index < stage.step);
    if (index === stage.step) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });

  const counts = [
    [leads.filter((entry) => entry.stage !== "draft").length, "Contacted"],
    [leads.filter((entry) => stages[entry.stage].step === 3).length, "Meetings booked"],
    [leads.filter((entry) => entry.stage === "qualified").length, "Qualified attended"],
  ];
  el("metrics").replaceChildren(...counts.map(([count, label]) => {
    const metric = node("div", "", "metric");
    metric.append(node("strong", String(count)), document.createTextNode(label));
    return metric;
  }));
  rows.replaceChildren(...leads.map((lead) => {
    const row = document.createElement("tr");
    const company = document.createElement("td");
    const button = node("button", lead.company, "link-button buyer-button");
    button.id = `buyer-${lead.id}`;
    button.type = "button";
    button.setAttribute("aria-pressed", String(lead.id === selectedId));
    button.addEventListener("click", () => {
      selectedId = lead.id;
      renderJourney();
      el(button.id).focus({ preventScroll: true });
    });
    company.append(button);
    const channel = document.createElement("td");
    channel.append(node("span", lead.channel, "chip"));
    row.classList.toggle("selected-buyer", lead.id === selectedId);
    row.append(company, node("td", lead.role), channel, node("td", `${lead.fit}%`, "fit"), node("td", stages[lead.stage].label));
    return row;
  }));
}

function advanceSelected() {
  leads = leads.map((lead) => lead.id === selectedId ? advanceLead(lead) : lead);
  renderJourney();
  (flowAction.hidden ? el("flow-company") : flowAction).focus({ preventScroll: true });
}

function showWallet(message = "") {
  el("balance").textContent = `${wallet.credits} test tokens`;
  el("mock-sign-in").hidden = wallet.signedIn;
  el("mock-top-up").hidden = !wallet.signedIn;
  el("mock-run").hidden = !wallet.signedIn;
  el("mock-run").disabled = wallet.credits < 3;
  el("mock-top-up").textContent = `Add ${pack} test tokens`;
  el("workspace-link").textContent = wallet.signedIn ? "Demo workspace" : "Sign in";
  el("wallet-status").textContent = message || (wallet.signedIn && wallet.credits < 3 ? "This sample batch needs 3 test tokens." : "");
}

function openWallet(choice = 100) {
  pack = choice;
  showWallet();
  workspace.showModal();
}

function applyPreset(segment) {
  const preset = segments[segment];
  el("market").value = preset.market;
  el("offer").value = preset.offer;
  el("role").value = "";
  el("recommended-roles").replaceChildren(...preset.recommendedRoles.map((role, index) => {
    const label = node("label", "", "role-option");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "buyer-role";
    checkbox.value = role;
    checkbox.checked = index < (segment === "redstar" ? 3 : 1);
    label.append(checkbox, document.createTextNode(role));
    return label;
  }));
}
el("segment").addEventListener("change", (event) => applyPreset(event.target.value));
function runPreview() {
  try {
    const result = inputs();
    if (result) render(result, `Sample buyers · ${result[0].market}`, `Data source: ${result[0].contactSource}`);
    return Boolean(result);
  } catch (error) {
    status.textContent = error.message;
    return false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  runPreview();
});
for (const button of document.querySelectorAll("[data-preview-source]")) {
  button.addEventListener("click", () => {
    el("source").value = button.dataset.previewSource;
    el("demo").scrollIntoView();
    if (runPreview()) flowAction.focus({ preventScroll: true });
  });
}
el("copy-draft").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(activeDraft);
    el("copy-state").textContent = "Copied.";
  } catch {
    el("copy-state").textContent = "Select the draft text to copy it.";
  }
});
flowAction.addEventListener("click", () => {
  const lead = selectedLead();
  if (lead.stage === "draft") showLead(lead);
  else advanceSelected();
});
el("review-draft").addEventListener("click", () => showLead(selectedLead()));
el("approve-outreach").addEventListener("click", () => {
  if (selectedLead().stage !== "draft") return;
  detail.close();
  advanceSelected();
});
el("export").addEventListener("click", () => {
  if (!leads.length) return;
  const url = URL.createObjectURL(new Blob([toCsv(leads)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = redstarPilot ? "prospectcircuit-redstar-sample.csv" : "prospectcircuit-demo.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = "Sample CSV downloaded";
});
el("workspace-link").addEventListener("click", () => openWallet());
for (const button of document.querySelectorAll("[data-pack]")) {
  button.addEventListener("click", () => {
    const choice = Number(button.dataset.pack);
    if (choice in packs) openWallet(choice);
  });
}
el("mock-sign-in").addEventListener("click", () => {
  if (wallet.signedIn) return;
  wallet = { signedIn: true, credits: freeTokens };
  showWallet("Your demo workspace starts with 10 free test tokens.");
  el("mock-run").focus();
});
el("mock-top-up").addEventListener("click", () => {
  wallet = { ...wallet, credits: wallet.credits + pack };
  showWallet(`${pack} test tokens added. No charge.`);
  el("mock-run").focus();
});
el("mock-run").addEventListener("click", () => {
  try {
    const result = inputs();
    if (!result) {
      workspace.close();
      form.reportValidity();
      return;
    }
    wallet = spendCredits(wallet, result.length);
    showWallet();
    workspace.close();
    render(result, `Sample buyers · ${result[0].market}`, `Sample buyers ready · ${wallet.credits} test tokens left`);
    el("demo").scrollIntoView();
    el("export").focus({ preventScroll: true });
  } catch (error) {
    showWallet(error.message);
  }
});
if (redstarPilot) {
  document.title = "ProspectCircuit · Proposed Redstar pilot";
  el("hero-category").textContent = "PROPOSED PILOT FOR REDSTAR ASIA SOLUTIONS";
  el("hero-emphasis").textContent = "BeatRoute opportunity.";
  el("hero-copy").textContent = "Find Philippine FMCG manufacturers and distributors with field sales teams, then turn relevant outreach into qualified discovery meetings.";
  el("hero-cta").textContent = "Try the BeatRoute campaign";
  el("redstar-source").hidden = false;
  el("pilot-scope").hidden = false;
  el("demo-heading").textContent = "BeatRoute sample campaign";
  el("demo-intro").textContent = "Target sales and distribution leaders. Try a first touch, reply, and qualified discovery meeting.";
  el("segment").replaceChildren(new Option("FMCG manufacturers and distributors", "redstar"));
}

applyPreset(el("segment").value);
render(inputs(), "Sample buyers", "Sample results ready");
