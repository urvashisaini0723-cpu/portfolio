import BlogCard from "../components/BlogCard.jsx";
import { useBlogPosts } from "../hooks/useBlogPosts.js";

export default function Blog() {
  const { posts, loading } = useBlogPosts();

  return (
    <main className="mx-auto max-w-6xl px-6 py-24">
      {/* Blog page section title */}
      <header className="mb-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-(--color-ink)">Blog</h1>
      </header>
      {loading && posts.length === 0 ? <p className="font-body text-(--color-ink)/60">Loading…</p> : <BlogCard posts={posts} />}
    </main>
  );
}
