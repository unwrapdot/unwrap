-- Unwrap backend schema.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to re-run.

-- ---------------------------------------------------------------------------
-- 1. Experiences table
-- ---------------------------------------------------------------------------
create table if not exists public.experiences (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  occasion     text not null,
  theme_id     text,
  recipient    text not null default '',
  sender       text not null default '',
  pages        jsonb not null default '[]'::jsonb,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  slug         text unique,              -- public share id, set when published
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint experiences_pages_is_array check (jsonb_typeof(pages) = 'array'),
  constraint experiences_pages_size check (pg_column_size(pages) <= 300000),
  constraint experiences_slug_when_published check (status = 'draft' or slug is not null)
);

create index if not exists experiences_user_updated_idx
  on public.experiences (user_id, updated_at desc);

-- keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists experiences_set_updated_at on public.experiences;
create trigger experiences_set_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Row level security: people only ever touch their own rows
-- ---------------------------------------------------------------------------
alter table public.experiences enable row level security;

drop policy if exists "owners select" on public.experiences;
create policy "owners select" on public.experiences
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "owners insert" on public.experiences;
create policy "owners insert" on public.experiences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "owners update" on public.experiences;
create policy "owners update" on public.experiences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "owners delete" on public.experiences;
create policy "owners delete" on public.experiences
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- There is deliberately NO public select policy. Anonymous visitors can't list
-- or browse experiences. They can only fetch ONE published experience if they
-- know its slug, through the function below.

create or replace function public.get_published_experience(p_slug text)
returns table (
  occasion  text,
  theme_id  text,
  recipient text,
  sender    text,
  pages     jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.occasion, e.theme_id, e.recipient, e.sender, e.pages
  from public.experiences e
  where e.slug = p_slug
    and e.status = 'published'
  limit 1;
$$;

revoke all on function public.get_published_experience(text) from public;
grant execute on function public.get_published_experience(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Photo storage
-- ---------------------------------------------------------------------------
-- Public bucket: photo URLs work for recipients without logging in. Files live
-- under "<user id>/<random>.<ext>", so URLs can't be guessed. Only the owner
-- can upload, replace, delete or list their own files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'experience-photos',
  'experience-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "photos owner insert" on storage.objects;
create policy "photos owner insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'experience-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "photos owner select" on storage.objects;
create policy "photos owner select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'experience-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "photos owner update" on storage.objects;
create policy "photos owner update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'experience-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "photos owner delete" on storage.objects;
create policy "photos owner delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'experience-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
