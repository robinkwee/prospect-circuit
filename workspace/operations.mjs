export const pipelineStages = {
  sent: "Sent",
  replied: "Positive reply",
  booked: "Booked",
  held: "Held",
  qualified: "Qualified held",
  "no-show": "No-show",
  closed: "Closed",
};

const nextStages = {
  sent: ["replied", "booked", "closed"],
  replied: ["booked", "closed"],
  booked: ["held", "no-show", "closed"],
  "no-show": ["booked", "closed"],
  held: ["qualified", "closed"],
  qualified: ["held"],
  closed: [],
};

export function availableOutcomes(lead) {
  return lead.sentAt && lead.status === "sent"
    ? nextStages[lead.outcome?.stage ?? "sent"] ?? []
    : [];
}

export function recordOutcome(lead, input, now = new Date()) {
  const stage = input.stage;
  if (!availableOutcomes(lead).includes(stage)) return { error: "That outcome is unavailable. Refresh the account." };
  const notes = typeof input.notes === "string" ? input.notes.trim().slice(0, 1000) : "";
  const previous = lead.outcome ?? {};
  const outcome = { ...previous, stage, notes };
  if (!notes) return { error: "Add a short evidence note for this outcome." };

  if (stage === "booked") {
    const date = input.meetingDate;
    const timestamp = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date) : NaN;
    if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) {
      return { error: "Enter the meeting date." };
    }
    outcome.meetingDate = date;
  }

  if (stage === "held" || stage === "no-show") {
    // Manila is UTC+08:00 year-round.
    const today = new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (previous.meetingDate > today) return { error: "Log attendance on or after the meeting date." };
  }

  if (stage === "qualified") {
    if (input.companyFit !== true || input.decisionMaker !== true || input.confirmedProblem !== true) {
      return { error: "Confirm company fit, buyer authority, and a relevant problem." };
    }
    outcome.qualification = { companyFit: true, decisionMaker: true, confirmedProblem: true };
  }
  if (previous.stage === "qualified" && stage === "held") {
    delete outcome.qualification;
    delete outcome.qualifiedAt;
  }

  const timestampField = { replied: "repliedAt", booked: "bookedAt", held: "heldAt", qualified: "qualifiedAt" }[stage];
  if (timestampField) outcome[timestampField] ??= now.toISOString();
  outcome.updatedAt = now.toISOString();
  outcome.history = [...(previous.history ?? []), {
    stage, notes, at: outcome.updatedAt, ...(stage === "booked" ? { meetingDate: outcome.meetingDate } : {}),
  }];
  return { ...lead, outcome };
}

export function summarize(leads) {
  const summarizeRows = (rows) => ({
    accounts: rows.length,
    sent: rows.filter((lead) => lead.sentAt).length,
    replied: rows.filter((lead) => lead.outcome?.repliedAt).length,
    booked: rows.filter((lead) => lead.outcome?.bookedAt).length,
    held: rows.filter((lead) => lead.outcome?.heldAt).length,
    qualified: rows.filter((lead) => lead.outcome?.qualifiedAt).length,
  });
  return {
    total: summarizeRows(leads),
    cohorts: Object.fromEntries(["hvac", "pest"].map((vertical) => [
      vertical, summarizeRows(leads.filter((lead) => lead.vertical === vertical)),
    ])),
  };
}
