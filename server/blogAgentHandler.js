// Shared HTTP handler for POST /api/blog-agent.
// Vercel serverless (api/blog-agent.js), the Node server and the Vite admin
// dev middleware all call handleBlogAgentRequest.

import {
  ACTION_INSTRUCTIONS,
  BLOG_AGENT_SYSTEM_PROMPT,
  callLLMJson,
  isAgentConfigured,
} from "./blogAgent.js";

const VALID_ACTIONS = new Set(Object.keys(ACTION_INSTRUCTIONS));
const MAX_BODY_BYTES = 512 * 1024;

// Simple per-IP rate limit (in-memory; per serverless instance).
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 20;
const hits = new Map();

const DEFAULT_LIMITS = {
  title: { min: 3, max: 100 },
  slug: { min: 3, max: 80 },
  author: { max: 60 },
  metaTitle: { max: 60 },
  metaDescription: { max: 160, recommendMin: 120 },
  tags: { max: 8, itemMax: 30 },
  faqs: { max: 8, questionMax: 200, answerMax: 1000 },
  content: { minChars: 100, maxChars: 50000, maxWords: 5000 },
};

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) || { count: 0, reset: now + WINDOW_MS };
  if (now > entry.reset) {
    entry.count = 0;
    entry.reset = now + WINDOW_MS;
  }
  entry.count += 1;
  hits.set(ip, entry);
  return entry.count > MAX_PER_WINDOW;
}

/* ---------------- CORS (Vercel admin → Render API) ---------------- */

function allowedOrigins() {
  return (process.env.ALLOWED_ORIGINS || "http://localhost:5173,http://localhost:4173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function originMatches(origin, pattern) {
  if (pattern === "*") return true;
  if (!pattern.includes("*")) return origin === pattern;
  const escaped = pattern
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll("*", ".*");
  return new RegExp(`^${escaped}$`).test(origin);
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  const headers = { Vary: "Origin" };
  if (origin && allowedOrigins().some((pattern) => originMatches(origin, pattern))) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type, Accept";
    headers["Access-Control-Max-Age"] = "86400";
  }
  for (const [name, value] of Object.entries(headers)) res.setHeader?.(name, value);
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body !== undefined && req.body !== null) {
      if (typeof req.body === "string") {
        try { resolve(JSON.parse(req.body || "{}")); return; } catch { reject(new Error("Invalid JSON body.")); return; }
      }
      resolve(req.body);
      return;
    }
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("Request body too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(new Error("Invalid JSON body.")); }
    });
    req.on("error", reject);
  });
}

function buildUserPrompt(action, body) {
  const instruction = ACTION_INSTRUCTIONS[action];
  const context = {
    action,
    title: String(body.title || "").slice(0, 300),
    category: String(body.category || "").slice(0, 100),
    authorName: String(body.authorName || "").slice(0, 100),
    tags: Array.isArray(body.tags) ? body.tags.slice(0, 12) : [],
    existingTags: Array.isArray(body.existingTags) ? body.existingTags.slice(0, 60) : [],
    content: String(body.content || "").slice(0, 60000),
    field: body.field || null,
    currentValue: body.currentValue ?? null,
    limits: body.limits && typeof body.limits === "object" ? body.limits : DEFAULT_LIMITS,
    extraInstructions: String(body.extraInstructions || "").slice(0, 1000),
  };

  return `${instruction}

CONTEXT (JSON):
${JSON.stringify(context, null, 2)}

Return ONLY a single JSON object. Never invent facts. The writer will review every field before publishing.`;
}

export async function handleBlogAgentRequest(req, res, opts = {}) {
  applyCors(req, res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed." });
    return;
  }

  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  if (rateLimited(ip)) {
    sendJson(res, 429, { ok: false, error: "Too many AI requests. Ek minute baad try karein." });
    return;
  }

  let body;
  try { body = await readBody(req); }
  catch (error) { sendJson(res, 400, { ok: false, error: error.message }); return; }

  const action = body.action;
  if (!VALID_ACTIONS.has(action)) {
    sendJson(res, 400, { ok: false, error: `Unknown action. Use one of: ${[...VALID_ACTIONS].join(", ")}` });
    return;
  }

  if (!isAgentConfigured(opts.env)) {
    sendJson(res, 503, {
      ok: false,
      code: "LLM_NOT_CONFIGURED",
      error: "AI key configured nahi hai. Server par LLM_API_KEY (Groq gsk_…) set karein — never VITE_. Aap manually bhi sab fields bhar sakte hain.",
    });
    return;
  }

  try {
    const data = await callLLMJson({
      system: BLOG_AGENT_SYSTEM_PROMPT,
      user: buildUserPrompt(action, body),
      env: opts.env,
      fetchImpl: opts.fetchImpl || fetch,
    });

    // Safety: the AI can never publish or change status.
    if (data && typeof data === "object") {
      delete data.status;
      delete data.publishedAt;
      delete data.factsChecked;
    }

    sendJson(res, 200, { ok: true, data });
  } catch (error) {
    sendJson(res, 502, { ok: false, code: error.code || "AGENT_ERROR", error: error.message });
  }
}
