-- Blog auto-update: let the public site receive live changes via Supabase Realtime.
-- Run once in the Supabase SQL Editor. The app also reloads on tab focus and
-- polls while visible, so it works even without this migration.
--
-- Blogs are stored in public.site_content (id = 'main', key "BLOG_POSTS").

-- 1) Send full old rows on update/delete so listeners can rebuild state.
alter table public.site_content replica identity full;

-- 2) Add site_content to the Realtime publication (no-op if already added).
do $$
begin
  alter publication supabase_realtime add table public.site_content;
exception
  when duplicate_object then null;  -- table already in publication
  when undefined_object then null;  -- publication missing; enable Realtime in dashboard
end $$;

-- 3) Public read so anonymous visitors receive broadcasts + can re-read.
-- (Adjust to your RLS setup.)
-- alter table public.site_content enable row level security;
-- drop policy if exists "site_content read" on public.site_content;
-- create policy "site_content read" on public.site_content for select using (true);
