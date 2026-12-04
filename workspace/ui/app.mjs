const byId = (id) => document.getElementById(id);
const form = byId("lead-form");
const outcomeForm = byId("outcome-form");
let state;
let selected;
let gmailOpened = false;

async function api(path, data) {
  const response = await fetch("/api/" + path, data === undefined ? undefined : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function formData() {
  return { ...Object.fromEntries(new FormData(form)), domain: selected.domain, reviewed: form.elements.reviewed.checked };
}

function showAccounts() {
  if (!state) return;
  const query = byId("search").value.trim().toLowerCase();
  const status = byId("filter").value;
  const accounts = state.leads.filter((lead) =>
    (!status || lead.status === status) && (lead.company + " " + lead.domain).toLowerCase().includes(query)
  );
  byId("accounts").replaceChildren(...accounts.map((lead) => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    const detail = document.createElement("small");
    detail.textContent = state.campaign.verticals[lead.vertical].label + " · " + (lead.outcome ? state.pipelineStages[lead.outcome.stage] : lead.status);
    button.type = "button";
    button.append(lead.company, detail);
    button.setAttribute("aria-pressed", String(lead.domain === selected?.domain));
    button.addEventListener("click", () => {
      select(lead);
      if (matchMedia("(max-width: 760px)").matches) byId("editor").scrollIntoView();
    });
    row.append(button);
    return row;
  }));
}

function showActions() {
  const approved = selected.status === "approved" && form.elements.reviewed.checked;
  const closed = ["suppressed", "sent", "sending", "uncertain"].includes(selected.status);
  for (const button of form.querySelectorAll("[data-action]")) {
    const action = button.dataset.action;
    button.hidden = action === "send" ? !approved || !state.smtp :
      action === "record-send" ? !approved || !gmailOpened : action === "suppress" ? selected.status === "suppressed" :
        action === "ai-draft" ? closed || !state.aiDrafts : closed;
  }
  byId("gmail").hidden = !approved;
}

function updateOutcomeFields() {
  const stage = outcomeForm.elements.stage.value;
  byId("meeting-field").hidden = stage !== "booked";
  outcomeForm.elements.meetingDate.required = stage === "booked";
  byId("qualification").hidden = stage !== "qualified";
  for (const key of ["companyFit", "decisionMaker", "confirmedProblem"]) {
    outcomeForm.elements[key].required = stage === "qualified";
  }
}

function showOutcome(lead) {
  byId("outcome").hidden = !lead.sentAt;
  if (!lead.sentAt) return;
  outcomeForm.reset();
  const choices = lead.availableOutcomes;
  outcomeForm.hidden = choices.length === 0;
  outcomeForm.elements.stage.replaceChildren(...choices.map((stage) => new Option(state.pipelineStages[stage], stage)));
  const current = lead.outcome;
  byId("current-outcome").textContent = [
    state.pipelineStages[current?.stage ?? "sent"], current?.meetingDate, current?.notes,
  ].filter(Boolean).join(" · ");
  byId("outcome-status").textContent = "";
  updateOutcomeFields();
}

function showMetrics(metrics) {
  const fields = ["sent", "replied", "booked", "held", "qualified"];
  for (const key of fields) byId("metric-" + key).textContent = metrics.total[key];
  byId("cohort-scores").replaceChildren(...Object.entries(metrics.cohorts).map(([vertical, values]) => {
    const row = document.createElement("tr");
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = state.campaign.verticals[vertical].label;
    row.append(heading);
    for (const key of ["accounts", ...fields]) {
      row.insertCell().textContent = values[key];
    }
    return row;
  }));
}

async function select(lead) {
  selected = lead;
  gmailOpened = false;
  byId("editor").hidden = false;
  byId("company").textContent = lead.company;
  byId("meta").textContent = [lead.domain, lead.market, lead.source, lead.status].filter(Boolean).join(" · ");
  byId("source").hidden = !lead.sourceUrl;
  byId("source").href = lead.sourceUrl || "#";
  const companyPhone = byId("company-phone");
  companyPhone.hidden = !lead.companyPhone;
  companyPhone.textContent = lead.companyPhone ? "Company line · " + lead.companyPhone : "";
  showOutcome(lead);
  const emailSource = byId("email-source");
  emailSource.textContent = [lead.emailSource, lead.verifiedBy && "Verified by " + lead.verifiedBy].filter(Boolean).join(" · ");
  if (lead.emailSourceUrl) {
    const link = document.createElement("a");
    link.href = lead.emailSourceUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "See inbox source";
    emailSource.append(" · ", link);
  }
  for (const name of ["firstName", "lastName", "role", "email", "sourceUrl", "observation", "question", "subject", "body"]) {
    form.elements[name].value = lead[name] ?? "";
  }
  if (!lead.role) form.elements.role.value = "Owner";
  form.elements.reviewed.checked = lead.status === "approved";
  byId("editor-status").textContent = "";
  showActions();
  showAccounts();
  if (!lead.subject && lead.observation && lead.question) {
    try {
      const draft = await api("draft", formData());
      if (selected === lead && !form.elements.subject.value && !form.elements.body.value) {
        form.elements.subject.value = draft.subject;
        form.elements.body.value = draft.body;
      }
    } catch (error) {
      if (selected === lead) byId("editor-status").textContent = error.message;
    }
  }
}

async function refresh(domain = selected?.domain) {
  state = await api("workspace");
  byId("pipeline").textContent = state.leads.length + " / " + state.campaign.goal;
  showMetrics(state.metrics);
  byId("verified").textContent = state.leads.filter((lead) => lead.verifiedBy).length + " provider-verified emails";
  byId("roles").textContent = state.campaign.roles.join(" · ");
  byId("buyer-roles").replaceChildren(...state.campaign.roles.map((title) => new Option(title)));
  const lead = state.leads.find((entry) => entry.domain === domain);
  if (lead) await select(lead);
  else showAccounts();
}

async function busy(button, message, work) {
  button.disabled = true;
  message.textContent = "Working…";
  try {
    message.textContent = await work();
  } catch (error) {
    message.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

byId("search").addEventListener("input", showAccounts);
byId("filter").addEventListener("change", showAccounts);
byId("check").addEventListener("click", (event) => {
  busy(event.currentTarget, byId("provider-state"), async () => {
    const result = await api("connections", {});
    return Object.entries(result).map(([name, status]) => name + " · " + status).join(" | ");
  });
});
byId("discover").addEventListener("click", (event) => {
  busy(event.currentTarget, byId("message"), async () => {
    const result = await api("discover", { vertical: byId("discover-vertical").value });
    await refresh();
    return result.added + " new accounts queued for review." + (result.exhausted ? " Search complete for this industry." : "");
  });
});

byId("import-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  busy(event.submitter, byId("message"), async () => {
    const file = data.get("csv");
    if (file.size > 125_000) throw new Error("Choose a CSV smaller than 125 KB.");
    const payload = { csv: await file.text(), vertical: data.get("vertical") };
    if (new TextEncoder().encode(JSON.stringify(payload)).length > 128_000) {
      throw new Error("Split this file into smaller CSVs.");
    }
    const result = await api("import", payload);
    await refresh();
    return result.added + " imported · " + result.duplicate + " duplicates · " + result.skipped + " missing or invalid company details";
  });
});

outcomeForm.elements.stage.addEventListener("change", updateOutcomeFields);
outcomeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = { ...Object.fromEntries(new FormData(outcomeForm)), domain: selected.domain };
  for (const key of ["companyFit", "decisionMaker", "confirmedProblem"]) {
    data[key] = outcomeForm.elements[key].checked;
  }
  busy(event.submitter, byId("outcome-status"), async () => {
    await api("outcome", data);
    if (selected.domain === data.domain) await refresh(data.domain);
    return "Outcome saved.";
  });
});

form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("input", (event) => {
  if (event.target.name !== "reviewed") {
    form.elements.reviewed.checked = false;
    gmailOpened = false;
  }
  if (selected.status === "approved" && event.target.name === "reviewed" && form.elements.reviewed.checked) {
    const data = formData();
    const changed = ["firstName", "lastName", "role", "email", "sourceUrl", "observation", "question", "subject", "body"]
      .some((name) => (selected[name] ?? "") !== data[name]);
    if (changed) selected = { ...selected, status: "research" };
  }
  showActions();
});
form.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  const data = { ...formData(), action, approvedAt: selected.approvedAt };
  if (["send", "record-send", "suppress"].includes(action)) {
    const prompt = action === "send" ? "Send one email to " + selected.email + "?" :
      action === "record-send" ? "Confirm you sent this email in Gmail." : "Suppress future outreach to this account?";
    if (!confirm(prompt)) return;
    data.confirmed = true;
  }
  busy(button, byId("editor-status"), async () => {
    if (action === "draft" || action === "ai-draft") {
      const draft = await api("draft", { ...data, useAI: action === "ai-draft" });
      if (selected.domain !== data.domain) return "";
      form.elements.subject.value = draft.subject;
      form.elements.body.value = draft.body;
      form.elements.reviewed.checked = false;
      showActions();
      return "Draft ready for review.";
    }
    await api("lead", data);
    if (selected.domain === data.domain) await refresh(data.domain);
    if (action === "verify" || action === "find-buyer") return "Business email verified. Review before approving.";
    if (action === "approve") return "Approved draft saved.";
    if (action === "suppress") return "Account suppressed.";
    return "Send recorded.";
  });
});
byId("gmail").addEventListener("click", (event) => {
  event.preventDefault();
  const tab = window.open("about:blank", "_blank");
  if (!tab) {
    byId("editor-status").textContent = "Allow pop-ups to open the Gmail draft.";
    return;
  }
  tab.opener = null;
  const lead = selected;
  api("lead", { action: "compose", domain: lead.domain, approvedAt: lead.approvedAt }).then(({ url }) => {
    tab.location.replace(url);
    if (selected !== lead) return;
    gmailOpened = true;
    showActions();
    byId("editor-status").textContent = "Gmail draft opened. Confirm the sending account in Gmail.";
  }).catch((error) => {
    tab.close();
    byId("editor-status").textContent = error.message;
  });
});

refresh().catch((error) => { byId("message").textContent = error.message; });
