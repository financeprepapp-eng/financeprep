-- Security test 2026-12-26: finding N2 and a gap found while fixing H2.

-- N2: a late, older subscription event could reopen an expired subscription. The webhook now
-- stores the time of the last event it applied and ignores older ones. Webhook only: the column
-- is not part of the column grant on profiles.
alter table public.profiles add column rc_event_at timestamptz;

-- H2, second half: a bought sprint can be restored on a new account (same store account). Without
-- this, deleting and re-registering would hand out the sprint's 5 mocks again and again. The
-- deletion record therefore also keeps how many mocks of which sprint were used.
alter table public.deleted_account_usage
  add column sprint_started_at timestamptz,
  add column sprint_mocks integer not null default 0 check (sprint_mocks >= 0),
  add column base_sprint_mocks integer not null default 0 check (base_sprint_mocks >= 0);

create or replace function public.account_record_deletion(p_user uuid, p_email_hash text) returns integer
language plpgsql set search_path = '' as $$
declare
  v_own integer;
  v_sprint timestamptz;
  v_sprint_own integer := 0;
  d public.deleted_account_usage%rowtype;
  v_base integer := 0;
  v_base_sprint integer := 0;
begin
  if p_user is null or p_email_hash is null then
    raise exception 'account_record_deletion: missing argument';
  end if;
  perform public.ai_lock_user(p_user);
  -- Data minimization: forget hashes after a year.
  delete from public.deleted_account_usage x where x.deleted_at < now() - interval '1 year';

  select count(*) into v_own from public.interview_sessions s where s.user_id = p_user;
  select p.sprint_started_at into v_sprint from public.profiles p where p.id = p_user;
  if v_sprint is not null then
    select count(*) into v_sprint_own from public.interview_sessions s where s.user_id = p_user and s.created_at >= v_sprint;
  end if;

  select * into d from public.deleted_account_usage x where x.email_hash = p_email_hash for update;
  if not found then
    -- Accounts that never started a mock leave no trace.
    if v_own = 0 then return 0; end if;
    insert into public.deleted_account_usage (email_hash, mocks_used, base_mocks, last_user, sprint_started_at, sprint_mocks, base_sprint_mocks)
    values (p_email_hash, v_own, 0, p_user, v_sprint, v_sprint_own, 0)
    on conflict (email_hash) do nothing;
    return v_own;
  end if;

  if d.last_user = p_user then
    -- A retried deletion: start again from what was there before this account.
    v_base := d.base_mocks;
    v_base_sprint := d.base_sprint_mocks;
  else
    v_base := d.mocks_used;
    -- Mocks of the same sprint (or of the only sprint on record) carry over; a newer sprint starts at zero.
    v_base_sprint := case when v_sprint is null or d.sprint_started_at is not distinct from v_sprint then d.sprint_mocks else 0 end;
  end if;

  update public.deleted_account_usage x set
    base_mocks = v_base,
    mocks_used = v_base + v_own,
    base_sprint_mocks = v_base_sprint,
    sprint_mocks = v_base_sprint + v_sprint_own,
    sprint_started_at = coalesce(v_sprint, x.sprint_started_at),
    last_user = p_user,
    deleted_at = now()
  where x.email_hash = p_email_hash;
  return v_base + v_own;
end;
$$;

create or replace function public.interview_start_session(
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
  v_carry integer;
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

  -- Mocks used by a deleted account with the same email: all of them against the free (lifetime)
  -- allowance, those of the same sprint against a sprint that was restored on this account.
  if p_email_hash is not null then
    select case
        when p_since is null then d.mocks_used
        when d.sprint_started_at = p_since then d.sprint_mocks
        else 0
      end
    into v_carry
    from public.deleted_account_usage d
    where d.email_hash = p_email_hash and d.deleted_at >= now() - interval '1 year';
    v_used := v_used + coalesce(v_carry, 0);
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
