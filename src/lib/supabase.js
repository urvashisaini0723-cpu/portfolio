import { createClient } from "@supabase/supabase-js";

// Public (browser-safe) Supabase client for reading published site content.
// Only the anon / publishable key is used; never a secret/service key.
const url = import.meta.env.VITE_SUPABASE_URL;
const key =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key ? createClient(url, key) : null;
