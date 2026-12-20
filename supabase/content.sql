-- Website content that the admin panel can edit (hero slides, homepage texts, FAQ, policies, settings).
-- Run once in Supabase SQL Editor. (Already included at the end of schema.sql for new projects. Safe to run twice.)
create table if not exists public.site_content (
  key        text primary key,          -- settings, hero, home, pages, policy_shipping, policy_returns
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
drop policy if exists "content read"   on public.site_content;
drop policy if exists "content insert" on public.site_content;
drop policy if exists "content update" on public.site_content;
drop policy if exists "content delete" on public.site_content;
create policy "content read"   on public.site_content for select using (true);
create policy "content insert" on public.site_content for insert with check (public.is_admin());
create policy "content update" on public.site_content for update using (public.is_admin()) with check (public.is_admin());
create policy "content delete" on public.site_content for delete using (public.is_admin());
