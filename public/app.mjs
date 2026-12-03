import { buildDemo, packs, segments, spendCredits, toCsv } from "./demo-data.mjs";

const el = (id) => document.getElementById(id);
const form = el("campaign-form");
const rows = el("lead-rows");
const detail = el("detail-dialog");
const workspace = el("workspace-dialog");
const status = el("run-status");
let wallet = { signedIn: false, credits: 0 };
let pack = 25;
let activeDraft = "";
let leads = [];

function node(tag, text, style) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (style) item.className = style;
  return item;
}

function inputs() {
  if (!form.reportValidity()) return null;
  return buildDemo(el("segment").value, {
    market: el("market").value,
    role: el("role").value,
    offer: el("offer").value,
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
    node("h3", lead.channel === "Call" ? "Call brief" : "Email draft"),
  );
  if (lead.channel === "Email") content.append(node("p", lead.subject, "detail-meta"));
  content.append(node("p", lead.draft, "draft"));
  detail.showModal();
}

function render(result, heading, note) {
  leads = result;
  el("results-heading").textContent = heading;
  status.textContent = note;
  const counts = [
    [result.length, "Sample prospects"],
    [result.filter((lead) => lead.channel === "Email").length, "Email drafts"],
    [result.filter((lead) => lead.channel === "Call").length, "Call briefs"],
  ];
  el("metrics").replaceChildren(...counts.map(([count, label]) => {
    const metric = node("div", "", "metric");
    metric.append(node("strong", String(count)), document.createTextNode(label));
    return metric;
  }));
  rows.replaceChildren(...result.map((lead) => {
    const row = document.createElement("tr");
    const channel = document.createElement("td");
    channel.append(node("span", lead.channel, "chip"));
    const action = document.createElement("td");
    const button = node("button", "View draft", "link-button");
    button.type = "button";
    button.setAttribute("aria-label", `View draft for ${lead.company}`);
    button.addEventListener("click", () => showLead(lead));
    action.append(button);
    row.append(node("td", lead.company), node("td", lead.role), channel, node("td", `${lead.fit}%`, "fit"), action);
    return row;
  }));
}

function showWallet(message = "") {
  el("balance").textContent = `${wallet.credits} test credits`;
  el("mock-sign-in").hidden = wallet.signedIn;
  el("mock-top-up").hidden = !wallet.signedIn;
  el("mock-run").hidden = !wallet.signedIn;
  el("mock-run").disabled = wallet.credits < 3;
  el("mock-top-up").textContent = `Add ${pack} test credits`;
  el("workspace-link").textContent = wallet.signedIn ? "Demo workspace" : "Sign in";
  el("wallet-status").textContent = message || (wallet.signedIn && wallet.credits < 3 ? "This sample batch needs 3 test credits." : "");
}

function openWallet(choice = 25) {
  pack = choice;
  showWallet();
  workspace.showModal();
}

el("segment").addEventListener("change", (event) => {
  const preset = segments[event.target.value];
  el("market").value = preset.market;
  el("offer").value = preset.offer;
  el("role").value = preset.role;
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  try {
    const result = inputs();
    if (result) render(result, `Sample buyers · ${result[0].market}`, "Demo run complete");
  } catch (error) {
    status.textContent = error.message;
  }
});
el("copy-draft").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(activeDraft);
    el("copy-state").textContent = "Copied.";
  } catch {
    el("copy-state").textContent = "Select the draft text to copy it.";
  }
});
el("export").addEventListener("click", () => {
  if (!leads.length) return;
  const url = URL.createObjectURL(new Blob([toCsv(leads)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "prospectcircuit-demo.csv";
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
  wallet = { ...wallet, signedIn: true };
  showWallet("You are in the demo workspace. Add test credits to run a batch.");
  el("mock-top-up").focus();
});
el("mock-top-up").addEventListener("click", () => {
  wallet = { ...wallet, credits: wallet.credits + pack };
  showWallet(`${pack} test credits added. No charge.`);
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
    render(result, `Sample buyers · ${result[0].market}`, `Demo run complete · ${wallet.credits} test credits left`);
    el("demo").scrollIntoView();
    el("export").focus({ preventScroll: true });
  } catch (error) {
    showWallet(error.message);
  }
});
render(buildDemo("hvac", segments.hvac), "Sample buyers", "Sample results ready");
