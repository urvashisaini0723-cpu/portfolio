import { useParams, Link } from "react-router-dom";
import { useEffect } from "react";
import { useBlogPosts } from "../hooks/useBlogPosts.js";
import BlogContent from "../components/BlogContent.jsx";
import { applySeo, absoluteUrl } from "../lib/blogSeo.js";
import { BLOG_PLACEHOLDER_IMAGE, BLOG_SITE_URL } from "../data/blog.js";

export default function BlogDetail() {
  const { id } = useParams();
  const { posts, loading } = useBlogPosts();
  const post = posts.find((p) => p.slug === id || p.id === id);

  // Per-page SEO: title, meta description, canonical (own link), OG, noindex,
  // JSON-LD BlogPosting. (Guide Part 7.)
  useEffect(() => {
    if (!post) return;
    const canonical = post.canonicalUrl || `${BLOG_SITE_URL}/blog/${post.slug || post.id}`;
    const image = absoluteUrl(post.cover || BLOG_PLACEHOLDER_IMAGE);
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.metaDescription || post.excerpt || post.desc || "",
      image,
      author: { "@type": "Person", name: post.author || "" },
      datePublished: post.publishedAt || undefined,
      dateModified: post.updatedAt || post.publishedAt || undefined,
      mainEntityOfPage: canonical,
      url: canonical,
    };
    return applySeo({
      title: post.metaTitle || post.title,
      description: post.metaDescription || post.excerpt || post.desc || "",
      canonical,
      image,
      noindex: post.hideFromGoogle,
      jsonLd,
    });
  }, [post]);

  if (loading && !post) {
    return <main className="mx-auto max-w-6xl px-6 py-24"><p className="font-body">Loading…</p></main>;
  }

  if (!post) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-24">
        <h1 className="font-display text-4xl font-extrabold">Blog post not found</h1>
        <Link to="/blog" className="inline-block mt-6 font-body text-sm text-(--color-accent-deep) hover:underline">← Back to blog</Link>
      </main>
    );
  }

  const hasNewContent = !!(post.content && post.content.trim());
  const hasLegacy = post.goal || (post.instructions || []).length || (post.difficulties || []).length || (post.learnings || []).length;

  return (
    <main className="mx-auto max-w-4xl px-6 py-24">
      <Link to="/blog" className="inline-block mb-8 font-body text-sm text-(--color-accent-deep) hover:underline">← Back to blog</Link>

      <img
        src={post.cover || BLOG_PLACEHOLDER_IMAGE}
        alt={post.coverAlt || `${post.title} cover`}
        className="w-full h-auto object-contain rounded-md mb-8 bg-(--color-accent-soft)"
        loading="lazy"
        onError={(e) => { e.currentTarget.src = BLOG_PLACEHOLDER_IMAGE; }}
      />

      <span className="inline-block mb-4 rounded-full bg-(--color-accent-soft) px-4 py-1 font-body text-xs uppercase tracking-wide text-(--color-accent-deep)">
        {post.category || post.type}
      </span>
      <h1 className="font-display mb-4 text-5xl font-extrabold tracking-tight text-(--color-canvas)">{post.title}</h1>

      {/* author + dates + reading time (automatic fields 22-24) */}
      <p className="mb-4 font-body text-sm text-(--color-ink)/60">
        By {post.author || "—"}
        {post.publishedAt ? ` · ${post.publishedAt.slice ? post.publishedAt.slice(0, 10) : post.publishedAt}` : (post.date ? ` · ${post.date}` : "")}
        {post.readingTime ? ` · ${post.readingTime}` : ""}
      </p>

      {/* excerpt */}
      <p className="mb-8 font-body text-(--color-ink)/75 text-lg leading-relaxed">{post.excerpt || post.desc}</p>

      {post.builtWith && (
        <div className="mb-12 p-6 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30">
          <p className="mb-2 font-body text-sm text-(--color-ink)/70 uppercase tracking-wider">Built with</p>
          <p className="font-body text-(--color-ink)">{post.builtWith}</p>
        </div>
      )}

      {/* ---- New-style guide blog ---- */}
      {hasNewContent && <BlogContent markdown={post.content} fontSize={post.fontSize} />}

      {/* tags */}
      {(post.tags || []).length > 0 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {post.tags.map((t, i) => <span key={i} className="rounded-full border border-(--color-canvas)/30 px-3 py-1 font-body text-xs text-(--color-ink)/70">#{t}</span>)}
        </div>
      )}

      {/* FAQs (16) */}
      {(post.faqs || []).length > 0 && (
        <section className="mt-12 mb-12">
          <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">FAQs</h2>
          <div className="space-y-4">
            {post.faqs.map((f, i) => (
              <div key={i} className="p-5 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30">
                <p className="mb-2 font-body font-semibold text-(--color-ink)">Q: {f.question}</p>
                <p className="font-body text-(--color-ink)/80 leading-relaxed">A: {f.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Internal links (17) */}
      {(post.internalLinks || []).length > 0 && (
        <section className="mt-12 mb-12">
          <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">Related</h2>
          <div className="flex flex-col gap-3">
            {post.internalLinks.map((l, i) => (
              <a key={i} href={l.url} className="inline-flex items-center gap-2 rounded-full border border-(--color-canvas)/40 px-5 py-2.5 font-body text-sm text-(--color-ink) transition hover:bg-(--color-canvas)/10">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* ---- Legacy guide/project-style rendering ---- */}
      {hasLegacy && !hasNewContent && (
        <>
          {post.goal && (
            <section className="mb-12"><h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">Goal</h2><p className="font-body text-(--color-ink)/80 leading-relaxed">{post.goal}</p></section>
          )}
          {(post.instructions || []).length > 0 && (
            <section className="mb-12"><h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">What I Did</h2><ul className="list-disc list-inside font-body text-(--color-ink)/80 leading-relaxed space-y-3">{post.instructions.map((s, i) => <li key={i}>{s}</li>)}</ul></section>
          )}
          {(post.difficulties || []).length > 0 && (
            <section className="mb-12"><h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">Difficulties &amp; How I Solved Them</h2>{post.difficulties.map((d, i) => (<div key={i} className="mb-6 p-6 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30"><p className="mb-2 font-body text-sm font-semibold text-(--color-ink)"><strong>Problem:</strong> {d.problem}</p><p className="font-body text-(--color-ink)/80 leading-relaxed"><strong>Solution:</strong> {d.solution}</p></div>))}</section>
          )}
          {(post.learnings || []).length > 0 && (
            <section className="mb-12"><h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">What I Learned</h2><ul className="list-disc list-inside font-body text-(--color-ink)/80 leading-relaxed space-y-3">{post.learnings.map((l, i) => <li key={i}>{l}</li>)}</ul></section>
          )}
        </>
      )}

      {/* Links */}
      {(post.links || []).length > 0 && (
        <section className="mb-12 mt-12">
          <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">Links</h2>
          <div className="flex flex-col gap-3">
            {post.links.map((link, i) => (
              <a key={i} href={link.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-(--color-canvas)/40 px-5 py-2.5 font-body text-sm text-(--color-ink) transition hover:bg-(--color-canvas)/10">{link.label} <span aria-hidden="true">↗</span></a>
            ))}
          </div>
        </section>
      )}

      {/* short author box at the end (field 22) */}
      <section className="mt-12 p-6 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30">
        <p className="font-body text-sm text-(--color-ink)/70 uppercase tracking-wider mb-1">Written by</p>
        <p className="font-body text-(--color-ink) font-semibold">{post.author || "—"}</p>
      </section>
    </main>
  );
}
