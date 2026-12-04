// Regenerate ONE field via the Blog Agent. Returns { ok, patch } where patch
// is a partial blog-post object to merge. Reused by the agent panel and the
// per-field "↻ Regenerate" buttons next to every AI field.
import { blogAgentRequest, agentContext } from "./blogAgentClient.js";
import { slugify } from "../../../data/blog.js";

export async function regenerateBlogField(field, post, extras = {}) {
  const current =
    field === "content" ? post.content
    : field === "faqs" ? post.faqs
    : field === "tags" ? post.tags
    : field === "internalLinks" ? post.internalLinks
    : field === "factsToCheck" ? (post.factsToCheck || []).map((f) => f.text)
    : field === "experienceNotes" ? post.experienceNotes
    : post[field];

  const ctx = agentContext(post, { ...extras, field, currentValue: current });
  const res = await blogAgentRequest("regenerate-field", ctx);
  if (!res.ok) return { ok: false, error: res.error };

  const data = res.data;
  const value = data && typeof data === "object" && "value" in data ? data.value : data;

  let patch = {};
  if (field === "slug") patch = { slug: slugify(String(value)) };
  else if (field === "factsToCheck") patch = { factsToCheck: (Array.isArray(value) ? value : [value]).map((t) => ({ text: typeof t === "string" ? t : t.text, checked: false })) };
  else if (field === "faqs") patch = { faqs: (Array.isArray(value) ? value : []).map((f) => ({ question: f.question || f.q || "", answer: f.answer || f.a || "" })) };
  else if (field === "internalLinks") patch = { internalLinks: (Array.isArray(value) ? value : []).filter((l) => l && l.url) };
  else if (field === "tags" || field === "experienceNotes") patch = { [field]: Array.isArray(value) ? value.map(String) : [String(value)] };
  else patch = { [field]: typeof value === "string" ? value : JSON.stringify(value) };

  // SAFETY: regenerating never changes status / facts-checked.
  return { ok: true, patch };
}
