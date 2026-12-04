import { createClient } from "@supabase/supabase-js";

// Publishable (anon) key — browser ke liye safe. Secret/service key kabhi nahi.
// URL + key .env (project root) se aate hain, ya hosting (Vercel) env vars se.
// Dono naam accept hain: VITE_SUPABASE_PUBLISHABLE_KEY ya VITE_SUPABASE_ANON_KEY.
function clean(value) {
  return typeof value === "string" ? value.trim().replace(/^["']|["']$/g, "").trim() : "";
}

// Browser-safe fallbacks (public project URL + publishable/anon key) so the
// admin works even when hosting env vars are not set. These are NOT secrets —
// they ship to the browser anyway. Hosting env vars take precedence.
// A secret/service_role key must NEVER be placed here.
const FALLBACK_SUPABASE_URL = "https://fldshugwnrujjlxnnexu.supabase.co";
const FALLBACK_SUPABASE_KEY = "sb_publishable_WEGVbHoFz_VfdVYu7SaswA_ZN2_E6We";

const url = clean(import.meta.env.VITE_SUPABASE_URL) || FALLBACK_SUPABASE_URL;
const key =
  clean(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  clean(import.meta.env.VITE_SUPABASE_ANON_KEY) ||
  FALLBACK_SUPABASE_KEY;

export const supabase = url && key ? createClient(url, key) : null;
export const isSupabaseReady = () => !!supabase;

// Helpful diagnostic for the login screen / settings (no secrets printed).
export const supabaseConfigError = !url
  ? "VITE_SUPABASE_URL missing (.env mein project URL check karein)."
  : !key
    ? "VITE_SUPABASE_ANON_KEY ya VITE_SUPABASE_PUBLISHABLE_KEY missing (.env mein publishable/anon key check karein)."
    : null;
