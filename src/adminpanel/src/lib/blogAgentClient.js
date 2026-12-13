// Client for POST /api/blog-agent. The Groq/LLM key stays server-side and is
// never sent to the browser. Returns { ok, data } or { ok:false, error, code }.
import { BLOG_LIMITS } from "../../../data/blog.js";

function apiBase() {
  return (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");
}

export async function blogAgentRequest(action, context = {}) {
  let res;
  try {
    res = await fetch(`${apiBase()}/api/blog-agent`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...context }),
    });
  } catch (error) {
    return { ok: false, error: `Network error: ${error.message}` };
  }

  let json = null;
  try { json = await res.json(); } catch { /* noop */ }

  if (!res.ok || !json?.ok) {
    return {
      ok: false,
      code: json?.code,
      error: json?.error || `AI request failed (${res.status}).`,
    };
  }
  return { ok: true, data: json.data };
}

export function blogAgentContext(post, extras = {}) {
  return {
    title: post.title || "",
    category: post.category || "",
    authorName: post.author || "",
    tags: post.tags || [],
    content: post.content || "",
    limits: BLOG_LIMITS,
    ...extras,
  };
}
