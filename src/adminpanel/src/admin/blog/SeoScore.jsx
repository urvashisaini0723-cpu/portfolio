import { runBlogChecklist, POST_PUBLISH_CHECKS } from "../../../../data/blogSeoChecks.js";

// Part 6 SEO Score + Part 7 post-publish checklist. Pure render.
export default function SeoScore({ post, publishedSlugs = [] }) {
  const result = runBlogChecklist(post, { publishedSlugs, selfSlug: post.slug });
  const { checks, score, canPublish, wordCount, headingCount } = result;

  return (
    <section className="content-card seo-score">
      <div className="content-card-head">
        <h2>Check My Blog · SEO Score</h2>
        <span className={`source-badge ${score === 100 ? "saved" : score >= 60 ? "dirty" : "default"}`}>
          {score}/100
        </span>
      </div>
      <p className="content-hint">
        Har point green hona chahiye. ({wordCount} words · {headingCount} H2) · {canPublish ? "Ready to publish" : "Publish locked"}
      </p>
      <ul className="seo-list">
        {checks.map((c) => (
          <li key={c.id} className={c.ok ? "ok" : "fail"}>
            <span className="seo-dot" aria-hidden="true">{c.ok ? "✓" : "✕"}</span>
            <span>
              {c.label}
              {c.detail ? ` — ${c.detail}` : ""}
              {c.manual ? " (manually verify)" : ""}
            </span>
          </li>
        ))}
      </ul>

      <details className="post-publish" style={{ marginTop: "1rem" }}>
        <summary>Part 7 · Check your website after publishing (6)</summary>
        <table className="admin-table" style={{ marginTop: ".6rem" }}>
          <thead>
            <tr><th>Check</th><th>How to check</th><th>Should be</th></tr>
          </thead>
          <tbody>
            {POST_PUBLISH_CHECKS.map((c, i) => (
              <tr key={c.id || i}><td>{c.check}</td><td>{c.how}</td><td>{c.should}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="field-hint">One fail → blog Google pe theek se nahi aayega. Sitemap: agar aapka production server <code>sitemap.xml</code> serve karta hai, naye blog ka link add karein; ya site rebuild + redeploy karein.</p>
      </details>
    </section>
  );
}
