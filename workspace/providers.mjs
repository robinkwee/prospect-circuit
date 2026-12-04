import { readFile } from "node:fs/promises";
import { runPilot } from "../scripts/provider-pilot.mjs";
import { campaign } from "./campaign.mjs";

export async function loadKeys() {
  const entries = await Promise.all(["Apollo", "Hunter"].map(async (provider) => {
    const name = provider.toUpperCase() + "_API_KEY";
    const path = process.env[name + "_FILE"];
    return [provider, (path ? await readFile(path, "utf8") : process.env[name])?.trim()];
  }));
  return Object.fromEntries(entries);
}

async function apollo(path, params, key) {
  if (!key) throw new Error("Apollo API key is required.");
  const url = new URL("https://api.apollo.io/api/v1/" + path);
  for (const [name, value] of Object.entries(params)) {
    if (Array.isArray(value)) value.forEach((entry) => url.searchParams.append(name + "[]", entry));
    else url.searchParams.set(name, String(value));
  }
  const response = await fetch(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(20_000),
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const error = response.status === 403 ? await response.json().catch(() => null) : null;
    if (error?.error_code === "API_INACCESSIBLE") {
      throw new Error("Apollo does not include this search in your plan. Import an account CSV instead.");
    }
    throw new Error("Apollo returned HTTP " + response.status + ".");
  }
  return response.json();
}

export const checkProviders = (keys) => runPilot("check", null, keys);

export async function findCompanies(vertical, page, keys) {
  const result = await apollo("mixed_companies/search", {
    organization_locations: ["Metro Manila, Philippines"],
    q_organization_keyword_tags: campaign.verticals[vertical].keywords,
    page, per_page: 100,
  }, keys.Apollo);
  const records = result.organizations ?? result.accounts;
  if (!Array.isArray(records)) throw new Error("Apollo returned an unexpected company response.");
  return {
    candidates: records.filter((record) => record.name && record.primary_domain).map((record) => ({
      company: record.name, domain: record.primary_domain, vertical, market: "Metro Manila",
      sourceUrl: record.website_url || "https://" + record.primary_domain,
      source: "Apollo candidate", status: "research",
    })),
    exhausted: result.pagination?.total_pages != null ? page >= result.pagination.total_pages : records.length < 100,
  };
}

export const verifyBuyer = (lead, keys) => runPilot("lookup", {
  first_name: lead.firstName, last_name: lead.lastName, domain: lead.domain,
}, keys);

export async function findBuyer(lead, keys) {
  if (!keys.Apollo || !keys.Hunter) throw new Error("Both provider keys are required to find a verified buyer.");
  const result = await apollo("mixed_people/api_search", {
    q_organization_domains_list: [lead.domain],
    person_titles: [lead.role],
    include_similar_titles: false,
    per_page: 5,
  }, keys.Apollo);
  if (!Array.isArray(result.people)) throw new Error("Apollo returned an unexpected people response.");
  const candidate = result.people.find((person) => person.id && person.has_email);
  if (!candidate) return { email: null, status: "No buyer found for this title. Try another title or review a public inbox." };
  return runPilot("lookup-id", { id: candidate.id, domain: lead.domain }, keys);
}
