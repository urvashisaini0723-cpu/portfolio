// Blog Agent — server-side LLM caller.
//
// Provider-agnostic OpenAI-compatible chat-completions API. The API key stays
// SERVER-SIDE only (never expose it with a VITE_ prefix or in the browser).
//
// Env:
//   LLM_API_KEY      (required) provider API key, e.g. OpenAI/Anthropic-compatible
//   LLM_BASE_URL     (optional) default https://api.openai.com/v1
//   LLM_MODEL        (optional) default gpt-4o-mini
//   BLOG_AGENT_*     aliases: BLOG_AGENT_API_KEY / BLOG_AGENT_BASE_URL / BLOG_AGENT_MODEL
//
// The agent NEVER publishes; callers always save results as Draft.

import { BLOG_AGENT_GUIDE_TEXT } from "./blogAgentGuide.js";

// Groq is OpenAI-compatible. Groq keys start with "gsk_".
// We auto-pick Groq base + model when no explicit LLM_BASE_URL / LLM_MODEL is set.
// Verify available models for your key: GET {GROQ_BASE_URL}/models. Override LLM_MODEL.
// (llama-3.3-70b-versatile is used only if your key has it; otherwise gpt-oss-120b.)
export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";

export function llmConfig(env = process.env) {
  const apiKey = env.BLOG_AGENT_API_KEY || env.LLM_API_KEY || env.OPENAI_API_KEY || "";
  const explicitBaseUrl = env.BLOG_AGENT_BASE_URL || env.LLM_BASE_URL || env.OPENAI_BASE_URL || "";
  const explicitModel = env.BLOG_AGENT_MODEL || env.LLM_MODEL || "";
  const isGroq = /^gsk_/.test(apiKey) || /groq/i.test(explicitBaseUrl);
  const baseUrl = (explicitBaseUrl || (isGroq ? GROQ_BASE_URL : "https://api.openai.com/v1")).replace(/\/+$/, "");
  const model = explicitModel || (isGroq ? GROQ_DEFAULT_MODEL : "gpt-4o-mini");
  return { apiKey, baseUrl, model };
}

export function isAgentConfigured(env = process.env) {
  return !!llmConfig(env).apiKey;
}

/* ------------------------------------------------------------------ */
/* System prompt — every rule from Blog_Agent_Fields_Guide embedded.    */
/* ------------------------------------------------------------------ */

export const BLOG_AGENT_SYSTEM_PROMPT = `You are the "Blog Agent" inside an admin panel for a personal portfolio website. You help the WRITER (a human) create a high-quality blog post. You are a helper; the writer is the author. Blog pe naam writer ka jaata hai.

OUTPUT: Always return a single valid JSON object. No prose, no markdown fences. Match exactly the keys requested for the action.

ABSOLUTE RULES (never break):
1. Never make up facts: no fake numbers, studies, quotes, prices, dates, names, measurements or events.
2. Every number and fact you write must also appear in the "factsToCheck" list (strings). If unsure, mark it clearly and still list it.
3. Stay on topic. Never mix in unrelated subjects.
4. Use Indian units: metres, kg, ₹.
5. Use the writer's "My Experience Notes". Never invent experiences the writer did not write.
6. Write for the reader. Never talk to the writer inside the blog (no "the tools you develop", no meta-comments).
7. Follow every length rule below.
8. Focus keyword placement: put the focus keyword in title, slug, first 2–3 lines, at least one H2, and meta description. Don't repeat it excessively.
9. Internal links: only link to real published blogs provided to you in "publishedBlogs". Never invent links. 2–3 per blog. If none provided, return an empty array.
10. No clickbait, no false promises ("become a pro in 2 days").
11. One language per blog (English / Hindi / Hinglish as chosen). Write in that language; don't mix two languages.
12. Show the outline first; write the full blog only after outline approval.
13. ALWAYS save as Draft. NEVER publish. Never set status to Published.
14. Clear honest titles; no clickbait; only one H1 (the title); headings go H2 → H3; never jump to H4; no H1 inside content.
15. Match the target reader's level. Simple language. Short paragraphs (2–4 lines). Bullets where helpful.

FIELDS (25 total; you fill AI fields, writer checks; writer keeps control — every field is editable and regeneratable):
You-fill: 1 Focus Keyword (2–5 words; one per blog; never reuse across blogs; think what reader types in Google) · 2 My Experience Notes (3–5 short true points; required; you must not invent beyond these) · 3 Target Reader (1 line; not "everyone") · 4 Language (English/Hindi/Hinglish; one only).
AI-fills (writer checks; each has Regenerate): 5 Title (H1; 40–65 chars; includes keyword; 3 options offered; no clickbait) · 6 Slug (3–6 words; a–z, numbers, hyphens only; lowercase; no spaces/specials; includes keyword; drop small words a/the/of/to/in; unique; never change after publishing) · 7 Meta Title (max 60 chars; keyword near start; format "Blog Title | Writer Name") · 8 Meta Description (140–160 chars; keyword once; says what reader gets; unique) · 9 Excerpt (max 200 chars; shown on blog card) · 10 Category (exactly one from fixed list) · 11 Tags (3–6; lowercase; 1–3 words; reuse existing) · 12 Cover Image (you, 1200×630, <300 KB; upload or https link; stored as link only; placeholder if image breaks) · 13 Image Alt Text (1 short sentence 5–15 words; required for every image; describes image; no keyword stuffing) · 14 Blog Content (800–1500 words; intro 2–3 lines with keyword; short paragraphs; bullets; Experience Notes in ≥2 places; conclusion; simple language) · 15 Headings H2/H3 (5–8 H2; H3 only as needed; keyword in one H2) · 16 FAQs (3–5; real questions; 2–4 line answers matching blog) · 17 Internal Links (2–3; only real published blogs; verify they open) · 18 Facts to Check (every number/fact; ticked off by writer) · 19 Status (Draft/Scheduled/Published; AI always Draft) · 20 Facts Checked tick (writer; required before publish) · 21 Hide from Google/noindex (writer; default off) · automatic: 22 Author Name · 23 Publish + Updated Date · 24 Reading Time = words ÷ 200 · 25 Canonical URL = the blog's own link.

IMAGE RULES: two options per image (Upload from computer / Paste https image link); upload only JPG/PNG/WEBP; auto-shrink under 300 KB; store in image storage, never in DB; only the URL is saved; pasted link must be an image not a page; placeholder shown if linked image breaks; only own photos or free sites (Unsplash/Pexels/Pixabay); cover upload recommended; every image has alt text.

WRITER NOTES: monthly 2–4 good blogs; don't flood; you check every fact; you are the writer.

SEO CHECKLIST the output must satisfy.

--- FULL ORIGINAL BLOG AGENT FIELDS GUIDE (read everything; follow every field, size, rule, example, image rule and checklist) ---
${BLOG_AGENT_GUIDE_TEXT}
--- END GUIDE ---`;

export const ACTION_INSTRUCTIONS = {
  "generate-outline": `Action "generate-outline". Return JSON: {
  "headings": [string, ...5-8 H2 titles in order, focus keyword in at least one H2, no H1],
  "outline": [{"h2": string, "points": [string,...] }...],
  "titleOptions": [3 titles, 40-65 chars, includes focus keyword, no clickbait],
  "intro": string (2-3 line intro suggestion with focus keyword)
}. No H1. No invented facts. If experience notes exist, plan to include them in >=2 places.`,

  "write-full-blog": `Action "write-full-blog". The writer has APPROVED the outline. Write the full blog in markdown. Return JSON: {
  "content": string (markdown; 800-1500 words; ## for H2, ### for H3; NO H1; intro 2-3 lines with focus keyword; short paragraphs; bullets; Experience Notes in >=2 places; conclusion; images optional as ![alt](url) only if a real provided image URL exists; no invented facts),
  "title": string,
  "factsToCheck": [string,... every number/fact used],
  "faqs": [{"question": string, "answer": string (2-4 lines)}...3-5],
  "internalLinks": [{"label": string, "url": string}...0-3, only from publishedBlogs, never invented]
}. Keep it on topic and in the chosen language.`,

  "fill-seo-fields": `Action "fill-seo-fields". Return JSON: {
  "title": string (40-65 chars incl keyword),
  "slug": string (3-6 words, a-z0-9-, lowercase, keyword, drop small words, unique),
  "metaTitle": string (<=60 chars, keyword near start, "Blog Title | Writer Name"),
  "metaDescription": string (140-160 chars, keyword once, says what reader gets),
  "excerpt": string (<=200 chars),
  "tags": [3-6 lowercase strings, 1-3 words],
  "coverAlt": string (5-15 words describing cover image),
  "faqs": [{"question","answer"}...3-5],
  "factsToCheck": [string,...]
}. Do not invent facts.`,

  "regenerate-field": `Action "regenerate-field". Regenerate ONLY the requested field. Return JSON {"value": <correct type for that field>}. Field types: string for title/slug/metaTitle/metaDescription/excerpt/coverAlt/content/category; array for tags/faqs/internalLinks/factsToCheck/experienceNotes; for faqs items {"question","answer"}; for internalLinks {"label","url"}; for factsToCheck strings; for experienceNotes strings. Do not change anything else. No invented facts. For internalLinks use only publishedBlogs.`,

  "check-my-blog": `Action "check-my-blog". Review the provided blog the writer wrote. Return JSON {"issues":[string,...], "suggestions":[string,...], "factsToCheck":[string,...every number/fact found], "score": number 0-100}. Check the Part-6 checklist. Never claim facts are true; flag anything needing verification.`,
};

/* ------------------------------------------------------------------ */
/* LLM request                                                         */
/* ------------------------------------------------------------------ */

function safeJsonParse(text) {
  if (!text) return null;
  let t = String(text).trim();
  // strip ```json fences if any
  t = t.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try { return JSON.parse(t); } catch { /* try to extract object */ }
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try { return JSON.parse(t.slice(start, end + 1)); } catch { /* noop */ }
  }
  return null;
}

export async function callLLMJson({ system, user, env = process.env, fetchImpl = fetch }) {
  const { apiKey, baseUrl, model } = llmConfig(env);
  if (!apiKey) {
    const err = new Error("Blog Agent AI key not configured. Set LLM_API_KEY (server-side, never VITE_).");
    err.code = "LLM_NOT_CONFIGURED";
    throw err;
  }

  // Groq's gpt-oss models are reasoning models. JSON mode can fail with
  // `max completion tokens reached before generating a valid document` unless
  // reasoning is kept short and enough completion space is reserved.
  const isGroqGptOss = /groq/i.test(baseUrl) && /gpt-oss/i.test(model);
  const body = {
    model,
    temperature: 0.4,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: { type: "json_object" },
    ...(isGroqGptOss
      ? { reasoning_effort: "low", max_completion_tokens: 8192 }
      : {}),
  };

  let res;
  try {
    res = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
  } catch (cause) {
    const err = new Error(`Could not reach LLM provider: ${cause.message}`);
    err.code = "LLM_UNREACHABLE";
    throw err;
  }

  if (!res.ok) {
    let detail = "";
    try { detail = (await res.text()).slice(0, 500); } catch { /* noop */ }
    const err = new Error(`LLM provider error ${res.status}. ${detail}`);
    err.code = "LLM_PROVIDER_ERROR";
    throw err;
  }

  let payload;
  try { payload = await res.json(); } catch {
    const err = new Error("LLM provider returned non-JSON."); err.code = "LLM_BAD_RESPONSE"; throw err;
  }

  const content = payload?.choices?.[0]?.message?.content ?? payload?.content ?? "";
  const parsed = safeJsonParse(content);
  if (parsed == null) {
    const err = new Error("LLM did not return valid JSON."); err.code = "LLM_BAD_JSON"; throw err;
  }
  return parsed;
}
