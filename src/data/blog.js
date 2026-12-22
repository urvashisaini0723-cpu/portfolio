// Shared blog model + helpers.
// Used by the public site (Blog page, BlogDetail, SEO) and the admin panel
// (Blog editor + Blog Agent). No React here so logic stays easy to reuse.
//
// `src/data/blogs.json` is the baseline source for the public blog (auto-agent
// posts + migrated legacy cards). Legacy entries (id/title/cover/type/date/
// desc/goal/instructions/difficulties/learnings/builtWith/links) are normalized
// to the new shape, and any missing guide field falls back sensibly. See
// /docs/Blog_Agent_Fields_Guide.extracted.txt for field meanings.

export const BLOG_SITE_URL = (
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL) ||
  "https://portfolio-urvashi11.vercel.app"
).replace(/\/+$/, "");

export const BLOG_PLACEHOLDER_IMAGE = "/img/blog-placeholder.svg";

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

// Language options (kept for old posts; the simplified editor does not ask).
export const BLOG_LANGUAGES = ["English", "Hindi", "Hinglish"];

// Blog status (Draft / Published; Scheduled kept for old posts).
export const BLOG_STATUSES = ["Draft", "Scheduled", "Published"];

export const BLOG_AUTHOR_DEFAULT = "Urvashi Saini";

// Reader font size for the public blog content.
export const BLOG_FONT_SIZES = [
  { value: "16", label: "Small — 16px" },
  { value: "18", label: "Normal — 18px" },
  { value: "20", label: "Large — 20px" },
  { value: "22", label: "Extra large — 22px" },
];
export const DEFAULT_BLOG_FONT_SIZE = "18";

// Field limits shown as live counters in the admin editor.
export const BLOG_LIMITS = {
  title: { min: 3, max: 100 },
  slug: { min: 3, max: 80 },
  author: { max: 60 },
  metaTitle: { max: 60 },
  metaDescription: { max: 160, recommendMin: 120 },
  tags: { max: 8, itemMax: 30 },
  faqs: { max: 8, questionMax: 200, answerMax: 1000 },
  content: { minChars: 100, maxChars: 50000, maxWords: 5000 },
};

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
    fontSize: DEFAULT_BLOG_FONT_SIZE,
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

// Old Supabase posts may still point at the original JPEG paths.
const LEGACY_IMAGE_PATHS = {
  "/img/burger-rush-game.jpeg": "/img/burger-rush-game.webp",
  "/img/fly-high-consultancy.jpeg": "/img/fly-high-consultancy.webp",
  "/img/burger-rush.webp": "/img/burger-rush-game.webp",
  "/og-image.jpg": "/img/blog-placeholder.svg",
  "/og-image.webp": "/img/blog-placeholder.svg",
};

function normalizeLegacyImagePath(value) {
  const path = asString(value);
  return LEGACY_IMAGE_PATHS[path] || path;
}

export function normalizeBlogPost(raw = {}) {
  const base = emptyBlogPost();
  const title = asString(raw.title, base.title);
  const slug = asString(raw.slug) || asString(raw.id) || slugify(title);
  const id = asString(raw.id) || slug;
  // No placeholder injection here; renderers fall back to BLOG_PLACEHOLDER_IMAGE.
  const cover = normalizeLegacyImagePath(
    asString(raw.cover) || asString(raw.image) || asString(raw.coverImageUrl)
  );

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
  const description = asString(raw.description);
  const excerpt = asString(raw.excerpt) || asString(raw.desc) || description;
  const legacyText = [raw.goal, ...asArray(raw.instructions), ...asArray(raw.learnings), raw.desc, excerpt]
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
    metaDescription: asString(raw.metaDescription) || excerpt,
    excerpt,
    focusKeyword: asString(raw.focusKeyword),
    experienceNotes: asArray(raw.experienceNotes).map((n) => asString(n)).filter(Boolean),
    targetReader: asString(raw.targetReader),
    language: asString(raw.language, base.language),
    category: asString(raw.category) || asString(raw.type) || asString(raw.tag) || base.category,
    type: asString(raw.type) || asString(raw.category) || asString(raw.tag) || base.category,
    tags: asArray(raw.tags).map((t) => asString(t).trim()).filter(Boolean),
    cover,
    coverAlt: asString(raw.coverAlt) || (title ? `${title} cover` : ""),
    coverImageUrl: normalizeLegacyImagePath(asString(raw.coverImageUrl) || cover),
    content,
    fontSize: BLOG_FONT_SIZES.some((size) => size.value === String(raw.fontSize))
      ? String(raw.fontSize)
      : DEFAULT_BLOG_FONT_SIZE,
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
    desc: asString(raw.desc) || excerpt,
    links: asArray(raw.links),
    instructions: asArray(raw.instructions),
    difficulties: asArray(raw.difficulties),
    learnings: asArray(raw.learnings),
  };
}

/* ------------------------------------------------------------------ */
/* Publish validation + field limits                                   */
/* ------------------------------------------------------------------ */

export function validateBlogPost(post = {}, opts = {}) {
  const errors = {};
  const title = String(post.title || "").trim();
  const slug = String(post.slug || "").trim();
  const content = String(post.content || "");
  const metaTitle = String(post.metaTitle || "").trim();
  const metaDescription = String(post.metaDescription || "").trim();
  const author = String(post.author || "").trim();
  const tags = Array.isArray(post.tags) ? post.tags : [];
  const faqs = Array.isArray(post.faqs) ? post.faqs : [];
  const takenSlugs = new Set((opts.takenSlugs || []).filter(Boolean));

  if (!title) errors.title = "Title likhein.";
  else if (title.length < BLOG_LIMITS.title.min) errors.title = `Title kam se kam ${BLOG_LIMITS.title.min} characters ka ho.`;
  else if (title.length > BLOG_LIMITS.title.max) errors.title = `Title ${BLOG_LIMITS.title.max} characters se zyada nahi ho sakta.`;

  if (!slug) errors.slug = "Slug likhein (title se auto ban jata hai).";
  else if (slug.length < BLOG_LIMITS.slug.min || slug.length > BLOG_LIMITS.slug.max) {
    errors.slug = `Slug ${BLOG_LIMITS.slug.min}–${BLOG_LIMITS.slug.max} characters ka rakhein.`;
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.slug = "Slug mein sirf small letters, numbers aur hyphens (-) chalte hain.";
  } else if (takenSlugs.has(slug)) {
    errors.slug = "Ye slug pehle se use ho raha hai. Thoda alag slug rakhein.";
  }

  if (author.length > BLOG_LIMITS.author.max) {
    errors.author = `Author name ${BLOG_LIMITS.author.max} characters se chhota rakhein.`;
  }

  if (metaTitle.length > BLOG_LIMITS.metaTitle.max) {
    errors.metaTitle = `Meta title max ${BLOG_LIMITS.metaTitle.max} characters.`;
  }
  if (metaDescription.length > BLOG_LIMITS.metaDescription.max) {
    errors.metaDescription = `Meta description max ${BLOG_LIMITS.metaDescription.max} characters.`;
  }

  if (tags.length > BLOG_LIMITS.tags.max) {
    errors.tags = `Max ${BLOG_LIMITS.tags.max} tags allowed hain.`;
  } else if (tags.some((tag) => String(tag || "").trim().length > BLOG_LIMITS.tags.itemMax)) {
    errors.tags = `Har tag ${BLOG_LIMITS.tags.itemMax} characters se chhota ho.`;
  }

  if (faqs.length > BLOG_LIMITS.faqs.max) {
    errors.faqs = `Max ${BLOG_LIMITS.faqs.max} FAQs allowed hain.`;
  } else if (faqs.some((f) => {
    const q = String(f?.question || "").trim();
    const a = String(f?.answer || "").trim();
    return !q || !a || q.length > BLOG_LIMITS.faqs.questionMax || a.length > BLOG_LIMITS.faqs.answerMax;
  })) {
    errors.faqs = "Har FAQ ka question + answer bharein (limits ke andar).";
  }

  if (content.trim().length < BLOG_LIMITS.content.minChars) {
    errors.content = `Blog content kam se kam ${BLOG_LIMITS.content.minChars} characters ka ho.`;
  } else if (content.length > BLOG_LIMITS.content.maxChars) {
    errors.content = `Blog content max ${BLOG_LIMITS.content.maxChars.toLocaleString()} characters.`;
  } else if (countWords(content) > BLOG_LIMITS.content.maxWords) {
    errors.content = `Blog content max ${BLOG_LIMITS.content.maxWords.toLocaleString()} words.`;
  }

  const cover = String(post.cover || "").trim();
  if (cover && !/^https:\/\//i.test(cover) && !cover.startsWith("/")) {
    errors.cover = "Featured image ka link https:// se shuru hona chahiye (ya local /img/ path).";
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    list: Object.values(errors),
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
