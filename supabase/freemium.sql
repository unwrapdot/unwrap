-- =====================================================================
--  Unwrap: freemium foundation (credits, monthly plan, premium pages,
--  expiry, 3-publish limit).
--  Run this whole file once in the Supabase SQL Editor.
--  It only ADDS things. It does not change how publishing works today
--  until the app starts calling the functions at the bottom.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. New columns on experiences
-- ---------------------------------------------------------------------
alter table public.experiences
  add column if not exists event_date   date,                        -- the birthday / occasion
  add column if not exists expires_at   timestamptz,                 -- null = never expires (old rows stay as they are)
  add column if not exists kept_forever boolean not null default false;

-- ---------------------------------------------------------------------
-- 2. Profiles: credits + monthly plan
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  credits     integer not null default 0 check (credits >= 0),
  plan_until  timestamptz,                                           -- monthly plan active until this time
  created_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = auth.uid());
-- No insert/update/delete policies on purpose: users can never change
-- their own credits or plan. Only the functions below (and your
-- payment webhook, using the service role) can.

-- A profile row for every new user, and for the users you already have
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id)
select id from auth.users
on conflict do nothing;

-- ---------------------------------------------------------------------
-- 3. Credit ledger: one row for every credit bought or spent
-- ---------------------------------------------------------------------
create table if not exists public.credit_ledger (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references auth.users(id) on delete cascade,
  delta          integer not null,                                   -- +10 bought, -1 spent
  reason         text not null,                                      -- 'purchase', 'unlock:wrapped', 'keep_forever'
  experience_id  uuid references public.experiences(id) on delete set null,
  created_at     timestamptz not null default now()
);

alter table public.credit_ledger enable row level security;

drop policy if exists "ledger: read own" on public.credit_ledger;
create policy "ledger: read own" on public.credit_ledger
  for select to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 4. Which page types are premium (change this list any time, no redeploy)
-- ---------------------------------------------------------------------
create table if not exists public.premium_page_types (
  type  text primary key,                                            -- matches page.type, e.g. 'wrapped'
  cost  integer not null default 1 check (cost > 0)                  -- credits to unlock it on one experience
);

alter table public.premium_page_types enable row level security;

drop policy if exists "premium types: anyone signed in can read" on public.premium_page_types;
create policy "premium types: anyone signed in can read" on public.premium_page_types
  for select to authenticated using (true);

insert into public.premium_page_types (type, cost)
values ('wrapped', 1)
on conflict (type) do nothing;

-- Which premium pages were unlocked (with a credit) on which experience
create table if not exists public.experience_unlocks (
  experience_id  uuid not null references public.experiences(id) on delete cascade,
  page_type      text not null,
  created_at     timestamptz not null default now(),
  primary key (experience_id, page_type)
);

alter table public.experience_unlocks enable row level security;

drop policy if exists "unlocks: read own" on public.experience_unlocks;
create policy "unlocks: read own" on public.experience_unlocks
  for select to authenticated using (
    exists (
      select 1 from public.experiences e
      where e.id = experience_id and e.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
-- 5. Helper: is this user on the monthly plan right now?
-- ---------------------------------------------------------------------
create or replace function public.is_pro(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select plan_until > now() from public.profiles where id = p_user), false)
$$;

revoke all on function public.is_pro(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. unlock_page: spend credits to unlock one premium page type
--    on one experience (does nothing if already unlocked or on the plan)
-- ---------------------------------------------------------------------
create or replace function public.unlock_page(p_experience uuid, p_type text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_cost integer;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;

  if not exists (
    select 1 from public.experiences where id = p_experience and user_id = v_uid
  ) then raise exception 'not_found'; end if;

  select pt.cost into v_cost from public.premium_page_types pt where pt.type = p_type;
  if v_cost is null then return; end if;                             -- not a premium type

  if public.is_pro(v_uid) then return; end if;
  if exists (
    select 1 from public.experience_unlocks u
    where u.experience_id = p_experience and u.page_type = p_type
  ) then return; end if;

  -- One atomic step: only subtracts if the balance is enough
  update public.profiles set credits = credits - v_cost
  where id = v_uid and credits >= v_cost;
  if not found then raise exception 'not_enough_credits'; end if;

  insert into public.experience_unlocks (experience_id, page_type)
  values (p_experience, p_type);

  insert into public.credit_ledger (user_id, delta, reason, experience_id)
  values (v_uid, -v_cost, 'unlock:' || p_type, p_experience);
end $$;

-- ---------------------------------------------------------------------
-- 7. keep_forever: spend 1 credit so this gift never expires and has
--    no watermark
-- ---------------------------------------------------------------------
create or replace function public.keep_forever(p_experience uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid  uuid := auth.uid();
  v_kept boolean;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;

  select e.kept_forever into v_kept
  from public.experiences e
  where e.id = p_experience and e.user_id = v_uid
  for update;
  if not found then raise exception 'not_found'; end if;
  if v_kept then return; end if;                                     -- already kept

  update public.profiles set credits = credits - 1
  where id = v_uid and credits >= 1;
  if not found then raise exception 'not_enough_credits'; end if;

  perform set_config('app.rpc', '1', true);
  update public.experiences set kept_forever = true where id = p_experience;

  insert into public.credit_ledger (user_id, delta, reason, experience_id)
  values (v_uid, -1, 'keep_forever', p_experience);
end $$;

-- ---------------------------------------------------------------------
-- 8. publish_experience: the only way to publish.
--    Checks the 3-experience limit and the premium pages, sets the slug,
--    published_at and expires_at.
--    Errors it can raise (show a friendly message for each in the app):
--      not_signed_in, not_found, missing_theme,
--      limit_reached, premium_locked: <types>
-- ---------------------------------------------------------------------
create or replace function public.publish_experience(p_experience uuid, p_event_date date default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid     uuid := auth.uid();
  e         public.experiences%rowtype;
  v_active  integer;
  v_missing text;
  v_slug    text;
  v_event   date;
  v_expires timestamptz;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;

  select * into e from public.experiences
  where id = p_experience and user_id = v_uid
  for update;
  if not found then raise exception 'not_found'; end if;

  if e.theme_id is null then raise exception 'missing_theme'; end if;

  -- Free accounts: at most 3 active published experiences.
  -- (Kept-forever and expired ones do not count.)
  if e.status <> 'published' and not public.is_pro(v_uid) then
    select count(*) into v_active
    from public.experiences x
    where x.user_id = v_uid
      and x.status = 'published'
      and not x.kept_forever
      and (x.expires_at is null or x.expires_at > now());
    if v_active >= 3 then raise exception 'limit_reached'; end if;
  end if;

  -- Premium pages must be unlocked (or the user is on the monthly plan)
  select string_agg(distinct pt.type, ', ') into v_missing
  from jsonb_array_elements(
         case when jsonb_typeof(e.pages) = 'array' then e.pages else '[]'::jsonb end
       ) as p
  join public.premium_page_types pt on pt.type = p ->> 'type'
  where not public.is_pro(v_uid)
    and not exists (
      select 1 from public.experience_unlocks u
      where u.experience_id = e.id and u.page_type = pt.type
    );
  if v_missing is not null then raise exception 'premium_locked: %', v_missing; end if;

  -- Slug: keep the old one, or make a new random link code (11 letters/digits)
  v_slug := e.slug;
  while v_slug is null or exists (
    select 1 from public.experiences x where x.slug = v_slug and x.id <> e.id
  ) loop
    v_slug := substr(
      regexp_replace(
        encode(
          decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex'),
          'base64'
        ),
        '[^A-Za-z0-9]', '', 'g'
      ),
      1, 11
    );
  end loop;

  -- Free link expires 7 days after the event (or 7 days from today if the
  -- date is missing or already past). Paid protection is applied when viewing.
  v_event   := coalesce(p_event_date, e.event_date);
  v_expires := (greatest(coalesce(v_event, current_date), current_date) + 8)::timestamptz;

  perform set_config('app.rpc', '1', true);
  update public.experiences set
    status       = 'published',
    slug         = v_slug,
    published_at = coalesce(e.published_at, now()),
    event_date   = v_event,
    expires_at   = v_expires,
    updated_at   = now()
  where id = e.id;

  return jsonb_build_object('slug', v_slug, 'expires_at', v_expires);
end $$;

-- ---------------------------------------------------------------------
-- 9. public_experience_status: used by the public page /e/<slug>
--    expired = true  -> show "This gift has ended"
--    show_watermark  -> show the "Made with Unwrap" ending
--    (Owner on the monthly plan, or the gift was kept forever = covered.
--     After a plan ends there is a 30 day grace period before links expire.)
-- ---------------------------------------------------------------------
create or replace function public.public_experience_status(p_slug text)
returns table (expired boolean, show_watermark boolean)
language sql stable security definer set search_path = '' as $$
  select
    (
      not e.kept_forever
      and not coalesce(p.plan_until + interval '30 days' > now(), false)
      and e.expires_at is not null
      and e.expires_at <= now()
    ) as expired,
    (
      not e.kept_forever
      and not coalesce(p.plan_until > now(), false)
    ) as show_watermark
  from public.experiences e
  left join public.profiles p on p.id = e.user_id
  where e.slug = p_slug and e.status = 'published'
$$;

-- ---------------------------------------------------------------------
-- 10. Who may call what
-- ---------------------------------------------------------------------
revoke all on function public.unlock_page(uuid, text)               from public, anon;
revoke all on function public.keep_forever(uuid)                    from public, anon;
revoke all on function public.publish_experience(uuid, date)        from public, anon;
grant execute on function public.unlock_page(uuid, text)            to authenticated;
grant execute on function public.keep_forever(uuid)                 to authenticated;
grant execute on function public.publish_experience(uuid, date)     to authenticated;

grant execute on function public.public_experience_status(text)    to anon, authenticated;

-- ---------------------------------------------------------------------
-- TESTING (not part of the migration): give yourself credits or a plan.
-- Replace the id with your user id (Authentication > Users in Supabase).
--
--   update public.profiles set credits = 5 where id = 'YOUR-USER-ID';
--   update public.profiles set plan_until = now() + interval '30 days' where id = 'YOUR-USER-ID';
-- ---------------------------------------------------------------------