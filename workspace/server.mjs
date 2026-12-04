import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "csv-parse/sync";
import nodemailer from "nodemailer";
import { campaign, makeDraft } from "./campaign.mjs";
import { availableOutcomes, pipelineStages, recordOutcome, summarize } from "./operations.mjs";
import { draftOpening } from "./ai-drafts.mjs";
import { checkProviders, findBuyer, findCompanies, loadKeys, verifyBuyer } from "./providers.mjs";

const here = import.meta.dirname;
const domainPattern = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const emailPattern = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i;
const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";
const domainOf = (value) => clean(value, 253).toLowerCase().replace(/^www\./, "");
const sender = process.env.PC_SENDER_NAME || "Robin";
const senderEmail = process.env.PC_SENDER_EMAIL || "robin@peopledrivenai.org";
const files = new Map([
  ["/", ["index.html", "text/html"]],
  ["/app.mjs", ["app.mjs", "text/javascript"]],
  ["/styles.css", ["styles.css", "text/css"]],
]);

function sourceLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function problem(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function input(request) {
  if (request.headers["content-type"] !== "application/json") throw problem("Expected JSON.");
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 128_000) throw problem("Request too large.", 413);
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks));
    if (data && typeof data === "object" && !Array.isArray(data)) return data;
  } catch {
    // Invalid JSON gets the same response as an invalid body.
  }
  throw problem("Invalid JSON request.");
}

export function createWorkspace({
  directory = process.env.PC_DATA_DIR || join(here, "..", ".workspace"),
  keys = {},
  mailer,
  lookup = verifyBuyer,
  discover = findCompanies,
  providerCheck = checkProviders,
  aiKey = process.env.AI_GATEWAY_API_KEY,
  aiDraft = draftOpening,
} = {}) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(join(directory, "leads.sqlite"));
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS leads (
      domain TEXT PRIMARY KEY, company TEXT NOT NULL, vertical TEXT NOT NULL, status TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS discovery (vertical TEXT PRIMARY KEY, next_page INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS suppression (email TEXT PRIMARY KEY);
  `);
  const find = db.prepare("SELECT data FROM leads WHERE domain = ?");
  const get = (domain) => JSON.parse(find.get(domain)?.data ?? "null");
  const insert = db.prepare("INSERT OR IGNORE INTO leads VALUES (?, ?, ?, ?, ?, ?)");
  const update = db.prepare("UPDATE leads SET status = ?, data = ? WHERE domain = ?");
  function save(lead) {
    update.run(lead.status, JSON.stringify(lead), lead.domain);
    return lead;
  }
  function add(lead) {
    return domainPattern.test(lead.domain) && insert.run(
      lead.domain, lead.company, lead.vertical, lead.status, lead.score ?? 0, JSON.stringify(lead),
    ).changes > 0;
  }

  const seed = parse(readFileSync(join(here, "seed/accounts.csv")), { columns: true, skip_empty_lines: true });
  for (const row of seed) {
    const score = ["fit", "scale", "workflow", "reach"].reduce((total, field) => total + Number(row[field] || 0), 0);
    add({
      domain: row.org_key, company: row.organization, vertical: row.vertical === "pest-control" ? "pest" : row.vertical, market: row.market,
      source: "Company website", sourceUrl: sourceLink(row.evidence_url), sourceDate: row.evidence_date,
      observation: row.observation, question: row.discovery_question, score, status: "research",
    });
  }

  db.exec("UPDATE leads SET vertical = 'pest', data = json_set(data, '$.vertical', 'pest') WHERE vertical = 'pest-control'");
  const publicRoutesFile = join(directory, "public-routes.json");
  if (existsSync(publicRoutesFile)) {
    for (const route of JSON.parse(readFileSync(publicRoutesFile, "utf8"))) {
      const lead = get(domainOf(route.domain));
      const url = sourceLink(route.url);
      const email = clean(route.email, 254).toLowerCase();
      if (lead?.status === "research" && !lead.email && url && emailPattern.test(email) &&
          email.split("@")[1] === lead.domain) {
        save({ ...lead, email, emailSource: "Published business inbox", emailSourceUrl: url });
      }
    }
  }

  const getCursor = db.prepare("SELECT next_page FROM discovery WHERE vertical = ?");
  const setCursor = db.prepare("INSERT INTO discovery VALUES (?, ?) ON CONFLICT(vertical) DO UPDATE SET next_page = excluded.next_page");
  const blockedEmail = db.prepare("SELECT 1 FROM suppression WHERE email = ?");
  const suppressEmail = db.prepare("INSERT OR IGNORE INTO suppression VALUES (?)");
  const active = new Set();

  function requireSendable(lead) {
    if (lead.status !== "approved" || !lead.email || blockedEmail.get(lead.email)) {
      throw problem("Approve an eligible business contact and its draft first.", 409);
    }
    return lead;
  }

  async function act(action, domain, data) {
    const initial = get(domain);
    if (!initial) throw problem("Account not found.", 404);
    if (active.has(domain)) throw problem("An action is already in progress for this account.", 409);
    if (["sending", "sent", "uncertain", "suppressed"].includes(initial.status) && action !== "suppress") {
      throw problem("This account is locked for outreach.", 409);
    }
    if (initial.status === "sending") throw problem("Sending is in progress.", 409);
    active.add(domain);
    try {
      if (action === "suppress") {
        if (initial.email) suppressEmail.run(initial.email);
        return save({ ...initial, status: "suppressed" });
      }
      if (action === "approve") {
        const email = clean(data.email, 254).toLowerCase();
        const firstName = clean(data.firstName, 80);
        const lastName = clean(data.lastName, 80);
        const role = clean(data.role, 100);
        const sourceUrl = sourceLink(data.sourceUrl);
        const observation = clean(data.observation, 700);
        const question = clean(data.question, 400);
        const subject = clean(data.subject, 160).replace(/[\r\n]/g, "");
        const body = clean(data.body, 4000);
        if (!role || !emailPattern.test(email) || email.split("@")[1] !== domain || !sourceUrl ||
            !observation || !question || !subject || !body || data.reviewed !== true || blockedEmail.get(email)) {
          throw problem("Review the account evidence, work email, buyer role, and draft before approving.");
        }
        return save({ ...initial, email, firstName, lastName, role, sourceUrl, observation, question, subject, body,
          emailSource: initial.email === email ? initial.emailSource : "Operator reviewed",
          status: "approved", approvedAt: new Date().toISOString() });
      }
      if (action === "verify" || action === "find-buyer") {
        const lead = { ...initial, firstName: clean(data.firstName, 80), lastName: clean(data.lastName, 80), role: clean(data.role, 100) };
        if (!lead.role) throw problem("Enter the target buyer role.");
        if (action === "verify" && (!lead.firstName || !lead.lastName)) throw problem("Enter the buyer’s full name.");
        const result = await (action === "find-buyer" ? findBuyer : lookup)(lead, keys);
        if (!result.email) throw problem(result.status || "No verified email returned.", 422);
        const email = result.email.toLowerCase();
        if (blockedEmail.get(email)) throw problem("This contact is suppressed.", 409);
        return save({ ...lead, ...result, email, status: "research" });
      }
      const lead = requireSendable(initial);
      if (action === "compose") {
        if (data.approvedAt !== lead.approvedAt) throw problem("Reload the current approved draft.");
        const params = new URLSearchParams({ view: "cm", fs: "1", to: lead.email, su: lead.subject, body: lead.body });
        return { url: "https://mail.google.com/mail/u/?authuser=" + encodeURIComponent(senderEmail) + "&" + params };
      }
      if (action === "record-send") {
        if (data.confirmed !== true || data.approvedAt !== lead.approvedAt) throw problem("Confirm the current draft was sent from Gmail.");
        return save({ ...lead, status: "sent", sentAt: new Date().toISOString(), delivery: "Gmail operator confirmation" });
      }
      if (action === "send") {
        if (!mailer) throw problem("SMTP is unavailable. Open the approved draft in Gmail.", 503);
        if (data.confirmed !== true || data.approvedAt !== lead.approvedAt) throw problem("Confirm the current approved draft.");
        save({ ...lead, status: "sending" });
        try {
          const receipt = await mailer.sendMail({ from: { name: sender + " · PeopleDrivenAI", address: senderEmail },
            to: lead.email, subject: lead.subject, text: lead.body, disableFileAccess: true, disableUrlAccess: true });
          if (!receipt.accepted?.length) throw new Error("Email provider did not acknowledge acceptance.");
          return save({ ...lead, status: "sent", sentAt: new Date().toISOString(), delivery: receipt.messageId });
        } catch {
          save({ ...lead, status: "uncertain" });
          throw problem("Delivery may have failed. Check your mailbox or SMTP logs before retrying.", 502);
        }
      }
      throw problem("Unknown action.", 404);
    } finally {
      active.delete(domain);
    }
  }

  function importAccounts({ csv, vertical }) {
    if (!Object.hasOwn(campaign.verticals, vertical)) throw problem("Choose a campaign vertical.");
    if (typeof csv !== "string" || !csv.trim()) throw problem("Choose a CSV file.");
    let rows;
    try {
      rows = parse(csv, { bom: true, skip_empty_lines: true, trim: true, columns: (headers) =>
        headers.map((name) => name.toLowerCase().replace(/[^a-z0-9]/g, "")),
      });
    } catch {
      throw problem("The CSV could not be read. Check its headers and column counts.");
    }
    if (!rows.length) throw problem("The CSV has no account rows.");
    if (rows.length > 1000) throw problem("Upload at most 1,000 rows at a time.");
    const fields = Object.keys(rows[0]);
    if (!["companyname", "company", "organization"].some((name) => fields.includes(name)) ||
        !["website", "companywebsite", "domain", "orgkey"].some((name) => fields.includes(name))) {
      throw problem("The CSV needs Company Name and Website or Domain columns.");
    }

    const result = { added: 0, duplicate: 0, skipped: 0 };
    db.exec("BEGIN IMMEDIATE");
    try {
      for (const row of rows) {
        const company = clean(row.companyname || row.company || row.organization, 150);
        const website = clean(row.website || row.companywebsite || row.domain || row.orgkey, 500);
        const sourceUrl = website && sourceLink(/^https?:\/\//i.test(website) ? website.replace(/^http:/i, "https:") : "https://" + website);
        const domain = sourceUrl ? domainOf(new URL(sourceUrl).hostname) : "";
        if (!company || !domainPattern.test(domain)) {
          result.skipped += 1;
          continue;
        }
        const companyPhone = clean(row.companyphone || row.phone, 60);
        const market = clean(row.market || row.companycity, 80) || "Metro Manila";
        if (add({ company, domain, vertical, sourceUrl, market, companyPhone,
          source: "Account CSV", status: "research" })) result.added += 1;
        else result.duplicate += 1;
      }
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  const routes = {
    async "GET /api/workspace"() {
      const leads = db.prepare("SELECT data FROM leads ORDER BY score DESC, company").all().map((row) => JSON.parse(row.data));
      return {
        leads: leads.map((lead) => ({ ...lead, availableOutcomes: availableOutcomes(lead) })),
        campaign, pipelineStages, metrics: summarize(leads), sender, senderEmail, smtp: Boolean(mailer), aiDrafts: Boolean(aiKey),
      };
    },
    async "POST /api/import"(data) { return importAccounts(data); },
    async "POST /api/outcome"(data) {
      const lead = get(domainOf(data.domain));
      if (!lead) throw problem("Account not found.", 404);
      const updated = recordOutcome(lead, data);
      if (updated.error) throw problem(updated.error);
      return save(updated);
    },
    async "POST /api/connections"() { return providerCheck(keys); },
    async "POST /api/discover"(data) {
      const { vertical } = data;
      if (!Object.hasOwn(campaign.verticals, vertical)) throw problem("Choose a campaign vertical.");
      const page = getCursor.get(vertical)?.next_page ?? 1;
      if (!page) return { added: 0, exhausted: true };
      const task = "discovery:" + vertical;
      if (active.has(task)) throw problem("Discovery is already in progress.", 409);
      active.add(task);
      try {
        const result = await discover(vertical, page, keys);
        db.exec("BEGIN IMMEDIATE");
        try {
          let added = 0;
          for (const candidate of result.candidates) {
            if (add({ ...candidate, domain: domainOf(candidate.domain), sourceUrl: sourceLink(candidate.sourceUrl) })) added += 1;
          }
          setCursor.run(vertical, result.exhausted ? 0 : page + 1);
          db.exec("COMMIT");
          return { added, page, exhausted: result.exhausted };
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
      } finally {
        active.delete(task);
      }
    },
    async "POST /api/lead"(data) { return act(data.action, domainOf(data.domain), data); },
    async "POST /api/draft"(data) {
      const lead = get(domainOf(data.domain));
      if (!lead) throw problem("Account not found.", 404);
      const observation = clean(data.observation ?? lead.observation, 700);
      const question = clean(data.question ?? lead.question, 400);
      if (!observation || !question) throw problem("Add a sourced observation and a discovery question.");
      const useAI = data.useAI === true;
      if (useAI && !aiKey) throw problem("AI drafting needs an AI Gateway connection.", 503);
      if (useAI && !sourceLink(data.sourceUrl ?? lead.sourceUrl)) throw problem("Add the public evidence link first.");
      let opening = observation;
      if (useAI) {
        if (active.has("ai-draft")) throw problem("An AI draft is already in progress.", 409);
        active.add("ai-draft");
        try {
          opening = await aiDraft({ company: lead.company, observation, question }, aiKey);
        } catch {
          throw problem("AI drafting is unavailable. Generate the evidence-based draft instead.", 502);
        } finally {
          active.delete("ai-draft");
        }
      }
      return makeDraft({ ...lead, firstName: clean(data.firstName ?? lead.firstName, 80), observation: opening, question }, sender);
    },
  };

  db.exec("UPDATE leads SET status = 'uncertain', data = json_set(data, '$.status', 'uncertain') WHERE status = 'sending'");
  const server = createServer(async (request, response) => {
    const headers = {
      "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    };
    const json = (status, value) => {
      response.writeHead(status, { ...headers, "Content-Type": "application/json" });
      response.end(JSON.stringify(value));
    };
    try {
      const host = request.headers.host ?? "";
      if (!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host)) throw problem("Use the local workspace address.", 403);
      if (request.method === "POST" && request.headers.origin !== "http://" + host) throw problem("Origin rejected.", 403);
      const path = new URL(request.url, "http://localhost").pathname;
      if (request.method === "GET" && files.has(path)) {
        const [name, type] = files.get(path);
        response.writeHead(200, { ...headers, "Content-Type": type + "; charset=utf-8" });
        response.end(readFileSync(join(here, "ui", name)));
        return;
      }
      const handler = routes[request.method + " " + path];
      if (!handler) throw problem("Not found.", 404);
      const data = request.method === "POST" ? await input(request) : undefined;
      json(200, await handler(data));
    } catch (error) {
      json(error.status || 502, { error: error.status ? error.message : (/^(Apollo|Hunter|Both provider)/.test(error.message) ? error.message : "Provider or workspace action failed.") });
    }
  });
  server.on("close", () => db.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const keys = await loadKeys();
  const smtp = process.env.PC_SMTP_HOST && process.env.PC_SMTP_USER && process.env.PC_SMTP_PASSWORD;
  const port = Number(process.env.PC_SMTP_PORT || 587);
  const mailer = smtp ? nodemailer.createTransport({
    host: process.env.PC_SMTP_HOST, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: process.env.PC_SMTP_USER, pass: process.env.PC_SMTP_PASSWORD },
    connectionTimeout: 10_000, socketTimeout: 20_000,
  }) : undefined;
  const localPort = Number(process.env.PC_PORT || 4175);
  createWorkspace({ keys, mailer }).listen(localPort, "127.0.0.1", () => {
    console.log("PeopleDrivenAI workspace at http://127.0.0.1:" + localPort);
  });
}
