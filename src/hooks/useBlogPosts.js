import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { BLOG_POSTS } from "../data/content.js";
import { isPubliclyVisible, normalizeBlogPost } from "../data/blog.js";

const CONTENT_KEY = "BLOG_POSTS";
const TABLE = "site_content";
const ROW_ID = "main"; // site_content.id holding the content object
const STATIC = (Array.isArray(BLOG_POSTS) ? BLOG_POSTS : []).map((p) => normalizeBlogPost(p));
// Fallback polling for environments where Supabase Realtime isn't enabled.
const POLL_MS = 30_000;

/**
 * Blog posts for the public site.
 * Reads `site_content` (id=main) → key BLOG_POSTS from Supabase (admin-saved),
 * falls back to the site's static BLOG_POSTS. Returns only publicly visible
 * posts (Published, or Scheduled whose time has passed), never Drafts.
 *
 * Auto-updates when a new blog is added/edited in admin:
 *   1. Supabase Realtime `postgres_changes` on `site_content` (needs realtime
 *      enabled — see supabase/migrations/*_blog_realtime.sql),
 *   2. reload when the tab regains focus / becomes visible,
 *   3. light polling while the tab is visible (works without Realtime).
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
          if (Array.isArray(saved) && saved.length) setPosts(saved.map((p) => normalizeBlogPost(p)));
        }
      } catch { /* keep static fallback */ }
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
