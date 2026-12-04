import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { BLOG_POSTS } from "../data/content.js";
import { isPubliclyVisible, normalizeBlogPost } from "../data/blog.js";

const CONTENT_KEY = "BLOG_POSTS";
const STATIC = (Array.isArray(BLOG_POSTS) ? BLOG_POSTS : []).map((p) => normalizeBlogPost(p));

/**
 * Blog posts for the public site.
 * Reads `site_content` (id=main) → key BLOG_POSTS from Supabase (admin-saved),
 * falls back to the site's static BLOG_POSTS. Returns only publicly visible
 * posts (Published, or Scheduled whose time has passed), never Drafts.
 */
export function useBlogPosts() {
  const [posts, setPosts] = useState(STATIC);
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) { setLoading(false); return; }
      try {
        const { data, error } = await supabase.from("site_content").select("content").eq("id", "main").maybeSingle();
        if (!active) return;
        if (!error) {
          const saved = data?.content?.[CONTENT_KEY];
          if (Array.isArray(saved) && saved.length) setPosts(saved.map((p) => normalizeBlogPost(p)));
        }
      } catch { /* keep static fallback */ }
      finally { if (active) setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, []);

  const visible = posts.filter((p) => isPubliclyVisible(p));
  return { posts: visible, allPosts: posts, loading };
}
