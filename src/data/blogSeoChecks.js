// "Check My Blog" + Part 6 SEO Score checklist (from Blog_Agent_Fields_Guide).
// Pure logic, no React. `ok: true` means machine-checked green; manual items
// are flagged `manual: true` so the UI can show them without gating publish.

import {
  countWords,
  extractHeadings,
  extractImages,
  firstLines,
  slugify,
} from "./blog.js";

export const MIN_BLOG_WORDS = 800;
export const META_TITLE_MAX = 60;
export const META_DESC_MIN = 140;
export const META_DESC_MAX = 160;
export const EXCERPT_MAX = 200;
export const TITLE_MIN = 40;
export const TITLE_MAX = 65;
export const SLUG_MAX_WORDS = 6;
export const TAG_MIN = 3;
export const TAG_MAX = 6;
export const FAQ_MIN = 3;
export const FAQ_MAX = 5;
export const INTERNAL_LINK_MIN = 2;
export const INTERNAL_LINK_MAX = 3;

function keywordIn(text, keyword) {
  if (!keyword) return false;
  return String(text || "").toLowerCase().includes(keyword.toLowerCase());
}

function headingOrderOk(markdown) {
  const headings = extractHeadings(markdown);
  // No H1 inside content; never jump H2 -> H4; order H2 -> H3.
  let last = 2;
  for (const h of headings) {
    if (h.level === 1) return false;
    if (h.level > last + 1) return false;
    last = h.level;
  }
  return true;
}

/**
 * @param post normalized blog post
 * @param opts { publishedSlugs?: string[], selfSlug?: string }
 */
export function runBlogChecklist(post, opts = {}) {
  const p = post || {};
  const keyword = (p.focusKeyword || "").trim();
  const slug = (p.slug || slugify(p.title || "")).trim();
  const title = p.title || "";
  const metaTitle = p.metaTitle || title;
  const metaDescription = p.metaDescription || "";
  const content = p.content || "";
  const headings = extractHeadings(content);
  const h2s = headings.filter((h) => h.level === 2);
  const images = extractImages(content);
  const words = countWords(content);
  const intro = firstLines(content, 3);
  const publishedSlugs = new Set((opts.publishedSlugs || []).filter((s) => s !== slug));
  const selfOrigin = `/blog/${slug}`;

  const internalLinks = (p.internalLinks || []).filter((l) => l && l.url);
  const internalOk =
    internalLinks.length >= INTERNAL_LINK_MIN &&
    internalLinks.length <= INTERNAL_LINK_MAX;
  // Internal links must point at real published blogs, never invented ones.
  const internalReal =
    publishedSlugs.size === 0 ||
    internalLinks.every((l) => {
      const url = l.url;
      if (url.startsWith("http")) return true; // external-own check is manual
      const target = url.replace(/^\/blog\//, "").replace(/\/+$/, "");
      return publishedSlugs.has(target) || url.includes(selfOrigin);
    });

  const faqs = (p.faqs || []).filter((f) => f && (f.question || f.q));
  const facts = p.factsToCheck || [];
  const allFactsChecked = facts.every((f) => (typeof f === "string" ? false : f.checked === true));

  const everyImageHasAlt =
    (!!p.cover || !!p.coverImageUrl ? !!(p.coverAlt || "").trim() : true) &&
    images.every((img) => (img.alt || "").trim().length > 0);

  const slugWords = slug.split("-").filter(Boolean);

  const checks = [
    {
      id: "keyword-placement",
      label: "Focus keyword is in the title, slug, first 2–3 lines, one H2 and meta description",
      ok:
        !!keyword &&
        keywordIn(title, keyword) &&
        keywordIn(slug, slugify(keyword)) &&
        keywordIn(intro, keyword) &&
        h2s.some((h) => keywordIn(h.text, keyword)) &&
        keywordIn(metaDescription, keyword),
    },
    {
      id: "meta-title-length",
      label: `Meta title is ${META_TITLE_MAX} characters or less`,
      ok: metaTitle.trim().length > 0 && metaTitle.trim().length <= META_TITLE_MAX,
      detail: `${metaTitle.trim().length}/${META_TITLE_MAX}`,
    },
    {
      id: "meta-description-length",
      label: `Meta description is ${META_DESC_MIN}–${META_DESC_MAX} characters`,
      ok:
        metaDescription.trim().length >= META_DESC_MIN &&
        metaDescription.trim().length <= META_DESC_MAX,
      detail: `${metaDescription.trim().length}/${META_DESC_MIN}–${META_DESC_MAX}`,
    },
    {
      id: "slug",
      label: "Slug is short, small letters, hyphens only, and unique",
      ok:
        slug.length > 0 &&
        slug === slugify(slug) &&
        slugWords.length >= 1 &&
        slugWords.length <= SLUG_MAX_WORDS &&
        !/[^a-z0-9-]/.test(slug) &&
        !publishedSlugs.has(slug),
      detail: slug ? `${slugWords.length} words` : "empty",
    },
    {
      id: "word-count",
      label: `Blog is at least ${MIN_BLOG_WORDS} words`,
      ok: words >= MIN_BLOG_WORDS,
      detail: `${words} words`,
    },
    {
      id: "headings",
      label: "Only one H1 (the title). Headings go H2 → H3, no skipped levels",
      ok:
        !headings.some((h) => h.level === 1) &&
        headingOrderOk(content) &&
        h2s.length >= 1,
      detail: `${h2s.length} H2`,
    },
    {
      id: "images",
      label: "Cover image added, and every image has alt text",
      ok: !!(p.cover || p.coverImageUrl) && everyImageHasAlt,
    },
    {
      id: "internal-links",
      label: `${INTERNAL_LINK_MIN}–${INTERNAL_LINK_MAX} internal links added, pointing to real published blogs`,
      ok: internalOk && internalReal,
      detail: `${internalLinks.length} links`,
      manual: true, // "all of them open" must be clicked once by a human
    },
    {
      id: "faqs",
      label: `${FAQ_MIN}–${FAQ_MAX} FAQs added`,
      ok: faqs.length >= FAQ_MIN && faqs.length <= FAQ_MAX,
      detail: `${faqs.length}`,
    },
    {
      id: "experience",
      label: "My experience is in the blog, and it is true",
      ok: (p.experienceNotes || []).length > 0,
      manual: true, // truthfulness can only be verified by the writer
    },
    {
      id: "facts-list",
      label: "Every item in 'Facts to Check' is checked",
      ok: allFactsChecked,
      detail: `${facts.filter((f) => (typeof f === "string" ? false : f.checked)).length}/${facts.length}`,
    },
    {
      id: "read-once",
      label: "I read the full blog once. No strange lines.",
      ok: p.factsChecked === true,
      manual: true,
    },
    {
      id: "image-rights",
      label: "Image is mine or from a free site",
      ok: true,
      manual: true,
    },
    {
      id: "facts-checked",
      label: "'Facts Checked' box is ticked",
      ok: p.factsChecked === true,
    },
  ];

  const machineChecks = checks.filter((c) => !c.manual);
  const score = machineChecks.length
    ? Math.round((machineChecks.filter((c) => c.ok).length / machineChecks.length) * 100)
    : 100;

  return {
    checks,
    score,
    // Publish stays locked until EVERY checklist point is green AND
    // the "Facts Checked" box is ticked (guide field 20 + Part 6).
    canPublish: checks.every((c) => c.ok) && p.factsChecked === true,
    wordCount: words,
    headingCount: h2s.length,
  };
}

/* ------------------------------------------------------------------ */
/* Part 7: check the website after publishing (shown in admin).        */
/* ------------------------------------------------------------------ */

export const POST_PUBLISH_CHECKS = [
  {
    id: "readable",
    check: "Google can read the blog",
    how: "Open the blog → right-click → View Page Source",
    should: "You see the blog text, not just 'Loading...'",
  },
  {
    id: "title-source",
    check: "Correct title in source",
    how: "In View Page Source, look at the title line",
    should: "Blog's own meta title, not 'Blog | Name'",
  },
  {
    id: "canonical",
    check: "Canonical is correct",
    how: "In View Page Source, search 'canonical'",
    should: "The blog's own link",
  },
  {
    id: "sitemap",
    check: "Blog is in sitemap",
    how: "Open yoursite.com/sitemap.xml",
    should: "Your new blog link is listed",
  },
  {
    id: "share",
    check: "Share preview works",
    how: "Send the blog link to yourself on WhatsApp",
    should: "Correct title, description and cover image appear",
  },
  {
    id: "google",
    check: "Google knows about it",
    how: "Google Search Console → URL Inspection → Request Indexing",
    should: "Shows 'URL is on Google' after some days",
  },
];
