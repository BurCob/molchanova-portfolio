import http from "node:http";
import { pathToFileURL } from "node:url";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const { default: handler } = await import(
  pathToFileURL(path.join(root, "api/contact.js")).href
);

const TOKEN = "test-crm-token-do-not-leak";
const failures = [];

function assert(condition, message) {
  if (!condition) failures.push(message);
}

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: "",
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    end(chunk = "") {
      this.body = String(chunk);
    },
  };
}

async function invoke({
  method = "POST",
  headers = {},
  body,
  ip = "203.0.113.10",
} = {}) {
  const req = {
    method,
    headers: {
      "content-type": "application/json",
      origin: "https://molchanova.burcob.online",
      ...headers,
    },
    body,
    socket: { remoteAddress: ip },
  };
  const res = createResponse();
  await handler(req, res);
  let json;
  try {
    json = res.body ? JSON.parse(res.body) : null;
  } catch {
    json = null;
  }
  return { res, json, raw: res.body };
}

function startMockCrm({ status = 201, delayMs = 0, expectedAuth = `Bearer ${TOKEN}` } = {}) {
  const received = [];
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    received.push({
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: raw ? JSON.parse(raw) : null,
    });

    if (req.headers.authorization !== expectedAuth) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "unauthorized" }));
      return;
    }

    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }

    res.writeHead(status, { "Content-Type": "application/json" });
    if (status === 201) {
      res.end(JSON.stringify({ data: { id: "LEAD_TEST" }, error: null }));
      return;
    }
    res.end(JSON.stringify({ data: null, error: "rejected" }));
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}/api/crm/inbound/test-source`,
        received,
        close: () =>
          new Promise((closeResolve, closeReject) => {
            server.close((error) => (error ? closeReject(error) : closeResolve()));
          }),
      });
    });
  });
}

function responseLeaksSecrets(raw, webhookUrl) {
  return raw.includes(TOKEN) || raw.includes(webhookUrl) || /kanban\.burcob\.online/i.test(raw);
}

const validBody = {
  contact: "hello@example.com",
  description: "Need a landing page for a studio.",
  projectType: ["landing", "website"],
  locale: "en",
  pageUrl: "https://molchanova.burcob.online/en?utm_source=newsletter&utm_medium=email",
  attachments: ["brief.pdf"],
};

const mock = await startMockCrm();
process.env.CRM_WEBHOOK_URL = mock.url;
process.env.CRM_WEBHOOK_TOKEN = TOKEN;
process.env.CONTACT_ALLOWED_ORIGINS = "https://preview.example.test";

try {
  const success = await invoke({ body: validBody, ip: "203.0.113.11" });
  assert(success.res.statusCode === 200, `expected 200, got ${success.res.statusCode}`);
  assert(success.json?.ok === true, "success response should be { ok: true }");
  assert(!responseLeaksSecrets(success.raw, mock.url), "success response leaked secrets");
  assert(mock.received.length === 1, "CRM should receive one forwarded lead");
  const forwarded = mock.received[0];
  assert(forwarded.method === "POST", "CRM request must be POST");
  assert(
    forwarded.headers.authorization === `Bearer ${TOKEN}`,
    "CRM request must send the bearer token",
  );
  assert(forwarded.headers["content-type"]?.includes("application/json"), "CRM content type");
  assert(forwarded.body.email === "hello@example.com", "email should be mapped");
  assert(
    forwarded.body.message === "Need a landing page for a studio.",
    "message should be mapped",
  );
  assert(
    forwarded.body.pageUrl?.includes("molchanova.burcob.online/en"),
    "pageUrl should be mapped",
  );
  assert(forwarded.body.utm?.source === "newsletter", "utm_source should be mapped");
  assert(forwarded.body.fields?.projectType?.includes("landing"), "project types in fields");
  assert(forwarded.body.fields?.locale === "en", "locale in fields");
  assert(forwarded.body.fields?.attachmentNames?.[0] === "brief.pdf", "attachment names in fields");

  const telegram = await invoke({
    ip: "203.0.113.12",
    body: {
      contact: "@studio_client",
      description: "Telegram enquiry",
      locale: "uk",
      pageUrl: "https://molchanova.burcob.online/",
    },
  });
  assert(telegram.res.statusCode === 200, "telegram contact should succeed");
  const telegramLead = mock.received[1]?.body;
  assert(!telegramLead?.email, "telegram contact should not be treated as email");
  assert(telegramLead?.fields?.telegram === "@studio_client", "telegram should be stored in fields");

  const missingContact = await invoke({
    ip: "203.0.113.13",
    body: { description: "No contact" },
  });
  assert(missingContact.res.statusCode === 400, "missing contact should be 400");

  const badOrigin = await invoke({
    ip: "203.0.113.14",
    headers: { origin: "https://evil.example" },
    body: validBody,
  });
  assert(badOrigin.res.statusCode === 403, "disallowed origin should be 403");

  const previewOrigin = await invoke({
    ip: "203.0.113.15",
    headers: { origin: "https://molchanova-portfolio-git-crm.vercel.app" },
    body: validBody,
  });
  assert(previewOrigin.res.statusCode === 200, "vercel preview origin should be allowed");

  const extraOrigin = await invoke({
    ip: "203.0.113.16",
    headers: { origin: "https://preview.example.test" },
    body: validBody,
  });
  assert(extraOrigin.res.statusCode === 200, "CONTACT_ALLOWED_ORIGINS should be allowed");

  const honeypot = await invoke({
    ip: "203.0.113.17",
    body: { ...validBody, website: "https://spam.test" },
  });
  const receivedAfterHoneypot = mock.received.length;
  assert(honeypot.res.statusCode === 200, "honeypot should look successful");
  assert(receivedAfterHoneypot === 4, "honeypot must not forward to CRM");

  const oversized = await invoke({
    ip: "203.0.113.18",
    headers: { "content-length": String(40 * 1024) },
    body: { ...validBody, description: "x".repeat(40 * 1024) },
  });
  assert(oversized.res.statusCode === 413, "oversized body should be 413");

  const method = await invoke({ method: "GET", body: undefined, ip: "203.0.113.19" });
  assert(method.res.statusCode === 405, "GET should be 405");

  const controlChars = await invoke({
    ip: "203.0.113.20",
    body: {
      contact: "hello@example.com\u0007",
      description: "Clean\u0000 me",
      locale: "en",
      pageUrl: "https://molchanova.burcob.online/en",
    },
  });
  assert(controlChars.res.statusCode === 200, "control chars should be stripped, not rejected");
  const cleaned = mock.received.at(-1)?.body;
  assert(cleaned?.email === "hello@example.com", "email control chars stripped");
  assert(cleaned?.message === "Clean me", "message control chars stripped");

  let limited = false;
  for (let i = 0; i < 10; i += 1) {
    const attempt = await invoke({
      ip: "198.51.100.77",
      body: { contact: `user${i}@example.com`, locale: "en" },
    });
    if (attempt.res.statusCode === 429) limited = true;
  }
  assert(limited, "rate limit should trigger after repeated submissions");
} finally {
  await mock.close();
}

const rejecting = await startMockCrm({ status: 500 });
process.env.CRM_WEBHOOK_URL = rejecting.url;
try {
  const rejected = await invoke({ body: validBody, ip: "203.0.113.30" });
  assert(rejected.res.statusCode === 502, "CRM rejection should become 502");
  assert(!responseLeaksSecrets(rejected.raw, rejecting.url), "reject response leaked secrets");
} finally {
  await rejecting.close();
}

delete process.env.CRM_WEBHOOK_URL;
delete process.env.CRM_WEBHOOK_TOKEN;
const missingEnv = await invoke({ body: validBody, ip: "203.0.113.31" });
assert(missingEnv.res.statusCode === 503, "missing CRM env should be 503");
assert(!missingEnv.raw.includes("CRM_WEBHOOK"), "missing env response must stay generic");

if (failures.length > 0) {
  console.error("Contact API verification failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log("Contact API verification passed");
