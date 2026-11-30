import { Link } from "react-router-dom";

export default function Blog() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-24">
      <Link to="/" className="text-sm text-(--color-accent-deep) underline">
        ← Back to portfolio
      </Link>
      <h1 className="mt-6 font-display text-4xl font-extrabold">Blog</h1>
      <p className="mt-4 text-(--color-ink)/70">Coming soon.</p>
    </main>
  );
}
EOF