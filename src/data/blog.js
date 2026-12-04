// Shared blog model + helpers.
// Used by the public site (Blog page, BlogDetail, SEO) and the admin panel
// (Blog editor + Blog Agent). No React here so logic stays easy to reuse.
//
// Backwards compatible: existing BLOG_POSTS entries (id/title/cover/type/
// date/desc/goal/instructions/difficulties/learnings/builtWith/links) are
// normalized to the new shape, and any missing guide field falls back
// sensibly. See /docs/Blog_Agent_Fields_Guide.md for field meanings.

export const BLOG_SITE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL) ||
  "https://urvashi-portfolio-tawny.vercel.app"
).replace(/\/+$/, "");

export const BLOG_PLACEHOLDER_IMAGE = "/og-image.jpg";

// Fixed category list (guide field 10: exactly one, from a fixed dropdown).
export const BLOG_CATEGORIES = [
  "Web Development",
  "AI",
  "Video Editing",
  "Digital Marketing",
  "Career",
  "Programming",
  "Design",
  "Other",
];

// Language options (guide field 4: one language per blog, dropdown).
export const BLOG_LANGUAGES = ["English", "Hindi", "Hinglish"];

// Blog status (guide field 19).
export const BLOG_STATUSES = ["Draft", "Scheduled", "Published"];

export const BLOG_AUTHOR_DEFAULT = "Urvashi Saini";

/* ------------------------------------------------------------------ */
/* Text helpers                                                        */
/* ------------------------------------------------------------------ */

export function slugify(value = "") {
  const base = String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!base) return "";

  // Remove small words like a, the, of, to, in (guide rule for slugs).
  const small = new Set(["a", "an", "the", "of", "to", "in", "on", "and", "or", "for", "with"]);
  const words = base.split("-").filter(Boolean);
  const filtered = words.filter((word) => !small.has(word));
  return (filtered.length ? filtered : words).join("-");
}

export function countWords(text = "") {
  const cleaned = stripMarkdown(String(text)).trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function stripMarkdown(text = "") {
  return String(text)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>#-]/g, " ")
    .replace(/\s+/g, " ");
}

// Reading time = words / 200, e.g. "5 min read" (guide field 24).
export function readingTimeMinutes(wordCount) {
  return Math.max(1, Math.round(wordCount / 200));
}

export function computeReadingTime(text = "") {
  return `${readingTimeMinutes(countWords(text))} min read`;
}

/* ------------------------------------------------------------------ */
/* Normalization                                                       */
/* ------------------------------------------------------------------ */

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asString(value, fallback = "") {
  return typeof value === "string" ? value : value == null ? fallback : String(value);
}

export function emptyBlogPost() {
  return {
    id: "",
    slug: "",
    title: "",
    metaTitle: "",
    metaDescription: "",
    excerpt: "",
    focusKeyword: "",
    experienceNotes: [],
    targetReader: "",
    language: "English",
    category: BLOG_CATEGORIES[0],
    tags: [],
    cover: "",
    coverAlt: "",
    coverImageUrl: "", // alias source for `cover` when pasting a link
    content: "",
    faqs: [],
    internalLinks: [],
    factsToCheck: [],
    status: "Draft",
    factsChecked: false,
    hideFromGoogle: false,
    author: BLOG_AUTHOR_DEFAULT,
    publishedAt: "",
    scheduledFor: "",
    updatedAt: "",
    readingTime: "",
    canonicalUrl: "",
    // Legacy fields (kept so old posts still render; optional).
    type: "",
    desc: "",
    builtWith: "",
    goal: "",
    instructions: [],
    difficulties: [],
    learnings: [],
    links: [],
    date: "",
  };
}

export function normalizeBlogPost(raw = {}) {
  const base = emptyBlogPost();
  const title = asString(raw.title, base.title);
  const slug = asString(raw.slug) || asString(raw.id) || slugify(title);
  const id = asString(raw.id) || slug;
  // No placeholder injection here; renderers fall back to BLOG_PLACEHOLDER_IMAGE.
  const cover =
    asString(raw.cover) || asString(raw.image) || asString(raw.coverImageUrl);

  const faqs = asArray(raw.faqs).map((f) => ({
    question: asString(f.question ?? f.q),
    answer: asString(f.answer ?? f.a),
  }));

  const factsToCheck = asArray(raw.factsToCheck).map((f) =>
    typeof f === "string"
      ? { text: f, checked: false }
      : { text: asString(f.text ?? f.fact), checked: f.checked === true }
  );

  const internalLinks = asArray(raw.internalLinks).map((l) => ({
    label: asString(l.label ?? l.title),
    url: asString(l.url ?? l.href),
  }));

  const content = asString(raw.content);
  const legacyText = [raw.goal, ...asArray(raw.instructions), ...asArray(raw.learnings), raw.desc, raw.excerpt]
    .map((x) => asString(x))
    .join(" ");
  const wordCount = countWords(content || legacyText);

  return {
    ...base,
    ...raw,
    id,
    slug,
    title,
    metaTitle: asString(raw.metaTitle) || title,
    metaDescription: asString(raw.metaDescription) || asString(raw.excerpt) || asString(raw.desc),
    excerpt: asString(raw.excerpt) || asString(raw.desc),
    focusKeyword: asString(raw.focusKeyword),
    experienceNotes: asArray(raw.experienceNotes).map((n) => asString(n)).filter(Boolean),
    targetReader: asString(raw.targetReader),
    language: asString(raw.language, base.language),
    category: asString(raw.category) || asString(raw.type) || base.category,
    type: asString(raw.type) || asString(raw.category) || base.category,
    tags: asArray(raw.tags).map((t) => asString(t).trim()).filter(Boolean),
    cover,
    coverAlt: asString(raw.coverAlt),
    coverImageUrl: asString(raw.coverImageUrl) || cover,
    content,
    faqs,
    internalLinks,
    factsToCheck,
    // No explicit status → treat as published (existing/static content).
    // Admin-created posts always carry an explicit status (default Draft).
    status:
      raw.status == null
        ? "Published"
        : BLOG_STATUSES.includes(raw.status)
          ? raw.status
          : raw.status === "published"
            ? "Published"
            : "Draft",
    factsChecked: raw.factsChecked === true,
    hideFromGoogle: raw.hideFromGoogle === true || raw.noindex === true,
    author: asString(raw.author, BLOG_AUTHOR_DEFAULT),
    publishedAt: asString(raw.publishedAt) || asString(raw.date),
    scheduledFor: asString(raw.scheduledFor),
    updatedAt: asString(raw.updatedAt) || asString(raw.publishedAt) || asString(raw.date),
    readingTime:
      asString(raw.readingTime) ||
      `${readingTimeMinutes(wordCount)} min read`,
    canonicalUrl: asString(raw.canonicalUrl) || `${BLOG_SITE_URL}/blog/${slug}`,
    date: asString(raw.date) || formatDate(asString(raw.publishedAt)),
    desc: asString(raw.desc) || asString(raw.excerpt),
    links: asArray(raw.links),
    instructions: asArray(raw.instructions),
    difficulties: asArray(raw.difficulties),
    learnings: asArray(raw.learnings),
  };
}

export function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/* ------------------------------------------------------------------ */
/* Visibility                                                          */
/* ------------------------------------------------------------------ */

// Public site shows Published posts; Scheduled posts appear once their
// time has passed. Drafts are only visible in the admin panel.
export function isPubliclyVisible(post, now = new Date()) {
  if (!post) return false;
  if (post.status === "Draft") return false;
  if (post.status === "Scheduled") {
    if (!post.scheduledFor) return false;
    return new Date(post.scheduledFor).getTime() <= now.getTime();
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Content structure analysis (for the SEO checklist + H2/H3 rules)    */
/* ------------------------------------------------------------------ */

export function extractHeadings(markdown = "") {
  const headings = [];
  const lines = String(markdown).split(/\r?\n/);
  for (const line of lines) {
    const m = line.match(/^(#{1,6})\s+(.*)$/);
    if (m) headings.push({ level: m[1].length, text: m[2].trim() });
  }
  return headings;
}

export function extractImages(markdown = "") {
  const images = [];
  const re = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = re.exec(String(markdown)))) images.push({ alt: m[1], url: m[2] });
  return images;
}

export function firstLines(text = "", count = 3) {
  return String(text)
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^#{1,6}\s/.test(l.trim()))
    .slice(0, count)
    .join(" ");
}
