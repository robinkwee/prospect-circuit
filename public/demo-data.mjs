export const segments = {
  hvac: {
    market: "Metro Manila",
    role: "Operations Manager",
    recommendedRoles: ["Operations Manager", "Owner", "Service Manager", "General Manager"],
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
    recommendedRoles: ["Owner", "Operations Manager", "Service Manager", "General Manager"],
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
    recommendedRoles: ["Managing Director", "Founder", "Head of Sales", "Head of Business Development"],
    offer: "Free 20-minute pipeline review to identify a first improvement.",
    leads: [
      { id: "agency-1", company: "Commonline Studio", channel: "Email", fit: 95, signal: "Offers retainers for B2B brand and demand programs.", question: "How do you decide who follows up on an open retainer proposal?", contact: "team@commonline.example.test", source: "Sample company retainers page" },
      { id: "agency-2", company: "Ternwave Digital", channel: "Call", fit: 90, signal: "Runs workshops and client acquisition programs.", question: "How do workshop inquiries move from initial reply to an intro call?", contact: "+1 202-555-0143", source: "Sample company workshops and contact pages" },
      { id: "agency-3", company: "Brightspan Growth", channel: "Email", fit: 85, signal: "Works with B2B clients across several industries.", question: "Which early handoff is hardest to keep visible across your accounts?", contact: "hello@brightspan.example.test", source: "Sample company capabilities page" },
    ],
  },
  redstar: {
    market: "Philippines",
    role: "Head of Sales Operations",
    recommendedRoles: ["Head of Sales Operations", "Route-to-Market Director", "General Manager", "Sales Director", "Head of Distribution", "Commercial Director", "National Field Sales Manager"],
    offer: "A 20-minute sales and distribution workflow review with Redstar to map rep visits, distributor orders, and outlet coverage, and assess where BeatRoute could help.",
    seller: "Redstar Asia Solutions",
    qualificationNote: "Attended and qualified. The buyer owns the sales workflow, confirmed a distribution problem, and agreed on a next step.",
    leads: [
      { id: "redstar-1", company: "Amihan Food Brands", buyerRole: "Head of Sales Operations", channel: "Email", fit: 96, signal: "Lists regional distributors and is expanding its field sales team.", question: "How do your sales team and distributors see which outlets were visited and which orders are still open?", contact: "salesops@amihan-foods.example.test", source: "Sample distributor network and careers pages" },
      { id: "redstar-2", company: "Northbay Consumer Distribution", buyerRole: "General Manager", channel: "Call", fit: 92, signal: "Supplies independent retailers across Luzon through route-based delivery.", question: "Can your team see outlet coverage and unfulfilled orders by route before the next visit?", contact: "+1 202-555-0144", source: "Sample service area and company pages" },
      { id: "redstar-3", company: "Pulo Home & Personal Care", buyerRole: "Route-to-Market Director", channel: "Email", fit: 88, signal: "Lists grocery and independent retail channels and is adding distributor partners.", question: "When a distributor adds new outlets, how does your team verify coverage and orders against the rollout plan?", contact: "trade@pulo-home.example.test", source: "Sample retail channel and partner pages" },
    ],
  },
};

export const freeTokens = 10;
export const packs = { 100: 2990, 300: 7990, 1000: 24900 };
export const sampleSources = {
  website: "Company websites",
  apollo: "Apollo preview",
  lusha: "Lusha preview",
  hunter: "Hunter preview",
};

export const stages = {
  draft: { label: "Draft ready", step: 0, action: "Review outreach", note: "Check the source, buyer and first touch." },
  contacted: { label: "First touch", step: 1, action: "Simulate response", note: "Sample outreach approved and recorded." },
  interested: { label: "Interested", step: 2, action: "Book sample meeting", note: "“Yes, I’d be happy to discuss this.” Follow-ups paused." },
  optedOut: { label: "Opted out", step: 2, note: "“Please remove us from your list.” The business route is suppressed." },
  noReply: { label: "No reply", step: 2, action: "Simulate one follow-up", note: "No response after three simulated days." },
  followedUp: { label: "Follow-up sent", step: 2, action: "Close sample sequence", note: "One follow-up recorded. No further touches are scheduled." },
  closed: { label: "Closed", step: 2, note: "No response. Sample sequence ended." },
  booked: { label: "Booked", step: 3, action: "Mark attended", note: "Sample calendar booking confirmed for Tuesday at 10:30 AM." },
  attended: { label: "Attended", step: 3, action: "Mark qualified", note: "The buyer attended. Confirm fit before counting it as qualified." },
  qualified: { label: "Qualified", step: 3, note: "Attended and qualified. The buyer owns the workflow and confirmed a relevant need." },
};

const nextStage = {
  draft: "contacted",
  interested: "booked",
  noReply: "followedUp",
  followedUp: "closed",
  booked: "attended",
  attended: "qualified",
};

export function advanceLead(lead) {
  const stage = lead.stage === "contacted" ? lead.sampleResponse : nextStage[lead.stage];
  return stage ? { ...lead, stage } : lead;
}

export function buildDemo(segment, input) {
  const preset = segments[segment];
  if (!preset) throw new Error("Choose an industry.");
  const roles = [...new Set((input.roles ?? [input.role ?? ""]).map((role) => role.trim()).filter(Boolean))];
  const market = input.market.trim();
  const offer = input.offer.trim();
  if (!roles.length || !market || !offer) throw new Error("Fill in the market and offer, and choose at least one decision-maker.");
  const sourceKey = input.contactSource ?? "website";
  if (!Object.hasOwn(sampleSources, sourceKey)) throw new Error("Choose a sample data source.");
  const contactSource = sampleSources[sourceKey];

  const responses = ["interested", "optedOut", "noReply"];
  return preset.leads.map((lead, index) => {
    const preferredRole = roles.includes(lead.buyerRole) ? lead.buyerRole : null;
    const useLegacyPreset = !input.roles && roles[0] === preset.role && lead.buyerRole;
    const buyerRole = useLegacyPreset || preferredRole || roles[index % roles.length];
    const introduction = preset.seller ? `Introduce yourself and ${preset.seller}. ` : "";
    return {
      ...lead, role: buyerRole, market, contactSource,
      stage: "draft",
      sampleResponse: responses[index],
      qualificationNote: preset.qualificationNote,
      subject: preset.seller ? "A question about retail sales and distribution" : "A question about your follow-up workflow",
      draft: lead.channel === "Call"
        ? `Ask the office for the ${buyerRole}. ${introduction}Mention this company signal: ${lead.signal}\n\n${lead.question}\n\nIf they’re interested, offer the following meeting: ${offer}\n\nConfirm who would own the next step and record any request to stop.`
        : `Hi ${lead.company} team,\n\nCould you point me to your ${buyerRole}? ${lead.signal}\n\n${lead.question}\n\nIf you’d like to compare notes, here’s the offer: ${offer}\n\nWould an initial meeting be useful? If you’d prefer no follow-up, just reply stop.`,
    };
  });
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
  const fields = ["Company", "Buyer role", "Market", "Channel", "Sample contact", "Fit", "Fit signal", "Sample source", "Simulated data provider", "Outreach draft", "Sample stage", "Qualified meeting attended"];
  const rows = leads.map((lead) => [lead.company, lead.role, lead.market, lead.channel, lead.contact, lead.fit, lead.signal, lead.source, lead.contactSource, lead.draft, stages[lead.stage].label, lead.stage === "qualified" ? "Yes" : "No"]);
  return [fields, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
