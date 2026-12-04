-- Blog page editing + Blog Agent support.
-- Blogs are stored in the existing site_content table under key "BLOG_POSTS".
-- Only image *links* (URLs) are stored in the database; images live in
-- Supabase Storage bucket "blog-images". Run this once in Supabase SQL Editor.

-- 1) site_content table (if not already created):
-- create table if not exists public.site_content (
--   id text primary key,
--   content jsonb not null default '{}'::jsonb,
--   updated_at timestamptz not null default now()
-- );

-- 2) Image storage bucket (golden rule: images never go in the DB).
insert into storage.buckets (id, name, public)
values ('blog-images', 'blog-images', true)
on conflict (id) do update set public = true;

-- 3) Storage policies: any authenticated admin can upload/manage; everyone can read.
drop policy if exists "blog-images public read" on storage.objects;
create policy "blog-images public read"
  on storage.objects for select
  using (bucket_id = 'blog-images');

drop policy if exists "blog-images authenticated upload" on storage.objects;
create policy "blog-images authenticated upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'blog-images');

drop policy if exists "blog-images authenticated update" on storage.objects;
create policy "blog-images authenticated update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'blog-images')
  with check (bucket_id = 'blog-images');

drop policy if exists "blog-images authenticated delete" on storage.objects;
create policy "blog-images authenticated delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'blog-images');

-- 4) Ensure admins can read/write site_content (adjust roles to your setup).
-- alter table public.site_content enable row level security;
-- create policy "site_content read" on public.site_content for select using (true);
-- create policy "site_content write" on public.site_content for all to authenticated using (true) with check (true);
