export const campaign = {
  goal: 1000,
  roles: ["Owner", "Founder", "President", "General Manager", "Managing Director", "Operations Manager", "Service Manager", "Commercial Services Manager"],
  verticals: {
    hvac: { label: "HVAC", keywords: ["HVAC", "air conditioning", "aircon maintenance"], topic: "hvac-aircon-booking", subject: "Who follows up on AC service quotes?" },
    pest: { label: "Pest control", keywords: ["pest control", "termite control", "exterminator"], topic: "pest-control-follow-up", subject: "Who follows up after a pest inspection?" },
  },
};

export function makeDraft(lead, sender) {
  const vertical = campaign.verticals[lead.vertical];
  const booking = new URL("https://peopledrivenai.org/book");
  booking.search = new URLSearchParams({
    topic: vertical.topic, utm_source: "prospectcircuit", utm_medium: "email",
    utm_campaign: "pda-leak-audit", utm_content: lead.vertical,
  });
  const greeting = lead.firstName ? "Hi " + lead.firstName + "," : "Hi " + lead.company + " team,";
  return {
    subject: vertical.subject,
    body: [
      greeting, lead.observation,
      lead.question,
      "I’m " + sender + " from PeopleDrivenAI. In a free 15-minute Leak Audit, we can estimate what missed follow-ups may cost in pesos and pick one fix, who owns it, and how to measure it.",
      "Would 15 minutes be useful? Reply with a good day, or choose a time here: " + booking,
      sender + "\nPeopleDrivenAI\nIf you’d prefer no further email, reply “stop”.",
    ].filter(Boolean).join("\n\n"),
  };
}
