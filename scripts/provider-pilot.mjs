import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const providers = {
  Apollo: { key: "APOLLO_API_KEY", base: "https://api.apollo.io/api/v1/" },
  Hunter: { key: "HUNTER_API_KEY", base: "https://api.hunter.io/v2/" },
};

function api(provider, key, fetcher) {
  return async (path, { body, query } = {}) => {
    const url = new URL(path, providers[provider].base);
    if (query) url.search = new URLSearchParams(query);
    const response = await fetcher(url, {
      method: body ? "POST" : "GET",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    }).catch(() => { throw new Error(provider + " connection failed."); });
    if (provider === "Hunter" && response.status !== 200 && response.ok) {
      throw new Error("Hunter verification is incomplete. Retry the candidate later.");
    }
    if (!response.ok) throw new Error(provider + " returned HTTP " + response.status + ".");
    return response.json().catch(() => { throw new Error(provider + " returned invalid JSON."); });
  };
}

export async function runPilot(mode, candidate, keys, fetcher = fetch) {
  const apollo = api("Apollo", keys.Apollo, fetcher);
  const hunter = api("Hunter", keys.Hunter, fetcher);
  if (mode === "check") {
    return Object.fromEntries(await Promise.all(Object.keys(providers).map(async (provider) => {
      if (!keys[provider]) return [provider, "missing key"];
      try {
        if (provider === "Apollo") {
          const health = await apollo("auth/health");
          if (health.healthy !== true || health.is_logged_in !== true) throw new Error("Apollo key rejected.");
        } else {
          const account = await hunter("account");
          if (!account.data) throw new Error("Hunter account check failed.");
        }
        return [provider, "authenticated"];
      } catch (error) {
        return [provider, error.message];
      }
    })));
  }

  if (mode !== "lookup" && mode !== "lookup-id") throw new Error("Use check, lookup, or lookup-id.");
  if (!keys.Apollo || !keys.Hunter) throw new Error("Both provider keys are required for lookup.");
  const { first_name, last_name, domain, id } = candidate ?? {};
  const byId = mode === "lookup-id";
  const invalidIdentity = byId ? typeof id !== "string" || !/^[a-z0-9]{12,64}$/i.test(id) :
    [first_name, last_name].some((name) => typeof name !== "string" || !name.trim() || name.length > 100);
  if (invalidIdentity ||
      typeof domain !== "string" || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)) {
    throw new Error("Use a first name, last name and lowercase company domain.");
  }

  const sameDomain = (email) => typeof email === "string" && /^[^@\s]+@[^@\s]+$/.test(email) && email.toLowerCase().split("@")[1] === domain;
  const { person } = await apollo("people/match", {
    body: { ...(byId ? { id } : { first_name, last_name }), domain, reveal_personal_emails: false, reveal_phone_number: false },
  });
  const employer = person?.organization?.primary_domain?.toLowerCase().replace(/^www\./, "");
  if (byId && employer !== domain) return { email: null, status: "Current employer could not be confirmed." };
  const identity = byId ? {
    firstName: person?.first_name, lastName: person?.last_name, role: person?.title,
  } : {};
  if (sameDomain(person?.email)) {
    const { data } = await hunter("email-verifier", { query: { email: person.email } });
    if (data?.status === "valid" && !data.disposable && !data.webmail) {
      return { ...identity, email: person.email, emailSource: "Apollo", verifiedBy: "Hunter", checkedAt: new Date().toISOString() };
    }
  }

  const first = first_name ?? identity.firstName;
  const last = last_name ?? identity.lastName;
  if (!first || !last) return { email: null, status: "No usable buyer match found." };
  const { data } = await hunter("email-finder", { query: { first_name: first, last_name: last, domain } });
  if (sameDomain(data?.email) && data.verification?.status === "valid") {
    return { ...identity, email: data.email, emailSource: "Hunter", verifiedBy: "Hunter", checkedAt: new Date().toISOString() };
  }
  return { email: null, status: "No verified address at the company domain." };
}

async function main() {
  const [mode, input] = process.argv.slice(2);
  const keys = Object.fromEntries(await Promise.all(Object.entries(providers).map(async ([name, { key }]) => {
    const file = process.env[key + "_FILE"];
    return [name, (file ? await readFile(file, "utf8") : process.env[key])?.trim()];
  })));
  const candidate = mode !== "check" && input ? JSON.parse(await readFile(input, "utf8")) : undefined;
  const result = await runPilot(mode, candidate, keys);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (mode === "check" && Object.values(result).some((status) => status !== "authenticated")) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    process.stderr.write(error.message + "\n");
    process.exitCode = 1;
  });
}
