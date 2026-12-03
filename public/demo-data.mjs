export const segments = {
  hvac: {
    market: "Metro Manila",
    role: "Operations Manager",
    offer: "Free 15-minute Leak Audit to find one follow-up gap and a first fix.",
    leads: [
      { id: "hvac-1", company: "Northline Cooling", channel: "Email", fit: 96, signal: "Offers recurring care plans across several branches.", question: "How do you flag customers who are due for their next service?", contact: "operations@northline.example.test", source: "Sample company services page" },
      { id: "hvac-2", company: "Harbor Climate Services", channel: "Call", fit: 91, signal: "Supports commercial sites with scheduled preventive maintenance.", question: "Who follows up when a maintenance quote is still open?", contact: "+1 202-555-0141", source: "Sample company contact and maintenance pages" },
      { id: "hvac-3", company: "Clearbay Air & Mechanical", channel: "Email", fit: 87, signal: "Provides repairs, quotes and multi-unit installations.", question: "Where does your team record the owner and next action for a quote?", contact: "hello@clearbay.example.test", source: "Sample company installations page" },
    ],
  },
  pest: {
    market: "Metro Manila",
    role: "Owner",
    offer: "Free 15-minute Leak Audit to review the handoff from inspection to quote.",
    leads: [
      { id: "pest-1", company: "Fieldmark Pest Services", channel: "Email", fit: 96, signal: "Offers inspections and recurring treatment for commercial sites.", question: "What happens after a coordinator receives an inspection report?", contact: "team@fieldmark.example.test", source: "Sample company commercial services page" },
      { id: "pest-2", company: "Bayleaf Pest Management", channel: "Call", fit: 92, signal: "Provides warranty inspections for termite treatments.", question: "How do you track the next warranty inspection for each customer?", contact: "+1 202-555-0142", source: "Sample company warranty and contact pages" },
      { id: "pest-3", company: "Alder Site Care", channel: "Email", fit: 86, signal: "Schedules site assessments and works across multiple properties.", question: "Can a sales coordinator see which assessments are still awaiting a quote?", contact: "sales@alder.example.test", source: "Sample company assessments page" },
    ],
  },
  agency: {
    market: "Southeast Asia",
    role: "Managing Director",
    offer: "Free 20-minute pipeline review to identify a first improvement.",
    leads: [
      { id: "agency-1", company: "Commonline Studio", channel: "Email", fit: 95, signal: "Offers retainers for B2B brand and demand programs.", question: "How do you decide who follows up on an open retainer proposal?", contact: "team@commonline.example.test", source: "Sample company retainers page" },
      { id: "agency-2", company: "Ternwave Digital", channel: "Call", fit: 90, signal: "Runs workshops and client acquisition programs.", question: "How do workshop inquiries move from initial reply to an intro call?", contact: "+1 202-555-0143", source: "Sample company workshops and contact pages" },
      { id: "agency-3", company: "Brightspan Growth", channel: "Email", fit: 85, signal: "Works with B2B clients across several industries.", question: "Which early handoff is hardest to keep visible across your accounts?", contact: "hello@brightspan.example.test", source: "Sample company capabilities page" },
    ],
  },
};

export const packs = { 25: 499, 100: 1490, 300: 3990 };

export function buildDemo(segment, input) {
  const preset = segments[segment];
  if (!preset) throw new Error("Choose an industry.");
  const role = input.role.trim();
  const market = input.market.trim();
  const offer = input.offer.trim();
  if (!role || !market || !offer) throw new Error("Fill in the market, decision-maker, and offer.");

  return preset.leads.map((lead) => ({
    ...lead, role, market,
    subject: "A question about your follow-up workflow",
    draft: lead.channel === "Call"
      ? `Ask the office for the ${role}. Mention this company signal: ${lead.signal}\n\n${lead.question}\n\nIf they’re interested, offer the following meeting: ${offer}\n\nConfirm who would own the next step and record any request to stop.`
      : `Hi ${lead.company} team,\n\nCould you point me to your ${role}? ${lead.signal}\n\n${lead.question}\n\nIf you’d like to compare notes, here’s the offer: ${offer}\n\nWould an initial meeting be useful? If you’d prefer no follow-up, just reply stop.`,
  }));
}

export function spendCredits(wallet, count) {
  if (!wallet.signedIn) throw new Error("Continue as a demo user first.");
  if (!Number.isSafeInteger(count) || count < 1) throw new Error("This run has no eligible prospects.");
  if (!Number.isSafeInteger(wallet.credits) || wallet.credits < count) throw new Error(`Add test credits. This batch needs ${count}.`);
  return { ...wallet, credits: wallet.credits - count };
}

function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^\s*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(leads) {
  const fields = ["Company", "Buyer role", "Market", "Channel", "Sample contact", "Fit", "Fit signal", "Sample source", "Outreach draft"];
  const rows = leads.map((lead) => [lead.company, lead.role, lead.market, lead.channel, lead.contact, lead.fit, lead.signal, lead.source, lead.draft]);
  return [fields, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
