-- Deleting an account must not hand out a new free mock or hide what was spent
-- (security test 2026-12-26, finding H2).
--
-- When an account is deleted we keep two things, neither of which identifies a person on its own:
--   1. A keyed hash of the email address with the number of mock interviews already used. A new
--      account with the same address continues with that count. Entries are dropped after a year.
--   2. The cost log rows, without the user and without the session (both set to null).
-- The privacy policy names both (src/content/legal/privacy.ts).

-- Cost rows survive the account, anonymized.
alter table public.ai_usage drop constraint ai_usage_user_id_fkey;
alter table public.ai_usage alter column user_id drop not null;
alter table public.ai_usage
  add constraint ai_usage_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;

create table public.deleted_account_usage (
  -- HMAC-SHA256 of the normalized email, hex. The key is an Edge Function secret, not in the database.
  email_hash text primary key check (email_hash ~ '^[0-9a-f]{64}$'),
  mocks_used integer not null check (mocks_used >= 0),
  -- Makes a retried deletion idempotent: the count before this account, and which account it was.
  base_mocks integer not null default 0 check (base_mocks >= 0),
  last_user uuid,
  deleted_at timestamptz not null default now()
);

-- RLS on with no policy: only the service role (Edge Functions) can read or write.
alter table public.deleted_account_usage enable row level security;
revoke all on public.deleted_account_usage from anon, authenticated;

-- Called by the delete-account function right before the account is removed.
-- Records how many mocks the account used (plus what an earlier account with the same email
-- had used). Accounts that never started a mock leave no trace. Safe to call again for the same user.
create function public.account_record_deletion(p_user uuid, p_email_hash text) returns integer
language plpgsql set search_path = '' as $$
declare
  v_own integer;
  v_total integer;
begin
  if p_user is null or p_email_hash is null then
    raise exception 'account_record_deletion: missing argument';
  end if;
  perform public.ai_lock_user(p_user);
  -- Data minimization: forget hashes after a year.
  delete from public.deleted_account_usage d where d.deleted_at < now() - interval '1 year';

  select count(*) into v_own from public.interview_sessions s where s.user_id = p_user;
  if v_own = 0 and not exists (select 1 from public.deleted_account_usage d where d.email_hash = p_email_hash) then
    return 0;
  end if;

  insert into public.deleted_account_usage as d (email_hash, mocks_used, base_mocks, last_user)
  values (p_email_hash, v_own, 0, p_user)
  on conflict (email_hash) do update set
    base_mocks = case when d.last_user = p_user then d.base_mocks else d.mocks_used end,
    mocks_used = (case when d.last_user = p_user then d.base_mocks else d.mocks_used end) + v_own,
    last_user = p_user,
    deleted_at = now()
  returning d.mocks_used into v_total;
  return v_total;
end;
$$;

revoke all on function public.account_record_deletion(uuid, text) from public, anon, authenticated;
grant execute on function public.account_record_deletion(uuid, text) to service_role;

-- The start function additionally takes the email hash of the caller. For a lifetime allowance
-- (p_since is null: the free mock) the mocks used by a deleted account with the same email count too.
drop function public.interview_start_session(uuid, text, text, text, text, text, text, integer, timestamptz, integer, integer);

create function public.interview_start_session(
  p_user uuid,
  p_engine text,
  p_path text,
  p_track text,
  p_length text,
  p_mode text,
  p_language text,
  p_limit integer,
  p_since timestamptz,
  p_max_active integer,
  p_idle_minutes integer,
  p_email_hash text
) returns table (status text, session_id uuid, mock_number integer, used integer)
language plpgsql set search_path = '' as $$
declare
  v_used integer;
  v_open integer;
  v_number integer;
  v_id uuid;
begin
  if p_user is null or p_limit is null or p_engine is null or p_path is null then
    raise exception 'interview_start_session: missing argument';
  end if;

  perform public.ai_lock_user(p_user);

  if p_engine = 'v2' and p_idle_minutes is not null then
    update public.interview_sessions s
    set status = 'finished', end_reason = 'abandoned', ended_at = now(), busy_until = null
    where s.user_id = p_user and s.status = 'active' and s.engine = 'v2'
      and coalesce(
        (select max(m.created_at) from public.interview_messages m where m.session_id = s.id),
        s.created_at
      ) < now() - make_interval(mins => p_idle_minutes);
  end if;

  select count(*) into v_used from public.interview_sessions s
  where s.user_id = p_user and (p_since is null or s.created_at >= p_since);
  if p_since is null and p_email_hash is not null then
    v_used := v_used + coalesce(
      (select d.mocks_used from public.deleted_account_usage d
       where d.email_hash = p_email_hash and d.deleted_at >= now() - interval '1 year'),
      0
    );
  end if;
  if v_used >= p_limit then
    return query select 'limit'::text, null::uuid, null::integer, v_used;
    return;
  end if;

  if p_max_active is not null then
    select count(*) into v_open from public.interview_sessions s
    where s.user_id = p_user and s.status = 'active' and s.engine = p_engine;
    if v_open >= p_max_active then
      return query select 'active_session'::text, null::uuid, null::integer, v_used;
      return;
    end if;
  end if;

  -- Mock number: per track in v2, per path in v1. It picks the question set.
  select least(count(*) + 1, 1000) into v_number from public.interview_sessions s
  where s.user_id = p_user and (case when p_track is not null then s.track = p_track else s.path = p_path end);

  insert into public.interview_sessions (user_id, path, track, engine, mock_number, length, mode, language)
  values (p_user, p_path, p_track, p_engine, v_number, p_length, coalesce(p_mode, 'text'), p_language)
  returning id into v_id;
  return query select 'ok'::text, v_id, v_number, v_used;
end;
$$;

revoke all on function public.interview_start_session(uuid, text, text, text, text, text, text, integer, timestamptz, integer, integer, text) from public, anon, authenticated;
grant execute on function public.interview_start_session(uuid, text, text, text, text, text, text, integer, timestamptz, integer, integer, text) to service_role;
