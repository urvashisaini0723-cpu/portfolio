import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { BLOG_POSTS } from "../../../../data/content.js";
import {
  BLOG_AUTHOR_DEFAULT,
  BLOG_LIMITS,
  BLOG_SITE_URL,
  DEFAULT_BLOG_FONT_SIZE,
  computeReadingTime,
  countWords,
  emptyBlogPost,
  normalizeBlogPost,
  slugify,
  stripMarkdown,
  validateBlogPost,
} from "../../../../data/blog.js";
import BlogEditor from "../blog/BlogEditor.jsx";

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

const STATIC_BASELINE = (Array.isArray(BLOG_POSTS) ? BLOG_POSTS : []).map((post) => normalizeBlogPost(post));
const DEFAULT_CATEGORY = "Web Development";

function slugRoot(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw)) return raw;
  return slugify(raw);
}

function uniqueSlug(base, taken) {
  const root = (slugRoot(base) || `blog-${Date.now()}`).slice(0, BLOG_LIMITS.slug.max - 4);
  let slug = root;
  let number = 2;
  while (taken.has(slug)) slug = `${root}-${number++}`;
  return slug;
}

function cleanText(value, max = 0) {
  const text = String(value || "").trim();
  return max ? text.slice(0, max) : text;
}

/* ---------------- page ---------------- */

export default function Blog() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [posts, setPosts] = useState([]);
  const [savedContent, setSavedContent] = useState({});
  const [editing, setEditing] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState("");
  const [author, setAuthor] = useState(BLOG_AUTHOR_DEFAULT);

  const canSave = !!supabase && !loadError;

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        if (active) {
          setPosts(STATIC_BASELINE);
          setLoadError("Supabase configured nahi hai.");
          setLoading(false);
        }
        return;
      }
      try {
        const content = await readSiteContent();
        if (!active) return;
        const saved = Array.isArray(content[CONTENT_KEY]) ? content[CONTENT_KEY].map((post) => normalizeBlogPost(post)) : null;
        setPosts(saved && saved.length ? saved : STATIC_BASELINE);
        setSavedContent(content);
      } catch (error) {
        if (!active) return;
        setPosts(STATIC_BASELINE);
        setLoadError(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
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

  const takenSlugs = new Set(posts.filter((post) => post.id !== editing?.id).map((post) => post.slug));
  const existingTags = [...new Set(posts.flatMap((post) => post.tags || []))];
  const validation = editing
    ? validateBlogPost(
        { ...editing, slug: editing.slug || slugify(editing.title), author: editing.author || author },
        { takenSlugs }
      )
    : { ok: false, errors: {}, list: [] };

  function patch(fields) {
    setEditing((previous) => ({ ...previous, ...fields }));
  }

  function startNew() {
    setEditing(normalizeBlogPost({
      ...emptyBlogPost(),
      id: "",
      slug: "",
      author: author || BLOG_AUTHOR_DEFAULT,
      status: "Draft",
      category: DEFAULT_CATEGORY,
      type: DEFAULT_CATEGORY,
      fontSize: DEFAULT_BLOG_FONT_SIZE,
    }));
    setIsNew(true);
    setStatus(null);
  }

  function startEdit(post) {
    setEditing(normalizeBlogPost(post));
    setIsNew(false);
    setStatus(null);
  }

  function autoFinalize(post, { publishing }) {
    const title = cleanText(post.title);
    const content = post.content || "";
    const slug = uniqueSlug(post.slug || title, takenSlugs);
    const now = new Date().toISOString();
    const plainText = stripMarkdown(content).trim();
    const excerpt = cleanText(post.excerpt, 200) || plainText.slice(0, 180);

    return normalizeBlogPost({
      ...post,
      id: post.id || slug,
      slug,
      title,
      metaTitle: cleanText(post.metaTitle, 60) || title.slice(0, 60),
      metaDescription: cleanText(post.metaDescription, 160) || plainText.slice(0, 155),
      excerpt,
      coverAlt: cleanText(post.coverAlt) || (title ? `${title} cover` : ""),
      tags: [...new Set((post.tags || []).map((tag) => cleanText(tag, 30)).filter(Boolean))].slice(0, 8),
      faqs: (post.faqs || [])
        .map((faq) => ({ question: cleanText(faq?.question, 200), answer: cleanText(faq?.answer, 1000) }))
        .filter((faq) => faq.question || faq.answer)
        .slice(0, 8),
      fontSize: post.fontSize || DEFAULT_BLOG_FONT_SIZE,
      author: cleanText(post.author, 60) || author || BLOG_AUTHOR_DEFAULT,
      readingTime: computeReadingTime(content),
      canonicalUrl: `${BLOG_SITE_URL}/blog/${slug}`,
      updatedAt: now,
      publishedAt: publishing ? (post.publishedAt || now) : post.publishedAt,
      status: publishing ? "Published" : post.status === "Published" ? "Published" : "Draft",
    });
  }

  async function saveDraft() {
    if (!editing || !canSave) return;
    setSaving("draft");
    setStatus(null);
    try {
      const finalized = autoFinalize(editing, { publishing: false });
      const list = upsert(posts, finalized);
      await persist(list);
      setEditing(finalized);
      setIsNew(false);
      setStatus({
        type: "ok",
        text: finalized.status === "Published" ? "Changes saved ✓" : "Draft saved ✓",
      });
    } catch (error) {
      setStatus({ type: "err", text: error.message });
    } finally {
      setSaving("");
    }
  }

  async function publish() {
    if (!editing || !canSave) return;
    setStatus(null);

    const check = validateBlogPost(
      { ...editing, slug: editing.slug || slugify(editing.title), author: editing.author || author },
      { takenSlugs }
    );
    if (!check.ok) {
      setStatus({ type: "err", text: check.list.join(" ") });
      return;
    }

    setSaving("publish");
    try {
      const finalized = autoFinalize(editing, { publishing: true });
      const list = upsert(posts, finalized);
      await persist(list);
      setEditing(finalized);
      setIsNew(false);
      setStatus({ type: "ok", text: "Published ✓ live site updated." });
    } catch (error) {
      setStatus({ type: "err", text: error.message });
    } finally {
      setSaving("");
    }
  }

  async function removePost(post) {
    if (!canSave) return;
    if (!window.confirm(`Delete "${post.title || post.slug}"?`)) return;
    try {
      const list = posts.filter((item) => item.id !== post.id);
      await persist(list);
      if (editing?.id === post.id) setEditing(null);
    } catch (error) {
      setStatus({ type: "err", text: error.message });
    }
  }

  /* ---------------- render ---------------- */

  if (loading) return <div className="admin-page">Loading…</div>;

  return (
    <div className="admin-page admin-page-wide">
      <div className="admin-page-head">
        <div>
          <h1>Blog</h1>
          <p>Naya blog likhein, AI (Groq) se draft banwayein, image upload ya URL se lagayein, phir Publish ya Save Draft karein.</p>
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
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Slug</th>
                  <th>Status</th>
                  <th>Category</th>
                  <th>Words</th>
                  <th>Updated</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {posts.length === 0 && (
                  <tr><td colSpan={7} className="empty-state">Koi blog nahi. "+ New Blog" dabayein.</td></tr>
                )}
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <strong>{post.title || "(untitled)"}</strong>
                      {post.cover && (
                        <div className="blog-thumb">
                          <img src={post.cover} alt="" onError={(event) => { event.currentTarget.style.display = "none"; }} />
                        </div>
                      )}
                    </td>
                    <td><code>/blog/{post.slug}</code></td>
                    <td><span className={`source-badge ${post.status === "Published" ? "saved" : "dirty"}`}>{post.status}</span></td>
                    <td>{post.category}</td>
                    <td>{countWords(post.content) || "—"}</td>
                    <td>{post.updatedAt ? new Date(post.updatedAt).toLocaleDateString("en-GB") : post.date || "—"}</td>
                    <td className="list-row-actions">
                      <button type="button" className="btn-ghost btn-tiny" onClick={() => startEdit(post)}>Edit</button>
                      <button type="button" className="btn-ghost btn-tiny danger" onClick={() => removePost(post)} disabled={!canSave}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="admin-hint">
            Public blog page in posts ko Supabase se automatically padhta hai. Draft posts sirf admin panel mein dikhte hain.
          </p>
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
            existingTags={existingTags}
            validation={validation}
            status={status}
          />
        </>
      )}
    </div>
  );
}

function upsert(list, post) {
  const copy = list.slice();
  const index = copy.findIndex((item) => item.id === post.id);
  const clean = { ...post };
  delete clean._wordCount;
  if (index === -1) copy.unshift(clean);
  else copy[index] = clean;
  return copy;
}
