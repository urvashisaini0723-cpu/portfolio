// Pixabay image search — SERVER-SIDE only.
//
// The Pixabay API key is a secret. Never expose it with a VITE_ prefix or in
// the browser. The admin calls POST /api/blog-agent { action: "find-image" }
// and the server calls Pixabay here, returning only image metadata.
//
// Env (server-side, never VITE_):
//   PIXABAY_API_KEY   (required)  e.g. Pixabay → API docs key. Never committed.
//
// Pixabay license: free for commercial use, no attribution required (credit
// appreciated). We store ONLY the image URL; the image itself is not saved.
//
// Docs: https://pixabay.com/api/docs/

const PIXABAY_API = "https://pixabay.com/api/";

export function pixabayKey(env = process.env) {
  return (env.PIXABAY_API_KEY || env.BLOG_AGENT_PIXABAY_API_KEY || "").trim();
}

export function isPixabayConfigured(env = process.env) {
  return !!pixabayKey(env);
}

/* Safe subset of Pixabay fields — never include `key` or full request URL. */
function mapHit(h) {
  return {
    id: h.id,
    tags: h.tags || "",
    previewUrl: h.previewURL || "",
    imageUrl: h.webformatURL || h.largeImageURL || h.previewURL || "",
    largeImageUrl: h.largeImageURL || h.webformatURL || "",
    width: h.imageWidth || h.webformatWidth || 0,
    height: h.imageHeight || h.webformatHeight || 0,
    author: h.user || "",
    sourceUrl: h.pageURL || "", // link back to Pixabay page (attribution optional)
    license: "Pixabay (free, commercial OK; no attribution required)",
  };
}

export async function searchPixabayImages(query, env = process.env, fetchImpl = fetch, opts = {}) {
  const key = pixabayKey(env);
  if (!key) {
    const e = new Error("Pixabay not configured. Set PIXABAY_API_KEY on the server (never VITE_).");
    e.code = "PIXABAY_NOT_CONFIGURED";
    throw e;
  }
  const q = (query || "").toString().trim();
  if (!q) return [];

  const perPageRaw = Number(opts.perPage ?? 8);
  const perPage = Math.min(Math.max(Number.isFinite(perPageRaw) ? perPageRaw : 8, 3), 50); // Pixabay min 3

  const params = new URLSearchParams({
    key,
    q: q.slice(0, 100),
    image_type: opts.imageType || "photo",
    orientation: opts.orientation || "horizontal",
    safesearch: "true",
    per_page: String(perPage),
    min_width: String(opts.minWidth ?? 1200), // cover images want width
  });
  if (opts.lang) params.set("lang", opts.lang);
  if (opts.category) params.set("category", opts.category);

  let res;
  try {
    res = await fetchImpl(`${PIXABAY_API}?${params.toString()}`);
  } catch (cause) {
    const e = new Error(`Could not reach Pixabay: ${cause.message}`);
    e.code = "PIXABAY_UNREACHABLE";
    throw e;
  }
  if (!res.ok) {
    const e = new Error(`Pixabay error ${res.status}.`); // no key echoed
    e.code = "PIXABAY_PROVIDER_ERROR";
    throw e;
  }
  let payload;
  try { payload = await res.json(); }
  catch { const e = new Error("Pixabay returned non-JSON."); e.code = "PIXABAY_BAD_RESPONSE"; throw e; }

  const hits = Array.isArray(payload?.hits) ? payload.hits : [];
  return hits.map(mapHit).filter((x) => x.imageUrl);
}
