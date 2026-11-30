import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NAV_ITEMS } from "../data/content.js";

export default function Header() {
  const [active, setActive] = useState("home");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      let current = "home";
      for (const [id] of NAV_ITEMS) {
        const section = document.getElementById(id);
        if (
          section &&
          section.getBoundingClientRect().top <= window.innerHeight * 0.4
        ) {
          current = id;
        }
      }
      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-(--color-canvas)/20 bg-(--color-accent-deep)/85 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          to="/"
          className="font-display text-xl font-extrabold tracking-tight text-(--color-canvas)"
        >
          urvashi<span className="text-(--color-accent-soft)">*</span>
        </Link>

        <ul className="hidden gap-1 md:flex">
          {NAV_ITEMS.map(([id, label]) => (
            <li key={id}>
              {id === "home" ? (
                <Link
                  to="/"
                  className={`rounded-full px-4 py-2 font-body text-sm transition ${
                    active === id
                      ? "bg-(--color-canvas) text-(--color-accent-deep)"
                      : "text-(--color-canvas)/80 hover:text-(--color-canvas)"
                  }`}
                >
                  {label}
                </Link>
              ) : (
                <a
                  href={`#${id}`}
                  className={`rounded-full px-4 py-2 font-body text-sm transition ${
                    active === id
                      ? "bg-(--color-canvas) text-(--color-accent-deep)"
                      : "text-(--color-canvas)/80 hover:text-(--color-canvas)"
                  }`}
                >
                  {label}
                </a>
              )}
            </li>
          ))}
          <li>
            <Link
              to="/blog"
              className="rounded-full px-4 py-2 font-body text-sm text-(--color-canvas)/80 hover:text-(--color-canvas)"
            >
              Blog
            </Link>
          </li>
        </ul>

        <button
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-full border border-(--color-canvas)/40 md:hidden"
        >
          <span
            className={`h-0.5 w-5 bg-(--color-canvas) transition-transform duration-300 ${
              menuOpen ? "translate-y-2 rotate-45" : ""
            }`}
          />
          <span
            className={`h-0.5 w-5 bg-(--color-canvas) transition-opacity duration-300 ${
              menuOpen ? "opacity-0" : ""
            }`}
          />
          <span
            className={`h-0.5 w-5 bg-(--color-canvas) transition-transform duration-300 ${
              menuOpen ? "-translate-y-2 -rotate-45" : ""
            }`}
          />
        </button>
      </nav>

      {menuOpen && (
        <ul className="border-t border-(--color-canvas)/20 px-6 py-3 md:hidden">
          {NAV_ITEMS.map(([id, label]) => (
            <li key={id}>
              {id === "home" ? (
                <Link
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className={`block py-2 font-body ${
                    active === id
                      ? "text-(--color-canvas)"
                      : "text-(--color-canvas)/70"
                  }`}
                >
                  {label}
                </Link>
              ) : (
                <a
                  href={`#${id}`}
                  onClick={() => setMenuOpen(false)}
                  className={`block py-2 font-body ${
                    active === id
                      ? "text-(--color-canvas)"
                      : "text-(--color-canvas)/70"
                  }`}
                >
                  {label}
                </a>
              )}
            </li>
          ))}
          <li>
            <Link
              to="/blog"
              onClick={() => setMenuOpen(false)}
              className="block py-2 font-body text-(--color-canvas)/70"
            >
              Blog
            </Link>
          </li>
        </ul>
      )}
    </header>
  );
}
