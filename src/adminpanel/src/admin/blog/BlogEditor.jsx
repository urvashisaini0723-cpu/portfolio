import { useState } from "react";
import ImageUploadField from "../components/ImageUploadField.jsx";
import {
  BLOG_CATEGORIES,
  BLOG_STATUSES,
  BLOG_SITE_URL,
  computeReadingTime,
  countWords,
  formatDate,
  slugify,
} from "../../../../data/blog.js";
import { runBlogChecklist } from "../../../../data/blogSeoChecks.js";
import { regenerateBlogField } from "../../lib/regenerateBlogField.js";
import BlogAgentPanel from "./BlogAgentPanel.jsx";

const categories = BLOG_CATEGORIES;

function CharCounter({ value, max, min }) {
  const len = (value || "").length;
  const ok = (min == null || len >= min) && (max == null || len <= max);
  return <span className={`char-counter ${ok ? "ok" : "warn"}`}>{len}{max ? `/${max}` : ""}{min ? ` (min ${min})` : ""}</span>;
}

function RegenerateButton({ field, onClick, busy }) {
  return (
    <button type="button" className="btn-ghost btn-tiny regen" title={`Regenerate ${field} with Blog Agent`} onClick={() => onClick(field)} disabled={!!busy}>
      {busy === field ? "…" : "↻ Regenerate"}
    </button>
  );
}

/**
 * Full blog editor — every field from Blog_Agent_Fields_Guide (Part 1–3B).
 */
export default function BlogEditor({
  post,
  onPatch,
  onCancel,
  onSaveDraft,
  onPublish,
  onDelete,
  saving,
  canSave,
  publishedSlugs = [],
  publishedBlogs = [],
  existingTags = [],
  authorName,
  status,
}) {
  const [regenBusy, setRegenBusy] = useState("");
  const [slugDirty, setSlugDirty] = useState(!!post.slug && post.slug !== slugify(post.title));
  const [regenError, setRegenError] = useState("");

  function patch(fields) { onPatch?.(fields); }

  async function regenerate(field) {
    setRegenBusy(field);
    setRegenError("");
    const res = await regenerateBlogField(field, post, {
      allowedCategories: categories,
      publishedBlogs: publishedBlogs.map((b) => ({ title: b.title, slug: b.slug || b.id, url: `/blog/${b.slug || b.id}`, excerpt: b.excerpt || b.desc || "" })),
      existingTags,
      authorName: authorName || post.author || "",
    });
    setRegenBusy("");
    if (!res.ok) { setRegenError(res.error); return; }
    patch(res.patch);
  }

  const seo = runBlogChecklist(post, { publishedSlugs, selfSlug: post.slug });
  const failedChecks = seo.checks.filter((c) => !c.ok);
  const words = countWords(post.content);
  const readingTime = computeReadingTime(post.content);
  const canonical = `${BLOG_SITE_URL}/blog/${post.slug || slugify(post.title)}`;

  return (
    <div className="blog-editor">
      {/* ---------- Agent ---------- */}
      <BlogAgentPanel post={post} onPatch={patch} publishedBlogs={publishedBlogs} existingTags={existingTags} authorName={authorName || post.author} />

      {/* ---------- Field 5 Title ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>5. Title (H1) <em>40–65 chars · keyword · no clickbait · sirf ek H1</em></h2></div>
        <div className="field field-full">
          <div className="field-row">
            <input type="text" value={post.title} onChange={(e) => {
              const title = e.target.value;
              patch(slugDirty ? { title } : { title, slug: slugify(title) });
            }} placeholder="How to Make a Portfolio Website That Gets You Noticed" />
            <RegenerateButton field="title" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint">Title ke saath <CharCounter value={post.title} min={40} max={65} /></span>
        </div>

        {/* 6. Slug */}
        <div className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">6. Slug <em>3–6 words · a–z, numbers, hyphens · lowercase · keyword · unique · publish hone ke baad mat badlein</em></span>
          <div className="field-row">
            <input type="text" value={post.slug} onChange={(e) => { setSlugDirty(true); patch({ slug: slugify(e.target.value) }); }} placeholder="make-portfolio-website" spellCheck={false} />
            <RegenerateButton field="slug" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint">/blog/{post.slug || "…"} · small words (a, the, of, to, in) hatayein.</span>
        </div>
      </section>

      {/* ---------- Field 8/9/7 meta ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>7. Meta Title · 8. Meta Description · 9. Excerpt</h2></div>

        <div className="field field-full">
          <span className="field-label">7. Meta Title <em>max 60 chars · keyword near start · "Blog Title | Writer Name"</em></span>
          <div className="field-row">
            <input type="text" value={post.metaTitle} onChange={(e) => patch({ metaTitle: e.target.value })} placeholder={`${post.title || "Blog Title"} | ${post.author || "Name"}`} />
            <RegenerateButton field="metaTitle" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint">Live counter <CharCounter value={post.metaTitle} max={60} /></span>
        </div>

        <div className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">8. Meta Description <em>140–160 chars · keyword once · kya milega · unique</em></span>
          <div className="field-row">
            <textarea rows={2} value={post.metaDescription} onChange={(e) => patch({ metaDescription: e.target.value })} />
            <RegenerateButton field="metaDescription" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint">Live counter <CharCounter value={post.metaDescription} min={140} max={160} /></span>
        </div>

        <div className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">9. Excerpt (Short Summary) <em>max 200 chars · blog card pe dikhta hai</em></span>
          <div className="field-row">
            <textarea rows={2} value={post.excerpt} onChange={(e) => patch({ excerpt: e.target.value })} />
            <RegenerateButton field="excerpt" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint"><CharCounter value={post.excerpt} max={200} /></span>
        </div>
      </section>

      {/* ---------- Field 10/11 category + tags ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>10. Category · 11. Tags</h2></div>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">10. Category <em>exactly 1 · fixed list</em></span>
            <select value={post.category} onChange={(e) => patch({ category: e.target.value, type: e.target.value })}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <div className="field">
            <span className="field-label">11. Tags <em>3–6 · lowercase · 1–3 words · reuse</em></span>
            <TagList value={post.tags} onChange={(tags) => patch({ tags })} />
            <RegenerateButton field="tags" onClick={regenerate} busy={regenBusy} />
          </div>
        </div>
      </section>

      {/* ---------- Field 12/13 cover + alt ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>12. Cover Image · 13. Image Alt Text</h2></div>
        <ImageUploadField
          label="12. Cover Image (1200 × 630, under 300 KB · Upload or paste https link · sirf link save hota hai)"
          value={post.cover === "/og-image.jpg" && !post.coverImageUrl ? "" : post.cover}
          onChange={(url) => patch({ cover: url, coverImageUrl: url })}
          maxWidth={1200}
        />
        <div className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">13. Image Alt Text <em>1 short sentence · 5–15 words · describe image · no keyword stuffing · required</em></span>
          <div className="field-row">
            <input type="text" value={post.coverAlt} onChange={(e) => patch({ coverAlt: e.target.value })} placeholder="Laptop screen showing a dark-theme portfolio homepage" />
            <RegenerateButton field="coverAlt" onClick={regenerate} busy={regenBusy} />
          </div>
        </div>
      </section>

      {/* ---------- Field 14/15 content ---------- */}
      <section className="content-card">
        <div className="content-card-head">
          <h2>14. Blog Content · 15. Headings (H2/H3)</h2>
          <span className="source-badge saved">{words} words · {readingTime}</span>
        </div>
        <p className="content-hint">
          Markdown: <code>## H2</code>, <code>### H3</code>. No H1. 800–1500 words. Intro 2–3 lines keyword ke saath. Short paragraphs. Bullets. Experience Notes ≥2 places. Conclusion. Keyword ek H2 mein.
          Images: <code>![alt text](https://…)</code>. 5–8 H2; H3 sirf zaroorat par; H2→H3 order.
        </p>
        <div className="field field-full">
          <div className="field-row field-row-top">
            <textarea rows={18} value={post.content} onChange={(e) => patch({ content: e.target.value })} placeholder={"Intro...\n\n## H2 heading\n\nText...\n\n### H3\n\n- bullet\n- bullet\n\n![alt](https://image-url)\n\n## Conclusion"} />
            <RegenerateButton field="content" onClick={regenerate} busy={regenBusy} />
          </div>
          <span className="field-hint">{words} words (min 800) · {seo.headingCount} H2</span>
        </div>
        {/* insert image inside content helper */}
        <InsertImageInContent onInsert={(md) => patch({ content: `${post.content}${post.content.endsWith("\n") || !post.content ? "" : "\n\n"}${md}` })} />
      </section>

      {/* ---------- Field 16 FAQs ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>16. FAQs <em>3–5 · real questions · 2–4 line answers · match blog</em></h2></div>
        <FaqList value={post.faqs} onChange={(faqs) => patch({ faqs })} />
        <RegenerateButton field="faqs" onClick={regenerate} busy={regenBusy} />
      </section>

      {/* ---------- Field 17 Internal links ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>17. Internal Links <em>2–3 · sirf real published blogs · invented links nahi · ek baar click check</em></h2></div>
        <LinkList value={post.internalLinks} onChange={(internalLinks) => patch({ internalLinks })} suggestions={publishedBlogs} slug={post.slug} />
        <RegenerateButton field="internalLinks" onClick={regenerate} busy={regenBusy} />
      </section>

      {/* ---------- Field 18 Facts to check ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>18. Facts to Check <em>har number/naam/date/fact · ek-ek tick karein · sabse zaroori field</em></h2></div>
        <p className="content-hint">AI confident hokar galat baatein likh sakta hai. Har fact verify karein; galat → fix karein ya delete karein. Is list ke baad hi <strong>Facts Checked</strong> tick ho sakega.</p>
        <FactsList value={post.factsToCheck} onChange={(factsToCheck) => patch({ factsToCheck })} />
        <RegenerateButton field="factsToCheck" onClick={regenerate} busy={regenBusy} />
      </section>

      {/* ---------- Field 19/20/21 + automatic 22-25 ---------- */}
      <section className="content-card">
        <div className="content-card-head"><h2>19–25 · Publish controls + automatic fields</h2></div>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">19. Status</span>
            <select value={post.status} onChange={(e) => patch({ status: e.target.value })}>
              {BLOG_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <span className="field-hint">Draft (default) · Scheduled · Published. <strong>AI ka output hamesha Draft.</strong></span>
          </label>

          {post.status === "Scheduled" && (
            <label className="field">
              <span className="field-label">Scheduled date &amp; time</span>
              <input type="datetime-local" value={post.scheduledFor ? post.scheduledFor.slice(0, 16) : ""} onChange={(e) => patch({ scheduledFor: e.target.value ? new Date(e.target.value).toISOString() : "" })} />
            </label>
          )}

          <label className="field field-checkbox-wrap">
            <span className="field-checkbox">
              <input type="checkbox" checked={post.hideFromGoogle} onChange={(e) => patch({ hideFromGoogle: e.target.checked })} />
              <span>21. Hide from Google (noindex)</span>
            </span>
            <span className="field-hint">Site pe rahega, Google mein nahi. Default off; sirf test posts ke liye on.</span>
          </label>
        </div>

        {/* 20 Facts Checked — publish lock */}
        <label className="field field-checkbox-wrap facts-checked-box" style={{ marginTop: ".8rem" }}>
          <span className="field-checkbox">
            <input type="checkbox" checked={post.factsChecked} onChange={(e) => patch({ factsChecked: e.target.checked })} />
            <span><strong>20. Facts Checked — "Maine saare facts check kar liye hain."</strong></span>
          </span>
          <span className="field-hint">Publish button tab tak locked rahega jab tak ye ticked na ho aur saare SEO checks green na hon.</span>
        </label>

        {/* automatic 22-25 */}
        <div className="auto-fields" style={{ marginTop: ".8rem" }}>
          <div><span className="field-label">22. Author Name</span><code>{post.author || "—"}</code></div>
          <div><span className="field-label">23. Publish Date</span><code>{formatDate(post.publishedAt) || "— (set on publish)"}</code></div>
          <div><span className="field-label">23. Updated Date</span><code>{formatDate(post.updatedAt) || "—"}</code></div>
          <div><span className="field-label">24. Reading Time</span><code>{readingTime}</code></div>
          <div className="field-full"><span className="field-label">25. Canonical URL</span><code>{canonical}</code></div>
        </div>
        <label className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">Author Name <em>(automatic; override allowed)</em></span>
          <input type="text" value={post.author} onChange={(e) => patch({ author: e.target.value })} />
        </label>
      </section>

      {regenError && <p className="status-err">{regenError}</p>}

      {/* ---------- actions ---------- */}
      <div className="content-actions blog-editor-actions">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn-ghost" onClick={onSaveDraft} disabled={!canSave || saving}>{saving === "draft" ? "Saving…" : "Save Draft"}</button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onPublish?.({ force: false })}
          disabled={!canSave || saving || !seo.canPublish}
          title={seo.canPublish ? "Publish checked blog" : "Publish locked — saare checks green + Facts Checked tick karein"}
        >
          {saving === "publish" ? "Publishing…" : "Publish"}
        </button>
        {!seo.canPublish && (
          <button
            type="button"
            className="btn-ghost"
            onClick={() => onPublish?.({ force: true })}
            disabled={!canSave || saving}
            title="Publish current changes even if checklist items are pending"
          >
            {saving === "publish" ? "Publishing…" : "Publish anyway"}
          </button>
        )}
        {onDelete && <button type="button" className="btn-ghost danger" onClick={onDelete} disabled={!canSave || saving}>Delete</button>}
        {status && <span className={status.type === "ok" ? "status-ok" : "status-err"}>{status.text}</span>}
      </div>
      {!seo.canPublish && (
        <div className="field-hint" style={{ marginTop: ".5rem" }}>
          <p style={{ margin: "0 0 .35rem" }}>
            Publish locked. SEO Score {seo.score}/100 — har check green + Facts Checked tick karein. Neeche "Check My Blog · SEO Score" dekhein.
          </p>
          {failedChecks.length > 0 && (
            <ul className="seo-list" style={{ margin: ".35rem 0" }}>
              {failedChecks.map((c) => (
                <li key={c.id} className="fail">
                  <span className="seo-dot" aria-hidden="true">✕</span>
                  <span>{c.label}{c.detail ? ` — ${c.detail}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          <p style={{ margin: ".35rem 0 0" }}>
            Current changes urgently publish karne hain toh <strong>Publish anyway</strong> use karein; pending checks baad mein complete karein.
          </p>
        </div>
      )}
    </div>
  );
}

/* ---------------- small list editors ---------------- */

function TagList({ value, onChange }) {
  const [draft, setDraft] = useState("");
  const tags = value || [];
  function add() {
    const t = draft.trim().toLowerCase().replace(/\s+/g, " ");
    if (!t || tags.includes(t)) { setDraft(""); return; }
    onChange([...tags, t]);
    setDraft("");
  }
  return (
    <div className="tag-list">
      <div className="tag-chips">
        {tags.map((t, i) => (
          <span key={i} className="tag-chip">{t}<button type="button" onClick={() => onChange(tags.filter((_, idx) => idx !== i))} aria-label="Remove">×</button></span>
        ))}
      </div>
      <div className="field-row">
        <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="portfolio, html, css…" />
        <button type="button" className="btn-ghost btn-tiny" onClick={add}>Add</button>
      </div>
    </div>
  );
}

function FaqList({ value, onChange }) {
  const items = value || [];
  function setAt(i, key, v) { const next = items.slice(); next[i] = { ...next[i], [key]: v }; onChange(next); }
  return (
    <div className="list-editor">
      {items.length === 0 && <div className="empty-state">Nothing added yet.</div>}
      {items.map((f, i) => (
        <div className="repeater-item" key={i}>
          <div className="field"><span className="field-label">Question</span><input type="text" value={f.question} onChange={(e) => setAt(i, "question", e.target.value)} /></div>
          <div className="field" style={{ marginTop: ".4rem" }}><span className="field-label">Answer (2–4 lines)</span><textarea rows={2} value={f.answer} onChange={(e) => setAt(i, "answer", e.target.value)} /></div>
          <button type="button" className="icon-btn danger" style={{ marginTop: ".4rem" }} onClick={() => onChange(items.filter((_, idx) => idx !== i))}>✕ Remove</button>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-add" onClick={() => onChange([...items, { question: "", answer: "" }])}>+ Add FAQ</button>
    </div>
  );
}

function LinkList({ value, onChange, suggestions = [], slug }) {
  const items = value || [];
  function setAt(i, key, v) { const next = items.slice(); next[i] = { ...next[i], [key]: v }; onChange(next); }
  const sugg = (suggestions || []).filter((b) => (b.slug || b.id) !== slug);
  return (
    <div className="list-editor">
      {items.length === 0 && <div className="empty-state">Nothing added yet.</div>}
      {items.map((l, i) => (
        <div className="list-row" key={i}>
          <div className="list-row-body form-grid">
            <input type="text" value={l.label} onChange={(e) => setAt(i, "label", e.target.value)} placeholder="Label" />
            <input type="text" value={l.url} onChange={(e) => setAt(i, "url", e.target.value)} placeholder="/blog/another-post" />
          </div>
          <div className="list-row-actions"><button type="button" className="icon-btn danger" onClick={() => onChange(items.filter((_, idx) => idx !== i))}>✕</button></div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-add" onClick={() => onChange([...items, { label: "", url: "" }])}>+ Add internal link</button>
      {sugg.length > 0 && (
        <div className="field-hint">
          Published blogs (internal links sirf inme se): {sugg.map((b) => (
            <button key={b.slug || b.id} type="button" className="btn-ghost btn-tiny" style={{ margin: "2px" }}
              onClick={() => onChange([...items, { label: b.title, url: `/blog/${b.slug || b.id}` }])}>+ {b.title}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function FactsList({ value, onChange }) {
  const items = value || [];
  function setAt(i, key, v) { const next = items.slice(); next[i] = { ...next[i], [key]: v }; onChange(next); }
  const checked = items.filter((f) => f.checked).length;
  return (
    <div className="list-editor">
      <div className="field-hint">{checked}/{items.length} checked</div>
      {items.length === 0 && <div className="empty-state">Koi fact nahi. AI fill kare ya khud add karein.</div>}
      {items.map((f, i) => (
        <div className="list-row facts-row" key={i}>
          <input type="checkbox" checked={f.checked} onChange={(e) => setAt(i, "checked", e.target.checked)} title="Checked — verified true" />
          <div className="list-row-body"><input type="text" value={f.text} onChange={(e) => setAt(i, "text", e.target.value)} /></div>
          <div className="list-row-actions"><button type="button" className="icon-btn danger" title="Wrong fact → delete" onClick={() => onChange(items.filter((_, idx) => idx !== i))}>✕</button></div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-add" onClick={() => onChange([...items, { text: "", checked: false }])}>+ Add fact</button>
    </div>
  );
}

/* Insert an image into the markdown content (upload or paste; only link saved). */
function InsertImageInContent({ onInsert }) {
  const [open, setOpen] = useState(false);
  const [alt, setAlt] = useState("");
  const [url, setUrl] = useState("");
  return (
    <div style={{ marginTop: ".5rem" }}>
      <button type="button" className="btn-ghost btn-tiny" onClick={() => setOpen(!open)}>🖼️ Insert image inside blog</button>
      {open && (
        <div className="repeater-item" style={{ marginTop: ".5rem" }}>
          <p className="field-hint">Content ke andar image add karein: <code>![alt](url)</code>. Sirf link save hoga, image database mein nahi.</p>
          <div className="field-row">
            <input type="text" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Alt text (5–15 words, required)" />
            <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://image-url or /img/..." />
            <button type="button" className="btn-ghost btn-tiny" disabled={!url.trim() || !alt.trim()} onClick={() => { onInsert(`![${alt.trim()}](${url.trim()})`); setAlt(""); setUrl(""); setOpen(false); }}>Insert</button>
          </div>
        </div>
      )}
    </div>
  );
}
