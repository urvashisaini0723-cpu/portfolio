import { useState } from "react";
import ImageUploadField from "../components/ImageUploadField.jsx";
import {
  BLOG_CATEGORIES,
  BLOG_FONT_SIZES,
  BLOG_LIMITS,
  BLOG_SITE_URL,
  DEFAULT_BLOG_FONT_SIZE,
  computeReadingTime,
  countWords,
  slugify,
} from "../../../../data/blog.js";
import { generateBlogDraft, regenerateBlogField } from "../../lib/regenerateBlogField.js";

function CharCounter({ value, max, min }) {
  const len = (value || "").length;
  const ok = (min == null || len >= min) && (max == null || len <= max);
  return (
    <span className={`char-counter ${ok ? "ok" : "warn"}`}>
      {len}
      {max ? `/${max}` : ""}
      {min ? ` (min ${min})` : ""}
    </span>
  );
}

function AiButton({ field, busy, onClick, label = "✨ AI", title }) {
  const isBusy = busy === field;
  return (
    <button
      type="button"
      className="btn-ghost btn-tiny ai-btn"
      title={title || "Generate with AI (Groq)"}
      onClick={() => onClick(field)}
      disabled={!!busy}
    >
      {isBusy ? "…" : label}
    </button>
  );
}

export default function BlogEditor({
  post,
  onPatch,
  onCancel,
  onSaveDraft,
  onPublish,
  onDelete,
  saving,
  canSave,
  existingTags = [],
  validation = { ok: true, list: [] },
  status,
}) {
  const [busy, setBusy] = useState("");
  const [slugDirty, setSlugDirty] = useState(!!post.slug && post.slug !== slugify(post.title));
  const [aiError, setAiError] = useState("");
  const [aiNote, setAiNote] = useState("");

  const words = countWords(post.content);
  const chars = (post.content || "").length;
  const readingTime = computeReadingTime(post.content);
  const canonical = `${BLOG_SITE_URL}/blog/${post.slug || slugify(post.title) || "…"}`;
  const faqCount = (post.faqs || []).length;

  function patch(fields) {
    onPatch?.(fields);
  }

  async function generateField(field) {
    setBusy(field);
    setAiError("");
    setAiNote("");
    const res = await regenerateBlogField(field, post, { existingTags });
    setBusy("");
    if (!res.ok) {
      setAiError(res.error);
      return;
    }
    let next = res.patch;
    if (field === "title" && !slugDirty && next.title) {
      next = { ...next, slug: slugify(next.title).slice(0, BLOG_LIMITS.slug.max) };
    }
    if (field === "slug") setSlugDirty(true);
    patch(next);
    setAiNote("AI ne field update kar di. Save / Publish se live karein.");
  }

  async function generateFull() {
    const hasWork = !!(post.title || post.content);
    if (hasWork && !window.confirm("AI mojooda title/content ko replace karega. Aage badhein?")) return;
    setBusy("full");
    setAiError("");
    setAiNote("");
    const res = await generateBlogDraft(post, { existingTags });
    setBusy("");
    if (!res.ok) {
      setAiError(res.error);
      return;
    }
    const next = { ...res.patch };
    if (slugDirty) delete next.slug;
    else if (next.title) next.slug = slugify(next.title).slice(0, BLOG_LIMITS.slug.max);
    patch(next);
    setAiNote("AI draft ready. Content check karein, phir Publish ya Save Draft dabayein.");
  }

  return (
    <div className="blog-editor">
      {/* ---------- Details ---------- */}
      <section className="content-card">
        <div className="content-card-head">
          <h2>Blog details</h2>
          <span className="source-badge default">{post.status || "Draft"}</span>
        </div>

        <label className="field field-full">
          <span className="field-label">
            Title <em>* · max {BLOG_LIMITS.title.max} characters</em>
          </span>
          <div className="field-row">
            <input
              type="text"
              value={post.title}
              maxLength={BLOG_LIMITS.title.max}
              onChange={(e) => {
                const title = e.target.value;
                patch(slugDirty ? { title } : { title, slug: slugify(title).slice(0, BLOG_LIMITS.slug.max) });
              }}
              placeholder="How to Make a Portfolio Website That Gets You Noticed"
            />
            <AiButton field="title" busy={busy} onClick={generateField} />
          </div>
          <span className="field-hint">
            Search result aur blog page par yahi heading dikhegi. <CharCounter value={post.title} max={BLOG_LIMITS.title.max} />
          </span>
        </label>

        <label className="field field-full" style={{ marginTop: ".7rem" }}>
          <span className="field-label">
            URL slug <em>* · max {BLOG_LIMITS.slug.max} characters</em>
          </span>
          <div className="field-row">
            <span className="slug-prefix">/blog/</span>
            <input
              type="text"
              value={post.slug}
              maxLength={BLOG_LIMITS.slug.max}
              onChange={(e) => {
                setSlugDirty(true);
                patch({ slug: slugify(e.target.value) });
              }}
              placeholder="make-portfolio-website"
              spellCheck={false}
            />
            <AiButton field="slug" busy={busy} onClick={generateField} />
          </div>
          <span className="field-hint">
            Link: <code>{canonical}</code> · publish ke baad slug badalne se purana link break ho sakta hai.
          </span>
        </label>

        <div className="form-grid" style={{ marginTop: ".7rem" }}>
          <label className="field">
            <span className="field-label">Category</span>
            <select value={post.category} onChange={(e) => patch({ category: e.target.value, type: e.target.value })}>
              {BLOG_CATEGORIES.map((category) => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Author name <em>(customise)</em></span>
            <input
              type="text"
              value={post.author}
              maxLength={BLOG_LIMITS.author.max}
              onChange={(e) => patch({ author: e.target.value })}
              placeholder="Urvashi Saini"
            />
            <span className="field-hint">Blog par isi naam se "Written by" dikhega.</span>
          </label>
        </div>

        <div className="field field-full" style={{ marginTop: ".8rem" }}>
          <div className="field-label-row">
            <span className="field-label">
              Tags <em>max {BLOG_LIMITS.tags.max} · AI se bhi bana sakte hain</em>
            </span>
            <AiButton field="tags" busy={busy} onClick={generateField} />
          </div>
          <TagList value={post.tags} onChange={(tags) => patch({ tags })} />
          <span className="field-hint">
            {(post.tags || []).length}/{BLOG_LIMITS.tags.max} tags · chhote lowercase labels, jaise <code>portfolio</code>, <code>html</code>.
          </span>
        </div>
      </section>

      {/* ---------- Featured image ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>Featured image</h2></div>
        <ImageUploadField
          label="Upload from computer ya direct image URL paste karein"
          value={post.cover}
          onChange={(url) => patch({ cover: url, coverImageUrl: url })}
          maxWidth={1200}
        />
      </section>

      {/* ---------- Content ---------- */}
      <section className="content-card">
        <div className="content-card-head">
          <h2>Blog content</h2>
          <span className="source-badge saved">{words} words · {readingTime}</span>
        </div>

        <div className="content-toolbar">
          <label className="field field-inline">
            <span className="field-label">Blog font size</span>
            <select
              value={post.fontSize || DEFAULT_BLOG_FONT_SIZE}
              onChange={(e) => patch({ fontSize: e.target.value })}
            >
              {BLOG_FONT_SIZES.map((size) => (
                <option key={size.value} value={size.value}>{size.label}</option>
              ))}
            </select>
          </label>
          <button type="button" className="btn-primary" onClick={generateFull} disabled={!!busy}>
            {busy === "full" ? "Generating…" : "✨ Generate full blog with AI"}
          </button>
          <AiButton field="content" busy={busy} onClick={generateField} label="✨ AI content" />
        </div>

        <textarea
          rows={18}
          value={post.content}
          maxLength={BLOG_LIMITS.content.maxChars}
          onChange={(e) => patch({ content: e.target.value })}
          placeholder={"Intro…\n\n## Main heading\n\nShort paragraph.\n\n- point\n- point\n\n![image alt](https://image-url)\n\n## Conclusion"}
          className="blog-content-input"
          style={{ fontSize: `${post.fontSize || DEFAULT_BLOG_FONT_SIZE}px` }}
        />

        <span className="field-hint">
          {chars.toLocaleString()}/{BLOG_LIMITS.content.maxChars.toLocaleString()} characters · {words}/{BLOG_LIMITS.content.maxWords.toLocaleString()} words · min {BLOG_LIMITS.content.minChars} characters publish ke liye.
        </span>
        <p className="content-hint">
          Markdown: <code>## heading</code>, <code>### sub-heading</code>, <code>- bullet</code>, <code>**bold**</code>,{" "}
          <code>[link](https://…)</code>, image URL se <code>![alt](https://image-url)</code>. H1 (title) content ke andar na likhein.
        </p>
      </section>

      {/* ---------- SEO ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>SEO</h2></div>

        <label className="field field-full">
          <span className="field-label">Meta title <em>max {BLOG_LIMITS.metaTitle.max} characters</em></span>
          <div className="field-row">
            <input
              type="text"
              value={post.metaTitle}
              maxLength={BLOG_LIMITS.metaTitle.max}
              onChange={(e) => patch({ metaTitle: e.target.value })}
              placeholder={`${post.title || "Blog title"} | ${post.author || "Author"}`}
            />
            <AiButton field="metaTitle" busy={busy} onClick={generateField} />
          </div>
          <span className="field-hint"><CharCounter value={post.metaTitle} max={BLOG_LIMITS.metaTitle.max} /></span>
        </label>

        <label className="field field-full" style={{ marginTop: ".7rem" }}>
          <span className="field-label">Meta description <em>max {BLOG_LIMITS.metaDescription.max} characters</em></span>
          <div className="field-row">
            <textarea
              rows={2}
              value={post.metaDescription}
              maxLength={BLOG_LIMITS.metaDescription.max}
              onChange={(e) => patch({ metaDescription: e.target.value })}
              placeholder="Google search result mein dikhne wali 1–2 line."
            />
            <AiButton field="metaDescription" busy={busy} onClick={generateField} />
          </div>
          <span className="field-hint">
            <CharCounter value={post.metaDescription} max={BLOG_LIMITS.metaDescription.max} /> · {BLOG_LIMITS.metaDescription.recommendMin}+ characters recommended.
          </span>
        </label>
      </section>

      {/* ---------- FAQs ---------- */}
      <section className="content-card">
        <div className="content-card-head">
          <h2>FAQs</h2>
          <span className="field-hint">{faqCount}/{BLOG_LIMITS.faqs.max}</span>
          <AiButton field="faqs" busy={busy} onClick={generateField} />
        </div>
        <FaqList value={post.faqs} onChange={(faqs) => patch({ faqs })} />
        <span className="field-hint">
          Max {BLOG_LIMITS.faqs.max} FAQs · question max {BLOG_LIMITS.faqs.questionMax} characters · answer max {BLOG_LIMITS.faqs.answerMax} characters.
        </span>
      </section>

      {aiError && <p className="status-err">{aiError}</p>}
      {aiNote && <p className="status-ok">{aiNote}</p>}

      {/* ---------- Actions ---------- */}
      <div className="content-actions blog-editor-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn-ghost" onClick={onSaveDraft} disabled={!canSave || saving}>
          {saving === "draft" ? "Saving…" : post.status === "Published" ? "Save changes" : "Save Draft"}
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onPublish?.()}
          disabled={!canSave || saving || !validation.ok}
          title={validation.ok ? "Publish blog" : "Publish se pehle neeche wali errors theek karein"}
        >
          {saving === "publish" ? "Publishing…" : "Publish"}
        </button>
        {onDelete && (
          <button type="button" className="btn-ghost danger" onClick={onDelete} disabled={!canSave || saving}>Delete</button>
        )}
        {status && <span className={status.type === "ok" ? "status-ok" : "status-err"}>{status.text}</span>}
      </div>

      {!validation.ok && (
        <div className="publish-warning">
          <strong>Publish se pehle:</strong>
          <ul>
            {validation.list.map((message) => <li key={message}>{message}</li>)}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------------- small list editors ---------------- */

function TagList({ value, onChange }) {
  const [draft, setDraft] = useState("");
  const tags = value || [];
  const maxed = tags.length >= BLOG_LIMITS.tags.max;

  function add() {
    const tag = draft.trim().toLowerCase().replace(/\s+/g, " ").slice(0, BLOG_LIMITS.tags.itemMax);
    if (!tag || tags.includes(tag) || maxed) { setDraft(""); return; }
    onChange([...tags, tag]);
    setDraft("");
  }

  return (
    <div className="tag-list">
      <div className="tag-chips">
        {tags.map((tag, index) => (
          <span key={`${tag}-${index}`} className="tag-chip">
            {tag}
            <button type="button" onClick={() => onChange(tags.filter((_, i) => i !== index))} aria-label="Remove tag">×</button>
          </span>
        ))}
      </div>
      <div className="field-row">
        <input
          type="text"
          value={draft}
          maxLength={BLOG_LIMITS.tags.itemMax}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); add(); }
          }}
          placeholder={maxed ? "Tag limit puri ho gayi" : "portfolio, html, css…"}
          disabled={maxed}
        />
        <button type="button" className="btn-ghost btn-tiny" onClick={add} disabled={maxed}>Add</button>
      </div>
    </div>
  );
}

function FaqList({ value, onChange }) {
  const items = value || [];
  const maxed = items.length >= BLOG_LIMITS.faqs.max;

  function setAt(index, key, nextValue) {
    const next = items.slice();
    next[index] = { ...next[index], [key]: nextValue };
    onChange(next);
  }

  return (
    <div className="list-editor">
      {items.length === 0 && <div className="empty-state">Koi FAQ nahi. AI se banwayein ya khud add karein.</div>}
      {items.map((faq, index) => (
        <div className="repeater-item" key={index}>
          <div className="field">
            <span className="field-label">Question</span>
            <input
              type="text"
              value={faq.question}
              maxLength={BLOG_LIMITS.faqs.questionMax}
              onChange={(e) => setAt(index, "question", e.target.value)}
              placeholder="What should a beginner put on a portfolio?"
            />
          </div>
          <div className="field" style={{ marginTop: ".4rem" }}>
            <span className="field-label">Answer</span>
            <textarea
              rows={3}
              value={faq.answer}
              maxLength={BLOG_LIMITS.faqs.answerMax}
              onChange={(e) => setAt(index, "answer", e.target.value)}
              placeholder="2–4 short lines ka jawab."
            />
          </div>
          <button
            type="button"
            className="icon-btn danger"
            style={{ marginTop: ".4rem" }}
            onClick={() => onChange(items.filter((_, i) => i !== index))}
            title="Remove FAQ"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn-ghost btn-add"
        onClick={() => onChange([...items, { question: "", answer: "" }])}
        disabled={maxed}
      >
        + Add FAQ
      </button>
    </div>
  );
}
