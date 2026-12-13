// Blog Agent — server-side Groq / OpenAI-compatible LLM caller.
//
// The API key stays SERVER-SIDE only (never expose it with a VITE_ prefix).
//
// Env:
//   LLM_API_KEY      (required) provider API key (Groq keys start with gsk_)
//   LLM_BASE_URL     (optional) default https://api.openai.com/v1
//   LLM_MODEL        (optional) default gpt-4o-mini
//   BLOG_AGENT_*     aliases: BLOG_AGENT_API_KEY / BLOG_AGENT_BASE_URL / BLOG_AGENT_MODEL
//
// The agent NEVER publishes; the writer reviews every field and clicks Publish.

// Groq is OpenAI-compatible. Groq keys start with "gsk_".
// We auto-pick Groq base + model when no explicit LLM_BASE_URL / LLM_MODEL is set.
// Verify available models for your key: GET {GROQ_BASE_URL}/models. Override LLM_MODEL.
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
/* System prompt + actions for the simplified editor                   */
/* ------------------------------------------------------------------ */

export const BLOG_AGENT_SYSTEM_PROMPT = `You are the "Blog Agent" inside the admin panel of Urvashi Saini's personal portfolio website. The writer is a human; you are a helper. The writer reviews every field before publishing.

OUTPUT: Always return a single valid JSON object. No prose, no markdown code fences.

ABSOLUTE RULES:
1. Never invent facts: no fake numbers, statistics, studies, quotes, prices, dates, names or events.
2. Do not invent personal experiences or claim the writer personally did something.
3. Stay on the given topic and category. No unrelated subjects.
4. Write in simple, clear English for a general reader unless the context asks for another language.
5. Content must be markdown. Use ## for H2 and ### for H3 only. Never put an H1 inside content.
6. Start with a short 2–3 line intro, use short paragraphs, bullets where helpful, and end with a short conclusion.
7. No clickbait and no false promises. Keep titles and descriptions honest.
8. Respect every size limit in CONTEXT.limits. If a limit is missing, follow the numbers in the action rules.
9. Never publish. Never set a status. The writer controls Publish / Save Draft.
10. FAQs must match the blog content; answers should be 2–4 short lines.
11. For tags, reuse CONTEXT.existingTags where they fit naturally.`;

export const ACTION_INSTRUCTIONS = {
  "generate-blog": `Action "generate-blog". Write a complete blog draft.
Use CONTEXT.title as the topic when it is provided. If CONTEXT.title is empty, choose a useful topic for CONTEXT.category.
Return JSON:
{
  "title": string,
  "slug": string,
  "metaTitle": string,
  "metaDescription": string,
  "tags": [string],
  "content": string,
  "faqs": [{"question": string, "answer": string}]
}
Rules:
- content: markdown, 800–1500 words, no H1, 5–8 H2 sections, short paragraphs, bullets, conclusion.
- title: clear and honest, max 100 characters.
- slug: 3–6 words, lowercase a-z/0-9/hyphens only, no spaces.
- metaTitle: max 60 characters.
- metaDescription: 120–160 characters, tells the reader what they will get.
- tags: 3–6 lowercase tags, 1–3 words each.
- faqs: 3–5 questions with 2–4 line answers that match the blog.
- Do not include any extra keys.`,

  "regenerate-field": `Action "regenerate-field". Regenerate ONLY CONTEXT.field. Return JSON {"value": <value>}.
Field rules:
- "title": one clear title, max 100 characters, no clickbait.
- "slug": 3–6 words, lowercase a-z/0-9/hyphens only, based on the title.
- "metaTitle": max 60 characters, includes the main keyword naturally.
- "metaDescription": 120–160 characters, says what the reader gets.
- "tags": 3–6 lowercase tags, 1–3 words each.
- "faqs": 3–5 items shaped {"question": string, "answer": string}; answers 2–4 short lines; must match the blog.
- "content": full markdown blog, no H1, 800–1500 words, use the title as the topic.
- "excerpt": max 200 characters, short summary.
Never invent facts. Respect CONTEXT.limits. If CONTEXT.currentValue already exists, improve it instead of changing the topic.`,
};

/* ------------------------------------------------------------------ */
/* LLM request                                                         */
/* ------------------------------------------------------------------ */

function safeJsonParse(text) {
  if (!text) return null;
  let value = String(text).trim();
  value = value.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try { return JSON.parse(value); } catch { /* try extracting object */ }
  const start = value.indexOf("{");
  const end = value.lastIndexOf("}");
  if (start !== -1 && end > start) {
    try { return JSON.parse(value.slice(start, end + 1)); } catch { /* noop */ }
  }
  return null;
}

export async function callLLMJson({ system, user, env = process.env, fetchImpl = fetch }) {
  const { apiKey, baseUrl, model } = llmConfig(env);
  if (!apiKey) {
    const error = new Error("Blog AI key configured nahi hai. Server par LLM_API_KEY set karein (never VITE_).");
    error.code = "LLM_NOT_CONFIGURED";
    throw error;
  }

  // Groq's gpt-oss models are reasoning models. Keep reasoning short and leave
  // enough completion space for the JSON document.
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
      signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout ? AbortSignal.timeout(90_000) : undefined,
    });
  } catch (cause) {
    const error = new Error(`AI provider tak nahi pahunch paye: ${cause.message}`);
    error.code = "LLM_UNREACHABLE";
    throw error;
  }

  if (!res.ok) {
    let detail = "";
    try { detail = (await res.text()).slice(0, 500); } catch { /* noop */ }
    const error = new Error(`AI provider error ${res.status}. ${detail}`);
    error.code = "LLM_PROVIDER_ERROR";
    throw error;
  }

  let payload;
  try { payload = await res.json(); } catch {
    const error = new Error("AI provider ne non-JSON response diya.");
    error.code = "LLM_BAD_RESPONSE";
    throw error;
  }

  const content = payload?.choices?.[0]?.message?.content ?? payload?.content ?? "";
  const parsed = safeJsonParse(content);
  if (parsed == null) {
    const error = new Error("AI ne valid JSON nahi diya. Dobara try karein.");
    error.code = "LLM_BAD_JSON";
    throw error;
  }
  return parsed;
}
