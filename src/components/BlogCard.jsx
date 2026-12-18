import { BLOG_PLACEHOLDER_IMAGE, formatDate } from "../data/blog.js";

// `posts` are normalized + already filtered (publicly visible). Sorted latest first.
export default function BlogCard({ posts = [] }) {
  const sorted = [...posts].sort((a, b) => {
    const da = new Date(a.publishedAt || a.date || 0).getTime() || 0;
    const db = new Date(b.publishedAt || b.date || 0).getTime() || 0;
    return db - da;
  });

  return (
    <section id="blog" className="relative bg-(--color-ink) px-6 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="reveal">
          <span className="stamp-rotate inline-block rounded-full border border-(--color-canvas)/40 px-5 py-2 font-body text-sm text-(--color-canvas)">
            latest read
          </span>
          <h2 className="font-display mt-4 text-6xl font-extrabold tracking-tight text-(--color-canvas) sm:text-7xl">
            BLOG
          </h2>
        </div>

        <div className="blog-grid mt-16">
          {sorted.length === 0 && (
            <p className="font-body text-(--color-canvas)/70">No blogs yet.</p>
          )}
          {sorted.map((post) => (
            <a
              key={post.id || post.slug}
              href={`/blog/${post.slug || post.id}`}
              className="blog-card block"
              aria-label={`Open ${post.title}`}
            >
              <img
                className="blog-card__image"
                src={post.cover || BLOG_PLACEHOLDER_IMAGE}
                alt={post.coverAlt || `${post.title} cover`}
                loading="lazy"
                onError={(e) => { e.currentTarget.src = BLOG_PLACEHOLDER_IMAGE; }}
              />
              <div className="blog-card__body">
                {(post.category || post.tag || post.type) && (
                  <span className="blog-card__tag">{post.category || post.tag || post.type}</span>
                )}
                <h3 className="blog-card__title">{post.title}</h3>
                <p className="blog-card__text">{post.excerpt || post.description || post.desc}</p>
                <div className="blog-card__footer">
                  <span className="blog-card__date">{formatDate(post.publishedAt || post.date)}</span>
                  <span className="blog-card__more">Read more →</span>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
