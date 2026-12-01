import { BLOG_POSTS } from "../data/content.js";

export default function BlogCard() {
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
          {BLOG_POSTS.map((post) => (
            <a
              key={post.id}
              href="/burger-rush"
              className="blog-card block"
            >
              {/* Cover page — first screen of the blog */}
              <img
                className="blog-card__image"
                src={post.cover}
                alt={`${post.title} cover`}
                loading="lazy"
              />
              <div className="blog-card__body">
                <span className="blog-card__tag">{post.type}</span>
                <h3 className="blog-card__title">{post.title}</h3>
                <p className="blog-card__text">{post.desc}</p>

                {/* Goal */}
                <div className="mt-6">
                  <h4 className="font-body text-sm font-semibold text-(--color-ink) mb-2">
                    Goal
                  </h4>
                  <p className="font-body text-(--color-ink)/80 text-sm leading-relaxed">
                    {post.goal}
                  </p>
                </div>

                {/* Instructions */}
                <div className="mt-6">
                  <h4 className="font-body text-sm font-semibold text-(--color-ink) mb-2">
                    What I Did
                  </h4>
                  <ul className="list-disc list-inside font-body text-(--color-ink)/80 text-sm leading-relaxed space-y-1">
                    {post.instructions.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ul>
                </div>

                {/* Difficulties & solutions */}
                <div className="mt-6">
                  <h4 className="font-body text-sm font-semibold text-(--color-ink) mb-2">
                    Difficulties &amp; How I Solved Them
                  </h4>
                  <ul className="font-body text-(--color-ink)/80 text-sm leading-relaxed space-y-3">
                    {post.difficulties.map((d, i) => (
                      <li key={i} className="pl-2 border-l-2 border-l-(--color-accent-soft)">
                        <p className="mb-1"><strong>Problem:</strong> {d.problem}</p>
                        <p><strong>Solution:</strong> {d.solution}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* What I learned */}
                <div className="mt-6">
                  <h4 className="font-body text-sm font-semibold text-(--color-ink) mb-2">
                    What I Learned
                  </h4>
                  <ul className="list-disc list-inside font-body text-(--color-ink)/80 text-sm leading-relaxed space-y-1">
                    {post.learnings.map((l, i) => (
                      <li key={i}>{l}</li>
                    ))}
                  </ul>
                </div>

                {/* Built with */}
                <div className="mt-6 pt-4 border-t border-(--color-canvas)/20">
                  <p className="font-body text-xs text-(--color-ink)/60 uppercase tracking-wider">
                    Built with: {post.builtWith}
                  </p>
                </div>

                {/* Links footer */}
                <div className="blog-card__footer mt-6">
                  <span className="blog-card__date">{post.date}</span>
                  <div className="flex gap-3">
                    {post.links.map((link, i) => (
                      <a
                        key={i}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="blog-card__more inline-flex items-center gap-1"
                      >
                        {link.label} <span aria-hidden="true">↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
