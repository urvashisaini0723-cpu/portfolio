// Client for POST /api/blog-agent. Never sends any secret; the LLM key
// stays server-side. Returns { ok, data } or { ok:false, error, code }.

function apiBase() {
  // Admin panel is served from the same origin under /admin; API at /api.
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
  } catch (e) {
    return { ok: false, error: `Network error: ${e.message}` };
  }

  let json = null;
  try { json = await res.json(); } catch { /* noop */ }

  if (!res.ok || !json?.ok) {
    return {
      ok: false,
      code: json?.code,
      error: json?.error || `Blog Agent request failed (${res.status}).`,
    };
  }
  return { ok: true, data: json.data };
}

// Map a local blog draft + published blogs into agent context.
export function agentContext(post, extras = {}) {
  return {
    language: post.language || "English",
    focusKeyword: post.focusKeyword || "",
    experienceNotes: post.experienceNotes || [],
    targetReader: post.targetReader || "",
    category: post.category || "",
    allowedCategories: extras.allowedCategories || [],
    authorName: post.author || "",
    post,
    publishedBlogs: extras.publishedBlogs || [],
    existingTags: extras.existingTags || [],
    coverImageUrl: post.cover || post.coverImageUrl || "",
    ...extras,
  };
}
