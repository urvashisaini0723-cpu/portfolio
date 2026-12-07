// Shared HTTP handler for POST /api/blog-agent.
// Vercel serverless (api/blog-agent.js), plain Node server and Vite dev
// middleware all call handleBlogAgentRequest.

import {
  ACTION_INSTRUCTIONS,
  BLOG_AGENT_SYSTEM_PROMPT,
  callLLMJson,
  isAgentConfigured,
} from "./blogAgent.js";
import { searchPixabayImages } from "./pixabay.js";

// Image search action — NOT an LLM action; does NOT require LLM key.
// Pixabay key is read server-side and never returned.
export const FIND_IMAGE_ACTION = "find-image";

const VALID_ACTIONS = new Set([...Object.keys(ACTION_INSTRUCTIONS), FIND_IMAGE_ACTION]);
const MAX_BODY_BYTES = 256 * 1024;

// Simple per-IP rate limit (in-memory; per serverless instance).
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 20;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) || { count: 0, reset: now + WINDOW_MS };
  if (now > entry.reset) { entry.count = 0; entry.reset = now + WINDOW_MS; }
  entry.count += 1;
  hits.set(ip, entry);
  return entry.count > MAX_PER_WINDOW;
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
      // Vercel may already have parsed the body.
      if (typeof req.body === "string") {
        try { resolve(JSON.parse(req.body || "{}")); return; } catch { reject(new Error("Invalid JSON body.")); return; }
      }
      resolve(req.body); return;
    }
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { reject(new Error("Request body too large.")); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch { reject(new Error("Invalid JSON body.")); }
    });
    req.on("error", reject);
  });
}

function buildUserPrompt(action, body, env = process.env) {
  const instruction = ACTION_INSTRUCTIONS[action];
  const context = {
    action,
    language: body.language || "English",
    focusKeyword: body.focusKeyword || "",
    experienceNotes: body.experienceNotes || [],
    targetReader: body.targetReader || "",
    category: body.category || "",
    allowedCategories: body.allowedCategories || [],
    authorName: body.authorName || "",
    // Writer's own blog + already-published blogs (for internal links).
    post: body.post || null,
    field: body.field || null,
    currentValue: body.currentValue ?? null,
    outline: body.outline || null,
    approvedOutline: body.approvedOutline || null,
    // Which blog this change targets (admin editing id/slug, or BLOG_ID env).
    targetBlogId: body.targetBlogId || env.BLOG_ID || "",
    // ONLY real published blogs; internal links must come from here.
    publishedBlogs: Array.isArray(body.publishedBlogs) ? body.publishedBlogs : [],
    existingTags: Array.isArray(body.existingTags) ? body.existingTags : [],
    coverImageUrl: body.coverImageUrl || "",
    extraInstructions: body.extraInstructions || "",
  };

  return `${instruction}\n\nCONTEXT (JSON):\n${JSON.stringify(context, null, 2)}\n\nReturn ONLY a single JSON object. Remember: never invent facts; list every number/fact in factsToCheck; always Draft; never publish; one language; internal links only from publishedBlogs.`;
}

export async function handleBlogAgentRequest(req, res, opts = {}) {
  if (req.method !== "POST") {
    sendJson(res, 405, { ok: false, error: "Method not allowed." });
    return;
  }

  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  if (rateLimited(ip)) {
    sendJson(res, 429, { ok: false, error: "Too many Blog Agent requests. Try again in a minute." });
    return;
  }

  let body;
  try { body = await readBody(req); }
  catch (e) { sendJson(res, 400, { ok: false, error: e.message }); return; }

  const action = body.action;
  if (!VALID_ACTIONS.has(action)) {
    sendJson(res, 400, { ok: false, error: `Unknown action. Use one of: ${[...VALID_ACTIONS].join(", ")}` });
    return;
  }

  // "find-image": Pixabay free-image search. No LLM key required.
  // Pixabay key stays server-side; only safe image metadata is returned.
  if (action === FIND_IMAGE_ACTION) {
    try {
      const query = body.query || body.focusKeyword || body.topic || body.title || "";
      const images = await searchPixabayImages(query, opts.env || process.env, opts.fetchImpl || fetch, {
        perPage: body.perPage,
        orientation: body.orientation,
        lang: body.lang,
        category: body.category,
        minWidth: body.minWidth,
      });
      sendJson(res, 200, { ok: true, data: { images, count: images.length } });
    } catch (e) {
      const status = e.code === "PIXABAY_NOT_CONFIGURED" ? 503 : 502;
      sendJson(res, status, { ok: false, code: e.code || "PIXABAY_ERROR", error: e.message });
    }
    return;
  }

  // "check-my-blog" can run deterministic local checks without an LLM, but
  // here we require the agent; the admin UI also runs local checks itself.
  if (!isAgentConfigured(opts.env)) {
    sendJson(res, 503, {
      ok: false,
      code: "LLM_NOT_CONFIGURED",
      error:
        "Blog Agent AI key not configured. Set LLM_API_KEY (or BLOG_AGENT_API_KEY / OPENAI_API_KEY) on the server — never with a VITE_ prefix. You can still edit every field manually and use 'Check My Blog' locally.",
    });
    return;
  }

  try {
    const data = await callLLMJson({
      system: BLOG_AGENT_SYSTEM_PROMPT,
      user: buildUserPrompt(action, body, opts.env || process.env),
      env: opts.env,
      fetchImpl: opts.fetchImpl || fetch,
    });

    // Safety: never let the agent publish or tick "Facts Checked".
    if (data && typeof data === "object") {
      if ("status" in data) data.status = "Draft";
      if ("factsChecked" in data) data.factsChecked = false;
      if ("hideFromGoogle" in data) { /* writer controls; leave as-is */ }
    }

    sendJson(res, 200, { ok: true, data });
  } catch (e) {
    const status = e.code === "LLM_NOT_CONFIGURED" ? 503 : e.code === "LLM_BAD_JSON" ? 502 : 502;
    sendJson(res, status, { ok: false, code: e.code || "AGENT_ERROR", error: e.message });
  }
}
