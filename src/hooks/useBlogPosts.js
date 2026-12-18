import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import blogsJson from "../data/blogs.json";
import { isPubliclyVisible, normalizeBlogPost } from "../data/blog.js";

const CONTENT_KEY = "BLOG_POSTS";
const TABLE = "site_content";
const ROW_ID = "main"; // site_content.id holding the content object
// blogs.json is the committed baseline (old cards + daily Auto Blog Agent posts).
const STATIC = (Array.isArray(blogsJson) ? blogsJson : []).map((p) => normalizeBlogPost(p));
// Fallback polling for environments where Supabase Realtime isn't enabled.
const POLL_MS = 30_000;

// Merge Supabase-saved posts with blogs.json so newly committed agent posts
// always appear, while admin edits / extra posts saved in Supabase still work.
function mergePosts(saved) {
  const byKey = new Map();
  const keyOf = (post) => post.slug || post.id;
  for (const post of STATIC) byKey.set(keyOf(post), post);
  for (const post of saved.map((p) => normalizeBlogPost(p))) {
    byKey.set(keyOf(post), post);
  }
  return [...byKey.values()];
}

/**
 * Blog posts for the public site.
 * Baseline: `src/data/blogs.json` (migrated old cards + Auto Blog Agent posts).
 * If Supabase is configured, admin-saved posts from `site_content` (id=main,
 * key BLOG_POSTS) are merged on top (same slug = admin edit wins). Returns only
 * publicly visible posts (Published, or Scheduled whose time has passed).
 *
 * Auto-updates when Supabase posts change:
 *   1. Supabase Realtime `postgres_changes` on `site_content`,
 *   2. reload when the tab regains focus / becomes visible,
 *   3. light polling while the tab is visible.
 */
export function useBlogPosts() {
  const [posts, setPosts] = useState(STATIC);
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setLoading(false); return; }
      try {
        const { data, error } = await supabase.from(TABLE).select("content").eq("id", ROW_ID).maybeSingle();
        if (!active) return;
        if (!error) {
          const saved = data?.content?.[CONTENT_KEY];
          if (Array.isArray(saved)) setPosts(mergePosts(saved));
        }
      } catch { /* keep blogs.json baseline */ }
      finally { if (active) setLoading(false); }
    }

    load();

    let channel = null;
    let poll = null;
    let onFocus = null;
    let onVisibility = null;

    if (supabase) {
      // 1) Live push when Supabase Realtime is enabled for this table.
      try {
        channel = supabase
          .channel(`${TABLE}-${ROW_ID}-${CONTENT_KEY}`)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: TABLE, filter: `id=eq.${ROW_ID}` },
            () => { if (active) load(); }
          )
          .subscribe();
      } catch { /* realtime unavailable; fallbacks below still work */ }

      // 2) Reload when returning to the tab.
      onFocus = () => { if (active) load(); };
      onVisibility = () => { if (active && document.visibilityState === "visible") load(); };
      window.addEventListener("focus", onFocus);
      document.addEventListener("visibilitychange", onVisibility);

      // 3) Light polling while visible.
      poll = window.setInterval(() => {
        if (active && document.visibilityState === "visible") load();
      }, POLL_MS);
    }

    return () => {
      active = false;
      if (onFocus) window.removeEventListener("focus", onFocus);
      if (onVisibility) document.removeEventListener("visibilitychange", onVisibility);
      if (poll) window.clearInterval(poll);
      if (channel) { try { supabase.removeChannel(channel); } catch { /* noop */ } }
    };
  }, []);

  const visible = posts.filter((p) => isPubliclyVisible(p));
  return { posts: visible, allPosts: posts, loading };
}
