import { BLOG_POSTS } from "../data/content.js";
import { Link } from "react-router-dom";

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
            <Link
              key={post.id}
              to={`/blog/${post.id}`}
              className="blog-card block"
            >
              {/* Cover image */}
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
              </div>
              <div className="blog-card__footer">
                <span className="blog-card__date">{post.date}</span>
                <span className="blog-card__more">Read More ↗</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
