-- =====================================================================
--  Unwrap: freemium guard.
--  Run this AFTER supabase/freemium.sql, in the Supabase SQL Editor.
--  Safe to run again.
--
--  What it does
--   1. unpublish_experience(): the only way the app takes a gift offline.
--   2. A guard on the experiences table so signed-in users can NOT edit the
--      paid columns directly (status, link, expiry, kept_forever, event date)
--      and can NOT put a locked premium page on a gift that is already live.
--      Those changes only happen through the functions in freemium.sql.
--
--  Not affected: the SQL Editor, the service role (e.g. a payment webhook)
--  and the functions in freemium.sql. They have no end-user login or they
--  set the app.rpc flag, so the guard lets them through.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. unpublish_experience
-- ---------------------------------------------------------------------
create or replace function public.unpublish_experience(p_experience uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;

  perform set_config('app.rpc', '1', true);
  update public.experiences
     set status = 'draft'
   where id = p_experience and user_id = v_uid;
  if not found then raise exception 'not_found'; end if;
  perform set_config('app.rpc', '', true);
end $$;

revoke all on function public.unpublish_experience(uuid) from public, anon;
grant execute on function public.unpublish_experience(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 2. The guard
-- ---------------------------------------------------------------------
create or replace function public.guard_experience_columns()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_missing text;
begin
  -- Trusted callers: no end-user login (SQL Editor, service role), or one of our own functions
  if auth.uid() is null or coalesce(current_setting('app.rpc', true), '') = '1' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- New rows always start as plain drafts, whatever the browser sent
    new.status       := 'draft';
    new.slug         := null;
    new.published_at := null;
    new.expires_at   := null;
    new.event_date   := null;
    new.kept_forever := false;
    return new;
  end if;

  if new.status       is distinct from old.status
  or new.slug         is distinct from old.slug
  or new.published_at is distinct from old.published_at
  or new.expires_at   is distinct from old.expires_at
  or new.event_date   is distinct from old.event_date
  or new.kept_forever is distinct from old.kept_forever
  or new.user_id      is distinct from old.user_id then
    raise exception 'protected_columns';
  end if;

  -- A live gift can't pick up a premium page that hasn't been unlocked
  if new.status = 'published'
     and new.pages is distinct from old.pages
     and not public.is_pro(new.user_id) then
    select string_agg(distinct pt.type, ', ') into v_missing
    from jsonb_array_elements(
           case when jsonb_typeof(new.pages) = 'array' then new.pages else '[]'::jsonb end
         ) as p
    join public.premium_page_types pt on pt.type = p ->> 'type'
    where not exists (
      select 1 from public.experience_unlocks u
      where u.experience_id = new.id and u.page_type = pt.type
    );
    if v_missing is not null then raise exception 'premium_locked: %', v_missing; end if;
  end if;

  return new;
end $$;

drop trigger if exists experiences_guard on public.experiences;
create trigger experiences_guard
  before insert or update on public.experiences
  for each row execute function public.guard_experience_columns();
