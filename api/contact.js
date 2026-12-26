const MAX_BODY_BYTES = 32 * 1024;
const CRM_TIMEOUT_MS = 7000;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 8;
const MAX_FIELD_LENGTH = 4000;
const MAX_SHORT_LENGTH = 200;
const ALLOWED_PROJECT_TYPES = new Set([
  "landing",
  "website",
  "service",
  "mobile",
  "redesign",
  "other",
]);
const ALLOWED_LOCALES = new Set(["uk", "en"]);
const UTM_KEYS = ["source", "medium", "campaign", "term", "content"];

const rateLimitStore = new Map();

function header(req, name) {
  const value = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  if (Array.isArray(value)) return value[0] ?? "";
  return typeof value === "string" ? value : "";
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function stripControlChars(value) {
  let result = "";
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127)) {
      result += char;
    }
  }
  return result;
}

function sanitizeString(value, maxLength = MAX_FIELD_LENGTH) {
  if (typeof value !== "string") return "";
  return stripControlChars(value).replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function sanitizeMultiline(value, maxLength = MAX_FIELD_LENGTH) {
  if (typeof value !== "string") return "";
  return stripControlChars(value)
    .replace(/\r\n/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function clientIp(req) {
  const forwarded = header(req, "x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress || "unknown";
}

function pruneRateLimit(now) {
  for (const [key, entry] of rateLimitStore) {
    if (now - entry.start >= RATE_LIMIT_WINDOW_MS) rateLimitStore.delete(key);
  }
}

function isRateLimited(ip) {
  const now = Date.now();
  pruneRateLimit(now);
  const current = rateLimitStore.get(ip);
  if (!current || now - current.start >= RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(ip, { start: now, count: 1 });
    return false;
  }
  current.count += 1;
  return current.count > RATE_LIMIT_MAX;
}

function parseOrigin(value) {
  if (!value) return "";
  try {
    return new URL(value).origin;
  } catch {
    return "";
  }
}

function extraAllowedOrigins() {
  return (process.env.CONTACT_ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => parseOrigin(item) || item);
}

function isAllowedOrigin(origin) {
  if (!origin) return false;

  let url;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }

  const host = url.hostname.toLowerCase();
  const extra = extraAllowedOrigins();
  if (extra.includes(url.origin) || extra.includes(origin)) return true;

  if (host === "molchanova.burcob.online" && url.protocol === "https:") {
    return true;
  }

  if (
    /^molchanova-portfolio[a-z0-9-]*\.vercel\.app$/.test(host) &&
    url.protocol === "https:"
  ) {
    return true;
  }

  const isLocalHost = host === "localhost" || host === "127.0.0.1";
  if (
    isLocalHost &&
    (url.protocol === "http:" || url.protocol === "https:") &&
    process.env.VERCEL_ENV !== "production"
  ) {
    return true;
  }

  return false;
}

function requestOrigin(req) {
  const origin = parseOrigin(header(req, "origin"));
  if (origin) return origin;
  return parseOrigin(header(req, "referer"));
}

function looksLikeEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function telegramHandle(value) {
  const trimmed = value.trim();
  const fromUrl = trimmed.match(
    /^(?:https?:\/\/)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]{5,32})\/?$/i,
  );
  if (fromUrl) return `@${fromUrl[1]}`;
  if (/^@[A-Za-z0-9_]{5,32}$/.test(trimmed)) return trimmed;
  if (/^[A-Za-z0-9_]{5,32}$/.test(trimmed)) return `@${trimmed}`;
  return "";
}

function collectUtm(payload, pageUrl) {
  const utm = {};

  if (payload.utm && typeof payload.utm === "object" && !Array.isArray(payload.utm)) {
    for (const key of UTM_KEYS) {
      const value = sanitizeString(payload.utm[key], MAX_SHORT_LENGTH);
      if (value) utm[key] = value;
    }
  }

  for (const key of UTM_KEYS) {
    const fromField = sanitizeString(payload[`utm_${key}`], MAX_SHORT_LENGTH);
    if (fromField) utm[key] = fromField;
  }

  if (pageUrl) {
    try {
      const url = new URL(pageUrl);
      for (const key of UTM_KEYS) {
        if (utm[key]) continue;
        const value = sanitizeString(url.searchParams.get(`utm_${key}`) || "", MAX_SHORT_LENGTH);
        if (value) utm[key] = value;
      }
    } catch {
      // Ignore invalid page URLs; Referer fallback is handled separately.
    }
  }

  return Object.keys(utm).length > 0 ? utm : undefined;
}

function sanitizeProjectTypes(value) {
  const list = Array.isArray(value) ? value : typeof value === "string" ? [value] : [];
  return [
    ...new Set(
      list
        .map((item) => sanitizeString(item, 40))
        .filter((item) => ALLOWED_PROJECT_TYPES.has(item)),
    ),
  ];
}

function sanitizeAttachments(value) {
  const list = Array.isArray(value) ? value : [];
  return list
    .map((item) => {
      if (typeof item === "string") return sanitizeString(item, 120);
      if (item && typeof item === "object") {
        return sanitizeString(item.name, 120);
      }
      return "";
    })
    .filter(Boolean)
    .slice(0, 10);
}

function hasNonEmptyCrmField(payload) {
  return Boolean(
    payload.name ||
      payload.email ||
      payload.phone ||
      payload.message ||
      payload.pageUrl ||
      (payload.utm && Object.keys(payload.utm).length > 0) ||
      (payload.fields && Object.keys(payload.fields).length > 0),
  );
}

async function readBody(req) {
  const contentLength = Number(header(req, "content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    const error = new Error("payload_too_large");
    error.code = "PAYLOAD_TOO_LARGE";
    throw error;
  }

  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    const serialized = JSON.stringify(req.body);
    if (Buffer.byteLength(serialized, "utf8") > MAX_BODY_BYTES) {
      const error = new Error("payload_too_large");
      error.code = "PAYLOAD_TOO_LARGE";
      throw error;
    }
    return req.body;
  }

  if (typeof req.body === "string" || Buffer.isBuffer(req.body)) {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : req.body;
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
      const error = new Error("payload_too_large");
      error.code = "PAYLOAD_TOO_LARGE";
      throw error;
    }
    return raw ? JSON.parse(raw) : {};
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("payload_too_large");
      error.code = "PAYLOAD_TOO_LARGE";
      throw error;
    }
    chunks.push(buffer);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function buildCrmPayload(payload, req) {
  const contact = sanitizeString(payload.contact, MAX_SHORT_LENGTH);
  const description = sanitizeMultiline(payload.description ?? payload.message);
  const locale = sanitizeString(payload.locale, 8);
  const pageUrl =
    sanitizeString(payload.pageUrl, 2000) || sanitizeString(header(req, "referer"), 2000);
  const projectType = sanitizeProjectTypes(payload.projectType);
  const attachments = sanitizeAttachments(payload.attachments);
  const email = looksLikeEmail(contact) ? contact : "";
  const telegram = email ? "" : telegramHandle(contact) || contact;

  const fields = {};
  if (contact) fields.contact = contact;
  if (telegram) fields.telegram = telegram;
  if (projectType.length > 0) fields.projectType = projectType;
  if (ALLOWED_LOCALES.has(locale)) fields.locale = locale;
  if (attachments.length > 0) {
    fields.attachmentCount = attachments.length;
    fields.attachmentNames = attachments;
  }

  const extraFields =
    payload.fields && typeof payload.fields === "object" && !Array.isArray(payload.fields)
      ? payload.fields
      : {};
  for (const [key, value] of Object.entries(extraFields)) {
    const safeKey = sanitizeString(key, 40);
    if (!safeKey || safeKey in fields) continue;
    if (typeof value === "string") {
      const safeValue = sanitizeString(value, MAX_SHORT_LENGTH);
      if (safeValue) fields[safeKey] = safeValue;
    }
  }

  const crmPayload = {};
  if (email) crmPayload.email = email;
  if (description) crmPayload.message = description;
  if (pageUrl) crmPayload.pageUrl = pageUrl;
  const utm = collectUtm(payload, pageUrl);
  if (utm) crmPayload.utm = utm;
  if (Object.keys(fields).length > 0) crmPayload.fields = fields;
  return { contact, crmPayload };
}

async function forwardToCrm(crmPayload) {
  const webhookUrl = process.env.CRM_WEBHOOK_URL;
  const webhookToken = process.env.CRM_WEBHOOK_TOKEN;
  if (!webhookUrl || !webhookToken) {
    const error = new Error("crm_unconfigured");
    error.code = "CRM_UNCONFIGURED";
    throw error;
  }

  const body = JSON.stringify(crmPayload);
  if (Buffer.byteLength(body, "utf8") > MAX_BODY_BYTES) {
    const error = new Error("payload_too_large");
    error.code = "PAYLOAD_TOO_LARGE";
    throw error;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CRM_TIMEOUT_MS);

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${webhookToken}`,
      },
      body,
      signal: controller.signal,
    });

    if (response.status !== 201) {
      const error = new Error("crm_rejected");
      error.code = "CRM_REJECTED";
      error.status = response.status;
      throw error;
    }

    return true;
  } catch (error) {
    if (error?.name === "AbortError") {
      const timeoutError = new Error("crm_timeout");
      timeoutError.code = "CRM_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Allow", "POST, OPTIONS");
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    sendJson(res, 405, { ok: false });
    return;
  }

  const origin = requestOrigin(req);
  if (!isAllowedOrigin(origin)) {
    sendJson(res, 403, { ok: false });
    return;
  }

  const contentType = header(req, "content-type").toLowerCase();
  if (!contentType.includes("application/json")) {
    sendJson(res, 415, { ok: false });
    return;
  }

  if (isRateLimited(clientIp(req))) {
    sendJson(res, 429, { ok: false });
    return;
  }

  let payload;
  try {
    payload = await readBody(req);
  } catch (error) {
    if (error?.code === "PAYLOAD_TOO_LARGE") {
      sendJson(res, 413, { ok: false });
      return;
    }
    sendJson(res, 400, { ok: false });
    return;
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    sendJson(res, 400, { ok: false });
    return;
  }

  const honeypot = sanitizeString(
    payload.website ?? payload.company ?? payload.hp,
    MAX_SHORT_LENGTH,
  );
  if (honeypot) {
    sendJson(res, 200, { ok: true });
    return;
  }

  const { contact, crmPayload } = buildCrmPayload(payload, req);
  if (!contact) {
    sendJson(res, 400, { ok: false });
    return;
  }

  if (!hasNonEmptyCrmField(crmPayload)) {
    sendJson(res, 400, { ok: false });
    return;
  }

  try {
    await forwardToCrm(crmPayload);
    sendJson(res, 200, { ok: true });
  } catch (error) {
    if (error?.code === "CRM_UNCONFIGURED") {
      console.error("Contact delivery is not configured");
      sendJson(res, 503, { ok: false });
      return;
    }
    if (error?.code === "PAYLOAD_TOO_LARGE") {
      sendJson(res, 413, { ok: false });
      return;
    }
    if (error?.code === "CRM_TIMEOUT") {
      console.error("Contact delivery timed out");
      sendJson(res, 504, { ok: false });
      return;
    }
    if (error?.code === "CRM_REJECTED") {
      console.error("Contact delivery was rejected", error.status);
      sendJson(res, 502, { ok: false });
      return;
    }
    console.error("Contact delivery failed");
    sendJson(res, 502, { ok: false });
  }
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "32kb",
    },
  },
};
