-- Security test 2026-12-26, findings M4 and M7.

-- M7: the age confirmation (16 or older) is stored on the account, on the server. Before, the AI
-- functions believed a flag in each request (v2) or did not check at all (v1).
-- It is still the user's own statement (we do not store a date of birth), but it is now given
-- once, recorded with its time, and cannot be skipped by calling the function directly.
alter table public.profiles add column age_confirmed_at timestamptz;
-- Not part of the column grant on profiles, so the app cannot write it directly.

-- Sign-up asks for the year of birth on the device and passes only "confirmed" as user metadata.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, age_confirmed_at)
  values (new.id, case when new.raw_user_meta_data ->> 'age_confirmed' = 'true' then now() end);
  return new;
end;
$$;

-- For accounts without a stored confirmation (created before this change): the app asks once
-- and calls this. Only ever sets the caller's own row, and only once.
create function public.confirm_age() returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_at timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  update public.profiles p set age_confirmed_at = coalesce(p.age_confirmed_at, now())
  where p.id = (select auth.uid())
  returning p.age_confirmed_at into v_at;
  return v_at;
end;
$$;

revoke all on function public.confirm_age() from public, anon;
grant execute on function public.confirm_age() to authenticated;

-- M4: one account could store 100'000 invented lessons in under a second. The app has a few
-- hundred lessons; nobody needs more rows than that.
create function public.lesson_progress_row_cap() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.lesson_progress lp
    where lp.user_id in (select distinct n.user_id from new_rows n)
    group by lp.user_id
    having count(*) > 2000
  ) then
    raise exception 'too many lesson rows for one user' using errcode = '54000';
  end if;
  return null;
end;
$$;

create trigger lesson_progress_row_cap
  after insert on public.lesson_progress
  referencing new table as new_rows
  for each statement execute function public.lesson_progress_row_cap();
