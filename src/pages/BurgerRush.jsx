import blogsJson from "../data/blogs.json";
import { normalizeBlogPost } from "../data/blog.js";

const rawPost = (Array.isArray(blogsJson) ? blogsJson : []).find(
  (p) => p.id === "burger-rush-blog" || p.slug === "burger-rush-blog"
);
const post = rawPost ? normalizeBlogPost(rawPost) : null;

export default function BurgerRush() {
  if (!post) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-24">
        <h1 className="font-display text-4xl font-extrabold">Blog post not found</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-24">
      <a
        href="/blog"
        className="inline-block mb-8 font-body text-sm text-(--color-accent-deep) hover:underline"
      >
        ← Back to blog
      </a>

      {/* Cover page — first screen of the blog */}
      <img
        src={post.cover}
        alt={`${post.title} cover`}
        className="w-full h-auto object-contain rounded-md mb-8 bg-(--color-accent-soft)"
        loading="lazy"
      />

      <span className="inline-block mb-4 rounded-full bg-(--color-accent-soft) px-4 py-1 font-body text-xs uppercase tracking-wide text-(--color-accent-deep)">
        {post.type}
      </span>
      <h1 className="font-display mb-6 text-5xl font-extrabold tracking-tight text-(--color-canvas)">
        {post.title}
      </h1>
      <p className="mb-8 font-body text-(--color-ink)/75 text-lg leading-relaxed">
        {post.desc}
      </p>

      {/* Meta info */}
      <div className="mb-12 p-6 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30">
        <p className="mb-2 font-body text-sm text-(--color-ink)/70 uppercase tracking-wider">
          Built with
        </p>
        <p className="font-body text-(--color-ink)">{post.builtWith}</p>
        <p className="mt-2 font-body text-sm text-(--color-ink)/70">
          {post.date}
        </p>
      </div>

      {/* Goal */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          Goal
        </h2>
        <p className="font-body text-(--color-ink)/80 leading-relaxed">
          {post.goal}
        </p>
      </section>

      {/* What I Did */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          What I Did
        </h2>
        <ul className="list-disc list-inside font-body text-(--color-ink)/80 leading-relaxed space-y-3">
          {post.instructions.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ul>
      </section>

      {/* Difficulties & How I Solved Them */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          Difficulties &amp; How I Solved Them
        </h2>
        {post.difficulties.map((d, i) => (
          <div key={i} className="mb-6 p-6 rounded-md bg-(--color-accent-soft)/50 border border-(--color-accent-soft)/30">
            <p className="mb-2 font-body text-sm font-semibold text-(--color-ink)">
              <strong>Problem:</strong> {d.problem}
            </p>
            <p className="font-body text-(--color-ink)/80 leading-relaxed">
              <strong>Solution:</strong> {d.solution}
            </p>
          </div>
        ))}
      </section>

      {/* What I Learned */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          What I Learned
        </h2>
        <ul className="list-disc list-inside font-body text-(--color-ink)/80 leading-relaxed space-y-3">
          {post.learnings.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </section>

      {/* Screenshots */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          Game Screenshots
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <img
            src={post.cover}
            alt="Start screen of Burger Rush"
            className="w-full h-auto object-contain rounded-md bg-(--color-accent-soft)"
            loading="lazy"
          />
          <img
            src={post.cover}
            alt="Gameplay: catching ingredients and building the burger"
            className="w-full h-auto object-contain rounded-md bg-(--color-accent-soft)"
            loading="lazy"
          />
        </div>
      </section>

      {/* Links */}
      <section className="mb-12">
        <h2 className="font-display mb-4 text-3xl font-extrabold text-(--color-canvas)">
          Links
        </h2>
        <div className="flex flex-col gap-3">
          {post.links.map((link, i) => (
            <a
              key={i}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-(--color-canvas)/40 px-5 py-2.5 font-body text-sm text-(--color-ink) transition hover:bg-(--color-canvas)/10"
            >
              {link.label} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
