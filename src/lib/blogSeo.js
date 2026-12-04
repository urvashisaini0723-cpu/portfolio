// Apply per-page SEO <head> tags (title, meta, canonical, OG, noindex, JSON-LD).
// Returns a cleanup that restores previous state on unmount.

function upsertMeta(attr, key, content) {
  if (content == null || content === "") return null;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  const existed = !!el;
  const prev = el?.getAttribute("content") ?? null;
  if (!el) { el = document.createElement("meta"); el.setAttribute(attr, key); document.head.appendChild(el); }
  el.setAttribute("content", content);
  return () => { if (existed) el.setAttribute("content", prev ?? ""); else el.remove(); };
}

function upsertLink(rel, href) {
  if (!href) return null;
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  const existed = !!el;
  const prev = el?.getAttribute("href") ?? null;
  if (!el) { el = document.createElement("link"); el.setAttribute("rel", rel); document.head.appendChild(el); }
  el.setAttribute("href", href);
  return () => { if (existed) el.setAttribute("href", prev ?? ""); else el.remove(); };
}

export function applySeo({ title, description, canonical, image, type = "article", noindex = false, jsonLd = null } = {}) {
  const cleanups = [];
  const prevTitle = document.title;
  if (title) document.title = title;

  cleanups.push(upsertMeta("name", "description", description));
  cleanups.push(upsertMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow"));
  cleanups.push(upsertLink("canonical", canonical));
  cleanups.push(upsertMeta("property", "og:title", title));
  cleanups.push(upsertMeta("property", "og:description", description));
  cleanups.push(upsertMeta("property", "og:type", type));
  cleanups.push(upsertMeta("property", "og:url", canonical));
  cleanups.push(upsertMeta("property", "og:image", image));
  cleanups.push(upsertMeta("name", "twitter:card", image ? "summary_large_image" : "summary"));
  cleanups.push(upsertMeta("name", "twitter:title", title));
  cleanups.push(upsertMeta("name", "twitter:description", description));
  cleanups.push(upsertMeta("name", "twitter:image", image));

  let ld = null;
  if (jsonLd) {
    ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.dataset.blogSeo = "true";
    ld.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(ld);
  }

  return () => {
    document.title = prevTitle;
    for (const c of cleanups) c && c();
    if (ld) ld.remove();
  };
}

// Google/WhatsApp need absolute URLs for canonical + share image.
export function absoluteUrl(path, origin = window.location.origin) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin.replace(/\/+$/, "")}/${String(path).replace(/^\/+/, "")}`;
}
