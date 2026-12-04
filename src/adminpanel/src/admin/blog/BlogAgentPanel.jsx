import { useState } from "react";
import { blogAgentRequest, agentContext } from "../../lib/blogAgentClient.js";
import {
  AGENT_BUTTONS,
  AI_RULES,
  PART2_FIELDS_YOU_FILL,
  AI_FIELDS_DETAIL,
  FIELDS,
  IMAGE_RULES,
  STATUS_INFO,
  HIDE_FROM_GOOGLE,
  CHECKLIST_BEFORE_PUBLISHING,
  FINAL_NOTES,
} from "./fieldsGuide.js";
import { BLOG_CATEGORIES, BLOG_LANGUAGES, slugify } from "../../../../data/blog.js";
import { runBlogChecklist } from "../../../../data/blogSeoChecks.js";

/**
 * Blog Agent — Part 2 inputs + Part 5 AI rules + Part 3/3B agent buttons.
 * AI ka likha final nahi hota; har field editable + Regenerate hai.
 * AI always saves as Draft; never publishes; never ticks Facts Checked.
 */
export default function BlogAgentPanel({ post, onPatch, publishedBlogs = [], existingTags = [], authorName }) {
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(null);
  const [outline, setOutline] = useState(null); // {headings, outline, titleOptions, intro}
  const [check, setCheck] = useState(null); // local Check My Blog result

  function patch(fields) {
    onPatch?.(fields);
  }

  async function callAgent(action, extra = {}, { apply } = {}) {
    setBusy(action + (extra.field || ""));
    setMessage(null);
    const ctx = agentContext(post, {
      allowedCategories: BLOG_CATEGORIES,
      publishedBlogs: publishedBlogs.map((b) => ({
        title: b.title, slug: b.slug || b.id, url: `/blog/${b.slug || b.id}`,
        excerpt: b.excerpt || b.desc || "", category: b.category || b.type || "",
      })),
      existingTags,
      authorName: authorName || post.author || "",
      ...extra,
    });
    const res = await blogAgentRequest(action, ctx);
    setBusy("");
    if (!res.ok) {
      setMessage({ type: "err", text: res.error });
      return null;
    }
    if (apply) apply(res.data);
    return res.data;
  }

  /* ---------------- Part-5 buttons ---------------- */

  async function generateOutline() {
    const data = await callAgent("generate-outline");
    if (data) {
      const headings = data.headings || (data.outline || []).map((o) => o.h2).filter(Boolean) || [];
      setOutline({ ...data, headings });
      setMessage({ type: "ok", text: "Outline ready. Review/edit karein, approve karein, phir Write Full Blog dabayein." });
    }
  }

  async function writeFullBlog() {
    const approved = outline?.headings?.length ? { ...outline } : null;
    const data = await callAgent("write-full-blog", { approvedOutline: approved, outline: approved }, {
      apply: (d) => {
        const fields = {};
        if (d.content) fields.content = d.content;
        if (d.title) fields.title = d.title;
        if (Array.isArray(d.factsToCheck)) fields.factsToCheck = d.factsToCheck.map((t) => ({ text: String(t), checked: false }));
        if (Array.isArray(d.faqs)) fields.faqs = d.faqs.map((f) => ({ question: f.question || f.q || "", answer: f.answer || f.a || "" }));
        if (Array.isArray(d.internalLinks)) fields.internalLinks = d.internalLinks.filter((l) => l && l.url);
        // SAFETY: AI ka output hamesha Draft; Facts Checked kabhi auto-tick nahi.
        fields.status = post.status === "Published" ? post.status : "Draft";
        fields.factsChecked = post.factsChecked === true; // keep writer's own tick only
        patch(fields);
      },
    });
    if (data) setMessage({ type: "ok", text: "Full blog draft likha gaya. Sab check karein — Facts to Check tick karein, phir publish." });
  }

  async function fillSeoFields() {
    const data = await callAgent("fill-seo-fields", {}, {
      apply: (d) => {
        const fields = {};
        if (d.title) fields.title = d.title;
        if (d.slug) fields.slug = slugify(d.slug);
        if (d.metaTitle) fields.metaTitle = d.metaTitle;
        if (d.metaDescription) fields.metaDescription = d.metaDescription;
        if (d.excerpt) fields.excerpt = d.excerpt;
        if (Array.isArray(d.tags)) fields.tags = d.tags;
        if (d.coverAlt) fields.coverAlt = d.coverAlt;
        if (Array.isArray(d.faqs)) fields.faqs = d.faqs.map((f) => ({ question: f.question || f.q || "", answer: f.answer || f.a || "" }));
        if (Array.isArray(d.factsToCheck)) fields.factsToCheck = d.factsToCheck.map((t) => ({ text: String(t), checked: false }));
        patch(fields);
      },
    });
    if (data) setMessage({ type: "ok", text: "SEO fields filled. Check karein + counters dekhein." });
  }

  async function regenerate(field) {
    const current = field === "content" ? post.content
      : field === "faqs" ? post.faqs
      : field === "tags" ? post.tags
      : field === "internalLinks" ? post.internalLinks
      : field === "factsToCheck" ? post.factsToCheck.map((f) => f.text)
      : field === "experienceNotes" ? post.experienceNotes
      : post[field];
    const data = await callAgent("regenerate-field", { field, currentValue: current });
    if (data == null) return;
    const value = data.value !== undefined ? data.value : data;
    const key = field === "headings" ? null : field;
    if (!key) { setMessage({ type: "ok", text: "Headings regenerate ho gaye." }); return; }
    if (key === "slug") patch({ slug: slugify(String(value)) });
    else if (key === "factsToCheck") patch({ factsToCheck: (Array.isArray(value) ? value : [value]).map((t) => ({ text: typeof t === "string" ? t : t.text, checked: false })) });
    else if (key === "faqs") patch({ faqs: (Array.isArray(value) ? value : []).map((f) => ({ question: f.question || f.q || "", answer: f.answer || f.a || "" })) });
    else if (key === "internalLinks") patch({ internalLinks: (Array.isArray(value) ? value : []).filter((l) => l && l.url) });
    else if (key === "tags" || key === "experienceNotes") patch({ [key]: Array.isArray(value) ? value.map(String) : [String(value)] });
    else patch({ [key]: typeof value === "string" ? value : JSON.stringify(value) });
  }

  function checkMyBlog() {
    const result = runBlogChecklist(post, {
      publishedSlugs: publishedBlogs.map((b) => b.slug || b.id),
      selfSlug: post.slug,
    });
    setCheck(result);
    setMessage({
      type: result.canPublish ? "ok" : "err",
      text: `Check My Blog: score ${result.score}/100 · ${result.checks.filter((c) => !c.ok).length} cheezon par dhyan daalein.`,
    });
  }

  /* ---------------- render ---------------- */

  return (
    <section className="content-card blog-agent">
      <div className="content-card-head">
        <h2>🤖 Blog Agent</h2>
        <span className="source-badge saved">AI hamesha Draft banata hai · kabhi publish nahi karta</span>
      </div>
      <p className="content-hint">
        Admin panel mein khud blog likhein, ya AI Blog Agent se draft banwayein, phir check karke publish karein.
        AI ka likha final nahi hota — <strong>har field editable + Regenerate</strong> hai, aur <strong>har fact check</strong> karna hota hai.
      </p>

      {/* Part 2: fields YOU fill */}
      <div className="agent-block">
        <h3>Part 2 · Fields you fill (AI ko ye batao)</h3>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">1. Focus Keyword * <em>({PART2_FIELDS_YOU_FILL.focusKeyword.size})</em></span>
            <input type="text" value={post.focusKeyword} onChange={(e) => patch({ focusKeyword: e.target.value })} placeholder="how to make portfolio website" />
            <span className="field-hint">{PART2_FIELDS_YOU_FILL.focusKeyword.what} Ek keyword per blog; do blogs mein same keyword nahi.</span>
          </label>

          <label className="field">
            <span className="field-label">3. Target Reader * <em>(1 line)</em></span>
            <input type="text" value={post.targetReader} onChange={(e) => patch({ targetReader: e.target.value })} placeholder="Beginners who know basic HTML and want their first portfolio" />
            <span className="field-hint">{PART2_FIELDS_YOU_FILL.targetReader.what} Not "everyone".</span>
          </label>

          <label className="field">
            <span className="field-label">4. Language</span>
            <select value={post.language} onChange={(e) => patch({ language: e.target.value })}>
              {BLOG_LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <span className="field-hint">One language per blog. Don't mix two languages.</span>
          </label>

          <label className="field">
            <span className="field-label">10. Category * <em>(exactly 1)</em></span>
            <select value={post.category} onChange={(e) => patch({ category: e.target.value })}>
              {BLOG_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
        </div>

        {/* 2. My Experience Notes (3-5, required, true only) */}
        <div className="field field-full" style={{ marginTop: ".6rem" }}>
          <span className="field-label">2. My Experience Notes * <em>(3–5 short true points; required)</em></span>
          <span className="field-hint">{PART2_FIELDS_YOU_FILL.experienceNotes.what} Sirf wahi likhein jo sach hai; AI invent nahi karega. Blog mein ≥2 places pe aayega.</span>
          <ExperienceNotes value={post.experienceNotes} onChange={(v) => patch({ experienceNotes: v })} />
        </div>
      </div>

      {/* Part 5: buttons */}
      <div className="agent-block">
        <h3>Part 5 · AI agent buttons</h3>
        <div className="agent-actions">
          <button type="button" className="btn-primary" disabled={!!busy} onClick={generateOutline}>
            {busy === "generate-outline" ? "…" : "✨ Generate Outline"}
          </button>
          <button type="button" className="btn-primary" disabled={!!busy} onClick={writeFullBlog}>
            {busy === "write-full-blog" ? "…" : "📝 Write Full Blog"}
          </button>
          <button type="button" className="btn-ghost" disabled={!!busy} onClick={fillSeoFields}>
            {busy === "fill-seo-fields" ? "…" : "🔎 Fill SEO Fields"}
          </button>
          <button type="button" className="btn-ghost" disabled={!!busy} onClick={checkMyBlog}>
            ✅ Check My Blog
          </button>
        </div>
        <p className="field-hint">
          {AGENT_BUTTONS.map((b) => `${b.label}: ${b.what}`).join(" · ")}
        </p>
        {message && <p className={message.type === "ok" ? "status-ok" : "status-err"} style={{ marginTop: ".5rem" }}>{message.text}</p>}
      </div>

      {/* Outline (shown first; approve then write) */}
      {outline && (
        <div className="agent-block">
          <h3>Outline (approve karein, phir Write Full Blog)</h3>
          {outline.titleOptions?.length > 0 && (
            <div className="field field-full">
              <span className="field-label">3 Title options (40–65 chars, keyword, no clickbait) — pick one</span>
              <ul className="outline-list">
                {outline.titleOptions.map((t, i) => (
                  <li key={i}>
                    <button type="button" className="btn-ghost btn-tiny" onClick={() => patch({ title: t })}>Use</button> {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ul className="outline-list">
            {(outline.headings || []).map((h, i) => (
              <li key={i}><strong>H2:</strong> {h}</li>
            ))}
          </ul>
          <button type="button" className="btn-ghost btn-tiny" onClick={() => setOutline(null)}>Dismiss outline</button>
        </div>
      )}

      {/* Local Check My Blog results */}
      {check && (
        <div className="agent-block">
          <h3>Check My Blog · {check.score}/100</h3>
          <ul className="seo-list">
            {check.checks.map((c) => (
              <li key={c.id} className={c.ok ? "ok" : "fail"}>
                <span className="seo-dot">{c.ok ? "✓" : "✕"}</span> {c.label}{c.detail ? ` — ${c.detail}` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Regenerate hints for AI fields (field 5-18) */}
      <div className="agent-block">
        <h3>Regenerate per field</h3>
        <p className="field-hint">Har AI field ke saath neeche "↻ Regenerate" button hai. Yahan se bhi kisi field ko regenerate kar sakte hain:</p>
        <div className="agent-actions">
          {["title", "slug", "metaTitle", "metaDescription", "excerpt", "tags", "coverAlt", "content", "faqs", "internalLinks", "factsToCheck"].map((f) => (
            <button key={f} type="button" className="btn-ghost btn-tiny" disabled={!!busy} onClick={() => regenerate(f)}>
              {busy === "regenerate-field" + f ? "…" : `↻ ${f}`}
            </button>
          ))}
        </div>
      </div>

      {/* Rules + guide (Part 4 + Part 5 + checklist + final notes) */}
      <details className="agent-block">
        <summary><strong>Blog Agent Fields Guide (sab rules)</strong> — Part 4 Image Rules + Part 5 AI rules + checklist</summary>

        <h4>Part 1 · All 25 fields</h4>
        <table className="admin-table" style={{ marginBottom: ".8rem" }}>
          <thead><tr><th>#</th><th>Field</th><th>Who fills</th><th>Size</th></tr></thead>
          <tbody>{FIELDS.map((f) => (<tr key={f.n}><td>{f.n}</td><td>{f.field}</td><td>{f.who}</td><td>{f.size}</td></tr>))}</tbody>
        </table>

        <h4>Part 3 · Fields the AI fills (you check) — har field Regenerate + editable</h4>
        {Object.entries(AI_FIELDS_DETAIL).map(([key, d]) => (
          <div key={key} className="guide-field" style={{ margin: ".5rem 0", fontSize: ".85rem" }}>
            <strong>{d.title || key}</strong>
            {d.what && <p className="field-hint" style={{ margin: ".2rem 0" }}>{d.what}</p>}
            {d.size && <p className="field-hint" style={{ margin: ".2rem 0" }}><em>Size: {d.size}</em></p>}
            {(d.rules || []).length > 0 && <ul className="guide-list" style={{ margin: ".2rem 0 .3rem" }}>{d.rules.map((r, i) => <li key={i}>{r}</li>)}</ul>}
            {d.good && <p className="field-hint" style={{ margin: ".15rem 0" }}>Sahi: {d.good}</p>}
            {d.bad && <p className="field-hint" style={{ margin: ".15rem 0" }}>Galat: {d.bad}</p>}
            {(d.options || []).length > 0 && <p className="field-hint">Options: {d.options.join(" / ")}</p>}
          </div>
        ))}

        <h4>Part 3B · Publish controls + automatic fields</h4>
        <p className="field-hint"><strong>19 Status:</strong> Draft ({STATUS_INFO.Draft}) · Scheduled ({STATUS_INFO.Scheduled}) · Published ({STATUS_INFO.Published}). {STATUS_INFO.rule}</p>
        <p className="field-hint"><strong>20 Facts Checked:</strong> writer tick; Publish locked until ticked.</p>
        <p className="field-hint"><strong>21 Hide from Google:</strong> {HIDE_FROM_GOOGLE.what} Default {HIDE_FROM_GOOGLE.default}.</p>
        <p className="field-hint">22 Author · 23 Publish+Updated date · 24 Reading time (words÷200) · 25 Canonical (own link) — automatic.</p>

        <h4>Part 4 · Image rules</h4>
        <ul className="guide-list">
          <li><strong>Two options per image:</strong> {IMAGE_RULES.twoOptions.join(" + ")}.</li>
          <li><strong>Golden rule:</strong> {IMAGE_RULES.golden} ({IMAGE_RULES.why})</li>
          <li>Upload: {IMAGE_RULES.upload.types} {IMAGE_RULES.upload.resize} {IMAGE_RULES.upload.storage}</li>
          <li>Paste link: {IMAGE_RULES.paste.https} {IMAGE_RULES.paste.imageOnly} {IMAGE_RULES.paste.check}</li>
          <li>Careful with linked images: {IMAGE_RULES.paste.careful} {IMAGE_RULES.paste.rights} {IMAGE_RULES.paste.coverTip}</li>
          <li>{IMAGE_RULES.altRequired}</li>
          <li>Cover best size: 1200 × 630 px, under 300 KB.</li>
        </ul>

        <h4>Part 5 · Rules the AI must follow</h4>
        <ul className="guide-list">{AI_RULES.map((r, i) => <li key={i}>{r}</li>)}</ul>

        <h4>Field 19 · Status</h4>
        <p className="field-hint">Draft: {STATUS_INFO.Draft} · Scheduled: {STATUS_INFO.Scheduled} · Published: {STATUS_INFO.Published}. {STATUS_INFO.rule}</p>

        <h4>Part 6 · Checklist before publishing</h4>
        <ul className="guide-list">{CHECKLIST_BEFORE_PUBLISHING.map((c, i) => <li key={i}>{c}</li>)}</ul>

        <h4>Aakhri baat</h4>
        <ul className="guide-list">{FINAL_NOTES.map((n, i) => <li key={i}>{n}</li>)}</ul>
        <p className="field-hint">Poora guide: <code>docs/Blog_Agent_Fields_Guide.docx</code> · <code>docs/Blog_Agent_Fields_Guide.extracted.txt</code></p>
      </details>
    </section>
  );
}

/* ---------------- Experience notes list ---------------- */

function ExperienceNotes({ value, onChange }) {
  const items = value || [];
  function setAt(i, v) { const next = items.slice(); next[i] = v; onChange(next); }
  return (
    <div className="list-editor">
      {items.length === 0 && <div className="empty-state">Nothing added yet.</div>}
      {items.map((note, i) => (
        <div className="list-row" key={i}>
          <span className="list-index">{i + 1}</span>
          <div className="list-row-body">
            <input type="text" value={note} onChange={(e) => setAt(i, e.target.value)} placeholder="My first portfolio took 3 days on plain HTML." />
          </div>
          <div className="list-row-actions">
            <button type="button" className="icon-btn danger" title="Remove" onClick={() => onChange(items.filter((_, idx) => idx !== i))}>✕</button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-ghost btn-add" onClick={() => onChange([...items, ""])}>+ Add point</button>
      <span className="field-hint">3–5 short points. Sirf sach.</span>
    </div>
  );
}
