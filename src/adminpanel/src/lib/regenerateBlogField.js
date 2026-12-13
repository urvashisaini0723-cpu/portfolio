// AI helpers for the simplified blog editor. Only title / slug / meta /
// tags / FAQs / content are generated; the writer still reviews and saves.
import { BLOG_LIMITS, slugify } from "../../../data/blog.js";
import { blogAgentRequest, blogAgentContext } from "./blogAgentClient.js";

function clampText(value, max) {
  return String(value ?? "").trim().slice(0, max);
}

function normalizeTags(value) {
  const list = Array.isArray(value) ? value : String(value || "").split(",");
  const seen = new Set();
  return list
    .map((tag) => String(tag || "")
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/\s+/g, " ")
      .slice(0, BLOG_LIMITS.tags.itemMax))
    .filter((tag) => {
      if (!tag || seen.has(tag)) return false;
      seen.add(tag);
      return true;
    })
    .slice(0, BLOG_LIMITS.tags.max);
}

function normalizeFaqs(value) {
  return (Array.isArray(value) ? value : [])
    .map((faq) => ({
      question: clampText(faq?.question ?? faq?.q, BLOG_LIMITS.faqs.questionMax),
      answer: clampText(faq?.answer ?? faq?.a, BLOG_LIMITS.faqs.answerMax),
    }))
    .filter((faq) => faq.question && faq.answer)
    .slice(0, BLOG_LIMITS.faqs.max);
}

function patchField(field, value) {
  switch (field) {
    case "title":
      return { title: clampText(value, BLOG_LIMITS.title.max) };
    case "slug":
      return { slug: slugify(String(value || "")).slice(0, BLOG_LIMITS.slug.max) };
    case "metaTitle":
      return { metaTitle: clampText(value, BLOG_LIMITS.metaTitle.max) };
    case "metaDescription":
      return { metaDescription: clampText(value, BLOG_LIMITS.metaDescription.max) };
    case "tags":
      return { tags: normalizeTags(value) };
    case "faqs":
      return { faqs: normalizeFaqs(value) };
    case "content":
      return { content: String(value || "").slice(0, BLOG_LIMITS.content.maxChars) };
    default:
      return { [field]: typeof value === "string" ? value : JSON.stringify(value) };
  }
}

export async function regenerateBlogField(field, post, extras = {}) {
  const current = field === "faqs" ? post.faqs : field === "tags" ? post.tags : post[field];
  const context = blogAgentContext(post, { ...extras, field, currentValue: current });
  const res = await blogAgentRequest("regenerate-field", context);
  if (!res.ok) return { ok: false, error: res.error };

  const data = res.data;
  const value = data && typeof data === "object" && "value" in data ? data.value : data;
  return { ok: true, patch: patchField(field, value) };
}

export async function generateBlogDraft(post, extras = {}) {
  const context = blogAgentContext(post, { ...extras, topic: post.title || "" });
  const res = await blogAgentRequest("generate-blog", context);
  if (!res.ok) return { ok: false, error: res.error };

  const data = res.data || {};
  const title = clampText(data.title, BLOG_LIMITS.title.max);
  const patch = {};

  if (title) patch.title = title;
  if (data.slug) patch.slug = slugify(String(data.slug)).slice(0, BLOG_LIMITS.slug.max);
  else if (title) patch.slug = slugify(title).slice(0, BLOG_LIMITS.slug.max);
  if (data.metaTitle) patch.metaTitle = clampText(data.metaTitle, BLOG_LIMITS.metaTitle.max);
  if (data.metaDescription) patch.metaDescription = clampText(data.metaDescription, BLOG_LIMITS.metaDescription.max);
  if (data.content) patch.content = String(data.content).slice(0, BLOG_LIMITS.content.maxChars);
  if (Array.isArray(data.tags)) patch.tags = normalizeTags(data.tags);
  if (Array.isArray(data.faqs)) patch.faqs = normalizeFaqs(data.faqs);

  if (!patch.content && !patch.title) {
    return { ok: false, error: "AI ne koi content nahi diya. Dobara try karein." };
  }
  return { ok: true, patch };
}
