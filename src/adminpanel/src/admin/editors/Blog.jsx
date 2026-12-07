import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { BLOG_POSTS } from "../../../../data/content.js";
import {
  BLOG_AUTHOR_DEFAULT,
  BLOG_SITE_URL,
  computeReadingTime,
  countWords,
  emptyBlogPost,
  normalizeBlogPost,
  slugify,
} from "../../../../data/blog.js";
import { runBlogChecklist } from "../../../../data/blogSeoChecks.js";
import BlogEditor from "../blog/BlogEditor.jsx";
import SeoScore from "../blog/SeoScore.jsx";

const CONTENT_KEY = "BLOG_POSTS";

/* ---------------- Supabase persistence ---------------- */

async function readSiteContent() {
  const { data, error } = await supabase.from("site_content").select("content").eq("id", "main").maybeSingle();
  if (error) throw new Error(error.message);
  return data?.content && typeof data.content === "object" ? data.content : {};
}

async function writeSiteContent(content) {
  const { error } = await supabase.from("site_content").upsert({ id: "main", content, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

/* ---------------- defaults ---------------- */

const STATIC_BASELINE = (Array.isArray(BLOG_POSTS) ? BLOG_POSTS : []).map((p) => normalizeBlogPost(p));

function uniqueSlug(base, taken) {
  let slug = slugify(base) || `blog-${Date.now()}`;
  let n = 2;
  while (taken.has(slug)) slug = `${slugify(base)}-${n++}`;
  return slug;
}

/* ---------------- page ---------------- */

export default function Blog() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [posts, setPosts] = useState([]);
  const [savedContent, setSavedContent] = useState({});
  const [editing, setEditing] = useState(null); // null | {...post}
  const [isNew, setIsNew] = useState(false);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState("");
  const [author, setAuthor] = useState(BLOG_AUTHOR_DEFAULT);

  const canSave = !!supabase && !loadError;

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        if (active) { setPosts(STATIC_BASELINE); setLoadError("Supabase configured nahi hai."); setLoading(false); }
        return;
      }
      try {
        const content = await readSiteContent();
        if (!active) return;
        const saved = Array.isArray(content[CONTENT_KEY]) ? content[CONTENT_KEY].map((p) => normalizeBlogPost(p)) : null;
        // Saved blogs replace baseline; if none saved, show site's static blogs.
        setPosts(saved && saved.length ? saved : STATIC_BASELINE);
        setSavedContent(content);
      } catch (e) {
        if (!active) return;
        setPosts(STATIC_BASELINE);
        setLoadError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    // Author name from session (automatic field 22).
    supabase?.auth.getUser().then(({ data }) => {
      const name = data?.user?.user_metadata?.name || data?.user?.email?.split("@")[0];
      if (name && active) setAuthor(name);
    });
    return () => { active = false; };
  }, []);

  async function persist(list) {
    const next = { ...savedContent, [CONTENT_KEY]: list };
    await writeSiteContent(next);
    setSavedContent(next);
    setPosts(list);
  }

  const takenSlugs = new Set(posts.filter((p) => p.id !== editing?.id).map((p) => p.slug));
  const publishedSlugs = posts.filter((p) => p.status === "Published").map((p) => p.slug);
  const existingTags = [...new Set(posts.flatMap((p) => p.tags || []))];

  function patch(fields) {
    setEditing((prev) => ({ ...prev, ...fields }));
  }

  function startNew() {
    const taken = new Set(posts.map((p) => p.slug));
    const slug = uniqueSlug("new-blog", taken);
    setEditing(normalizeBlogPost({ ...emptyBlogPost(), id: slug, slug, author: author || BLOG_AUTHOR_DEFAULT, status: "Draft", category: "Web Development" }));
    setIsNew(true);
    setStatus(null);
  }

  function startEdit(post) { setEditing(normalizeBlogPost(post)); setIsNew(false); setStatus(null); }

  function autoFinalize(post, { publishing }) {
    const slug = post.slug || uniqueSlug(post.title, takenSlugs);
    const content = post.content || "";
    const now = new Date().toISOString();
    const wordCount = countWords(content);
    return normalizeBlogPost({
      ...post,
      slug,
      id: post.id || slug,
      metaTitle: post.metaTitle || post.title,
      metaDescription: post.metaDescription || post.excerpt || "",
      excerpt: post.excerpt || "",
      readingTime: computeReadingTime(content),
      canonicalUrl: `${BLOG_SITE_URL}/blog/${slug}`,
      updatedAt: now,
      publishedAt: publishing ? (post.publishedAt || now) : post.publishedAt,
      status: publishing ? "Published" : post.status === "Published" ? "Published" : post.status || "Draft",
      author: post.author || author || BLOG_AUTHOR_DEFAULT,
      _wordCount: wordCount,
    });
  }

  async function saveDraft() {
    if (!editing || !canSave) return;
    setSaving("draft"); setStatus(null);
    try {
      const finalized = autoFinalize(editing, { publishing: false });
      finalized.status = editing.status === "Published" ? "Published" : editing.status === "Scheduled" ? "Scheduled" : "Draft";
      delete finalized._wordCount;
      const list = upsert(posts, finalized);
      await persist(list);
      setEditing(finalized);
      setIsNew(false);
      setStatus({ type: "ok", text: "Saved ✓" });
    } catch (e) { setStatus({ type: "err", text: e.message }); }
    finally { setSaving(""); }
  }

  async function publish(options = {}) {
    if (!editing || !canSave) return;
    const force = options === true || options?.force === true;
    const seo = runBlogChecklist(editing, { publishedSlugs, selfSlug: editing.slug });
    if (!force && !seo.canPublish) {
      const failedChecks = seo.checks
        .filter((c) => !c.ok)
        .map((c) => `${c.label}${c.detail ? ` (${c.detail})` : ""}`)
        .join("; ");
      setStatus({
        type: "err",
        text: `Publish locked. Saare SEO checks green karein + Facts Checked tick karein.${failedChecks ? ` Pending: ${failedChecks}` : ""}`,
      });
      return;
    }
    setSaving("publish"); setStatus(null);
    try {
      const finalized = autoFinalize(editing, { publishing: true });
      delete finalized._wordCount;
      const list = upsert(posts, finalized);
      await persist(list);
      setEditing(finalized);
      setIsNew(false);
      setStatus({
        type: "ok",
        text: force && !seo.canPublish
          ? "Published ✓ live site updated. Kuch checklist items abhi pending hain."
          : "Published ✓ live site updated.",
      });
    } catch (e) { setStatus({ type: "err", text: e.message }); }
    finally { setSaving(""); }
  }

  async function removePost(post) {
    if (!canSave) return;
    if (!window.confirm(`Delete "${post.title || post.slug}"?`)) return;
    try {
      const list = posts.filter((p) => p.id !== post.id);
      await persist(list);
      if (editing?.id === post.id) setEditing(null);
    } catch (e) { setStatus({ type: "err", text: e.message }); }
  }

  /* ---------------- render ---------------- */

  if (loading) return <div className="admin-page">Loading…</div>;

  return (
    <div className="admin-page admin-page-wide">
      <div className="admin-page-head">
        <div>
          <h1>Blog</h1>
          <p>Blog page editing + <strong>Blog Agent</strong>. Khud blog daalein, images upload karein, ya AI se draft banwayein. Saved <code>site_content.{CONTENT_KEY}</code> mein (Supabase).</p>
        </div>
        <div className="admin-page-actions">
          {!editing && <button type="button" className="btn-primary" onClick={startNew} disabled={!canSave}>+ New Blog</button>}
        </div>
      </div>

      {loadError && <div className="admin-banner admin-banner-error">Load issue: {loadError}</div>}
      {!supabase && <div className="admin-banner admin-banner-error">Supabase configured nahi hai — saving disabled.</div>}

      {!editing ? (
        <>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>Title</th><th>Slug</th><th>Status</th><th>Category</th><th>Words</th><th>Updated</th><th></th></tr></thead>
              <tbody>
                {posts.length === 0 && <tr><td colSpan={7} className="empty-state">Koi blog nahi. "+ New Blog" dabayein.</td></tr>}
                {posts.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.title || "(untitled)"}</strong>
                      {p.cover && <div className="blog-thumb"><img src={p.cover} alt="" onError={(e) => { e.currentTarget.style.display = "none"; }} /></div>}
                    </td>
                    <td><code>/blog/{p.slug}</code></td>
                    <td><span className={`source-badge ${p.status === "Published" ? "saved" : "dirty"}`}>{p.status}</span></td>
                    <td>{p.category}</td>
                    <td>{countWords(p.content) || "—"}</td>
                    <td>{p.updatedAt ? new Date(p.updatedAt).toLocaleDateString("en-GB") : p.date || "—"}</td>
                    <td className="list-row-actions">
                      <button type="button" className="btn-ghost btn-tiny" onClick={() => startEdit(p)}>Edit</button>
                      <button type="button" className="btn-ghost btn-tiny danger" onClick={() => removePost(p)} disabled={!canSave}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="admin-hint">Canonical base: <code>{BLOG_SITE_URL}</code>. Public Blog page in blogs ko automatically padhta hai (Supabase), fallback site ke defaults.</p>
        </>
      ) : (
        <>
          <button type="button" className="btn-ghost" style={{ marginBottom: "1rem" }} onClick={() => setEditing(null)}>← Back to list</button>
          <h2 style={{ marginTop: 0 }}>{isNew ? "New Blog" : `Edit: ${editing.title || editing.slug}`}</h2>
          <BlogEditor
            post={editing}
            onPatch={patch}
            onCancel={() => setEditing(null)}
            onSaveDraft={saveDraft}
            onPublish={publish}
            onDelete={!isNew ? () => removePost(editing) : null}
            saving={saving}
            canSave={canSave}
            publishedSlugs={publishedSlugs.filter((s) => s !== editing.slug)}
            publishedBlogs={posts.filter((p) => p.status === "Published")}
            existingTags={existingTags}
            authorName={author}
            status={status}
          />
          <SeoScore post={editing} publishedSlugs={publishedSlugs.filter((s) => s !== editing.slug)} />
        </>
      )}
    </div>
  );
}

function upsert(list, post) {
  const copy = list.slice();
  const idx = copy.findIndex((p) => p.id === post.id);
  const clean = { ...post };
  delete clean._wordCount;
  if (idx === -1) copy.unshift(clean);
  else copy[idx] = clean;
  return copy;
}
