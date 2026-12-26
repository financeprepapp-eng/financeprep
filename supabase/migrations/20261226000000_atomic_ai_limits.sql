-- Atomic AI limits (security test 2026-12-26, findings K1, H1, M3).
--
-- Before: the Edge Functions counted rows, decided, and only then wrote. A hundred requests sent
-- at the same moment all saw the same count and all passed. Now every decision that costs money
-- is one database function that takes a per-user lock, checks and writes in the same transaction:
--   interview_start_session  mock quota + open-session cap + insert of the session
--   ai_reserve_call          per-user rate/cost limits + app-wide daily budget + ledger row
--   ai_settle_call           replaces the reserved estimate with the real cost
--   interview_lock_session   one reply/finish per session at a time
-- Not applied to the live project by CI; see docs/Security-Deploy.md.

-- ai_usage is the ledger. A row is written (status 'reserved', estimated cost) before the model
-- is called and completed afterwards, so calls that are still running count against the limits.
alter table public.ai_usage
  add column status text not null default 'done' check (status in ('reserved', 'done', 'failed'));

-- App-wide spend per UTC day. Kept apart from ai_usage so it survives account deletion
-- and the check does not have to sum the whole log.
create table public.ai_budget_daily (
  day date primary key,
  calls integer not null default 0 check (calls >= 0),
  cost_usd numeric(12, 6) not null default 0 check (cost_usd >= 0)
);

-- RLS on with no policy: only the service role (Edge Functions) can read or write.
alter table public.ai_budget_daily enable row level security;
revoke all on public.ai_budget_daily from anon, authenticated;

-- One reply or finish per session at a time (see interview_lock_session).
alter table public.interview_sessions add column busy_until timestamptz;

-- Serializes everything that spends money for one user. Released at the end of the transaction.
create function public.ai_lock_user(p_user uuid) returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended('ai_user:' || p_user::text, 0))
$$;

-- Checks the limits and, if they allow it, books one model call. Check and booking happen under
-- the user lock, so parallel requests cannot all pass on the same count.
-- status: ok | rate_minute | rate_day | cost_day | global_budget
create function public.ai_reserve_call(
  p_user uuid,
  p_session uuid,
  p_feature text,
  p_reserve_usd numeric,
  p_per_minute integer,
  p_per_day integer,
  p_user_cost_day numeric,
  p_global_cost_day numeric,
  p_global_calls_day integer
) returns table (status text, call_id bigint, retry_after integer)
language plpgsql set search_path = '' as $$
declare
  v_minute integer;
  v_day integer;
  v_cost numeric;
  v_today date := (now() at time zone 'utc')::date;
  v_calls integer;
  v_spent numeric;
  v_id bigint;
begin
  -- A missing limit must never mean "no limit".
  if p_user is null or p_feature is null or p_reserve_usd is null or p_reserve_usd < 0
    or p_per_minute is null or p_per_day is null or p_user_cost_day is null
    or p_global_cost_day is null or p_global_calls_day is null then
    raise exception 'ai_reserve_call: missing argument';
  end if;

  perform public.ai_lock_user(p_user);

  select
    count(*) filter (where u.created_at > now() - interval '1 minute'),
    count(*),
    coalesce(sum(u.cost_usd), 0)
  into v_minute, v_day, v_cost
  from public.ai_usage u
  where u.user_id = p_user and u.created_at > now() - interval '1 day';

  if v_minute >= p_per_minute then
    return query select 'rate_minute'::text, null::bigint, 60;
    return;
  end if;
  if v_day >= p_per_day then
    return query select 'rate_day'::text, null::bigint, 3600;
    return;
  end if;
  if v_cost >= p_user_cost_day then
    return query select 'cost_day'::text, null::bigint, 3600;
    return;
  end if;

  -- The row lock on today's budget row makes the app-wide check exact across all users.
  insert into public.ai_budget_daily (day) values (v_today) on conflict (day) do nothing;
  select b.calls, b.cost_usd into v_calls, v_spent from public.ai_budget_daily b where b.day = v_today for update;
  if v_calls >= p_global_calls_day or v_spent + p_reserve_usd > p_global_cost_day then
    return query select 'global_budget'::text, null::bigint,
      greatest(60, extract(epoch from ((v_today + 1)::timestamp - (now() at time zone 'utc')))::integer);
    return;
  end if;
  update public.ai_budget_daily b set calls = b.calls + 1, cost_usd = b.cost_usd + p_reserve_usd where b.day = v_today;

  insert into public.ai_usage (user_id, feature, model, cost_usd, session_id, status)
  values (p_user, p_feature, 'pending', p_reserve_usd, p_session, 'reserved')
  returning id into v_id;
  return query select 'ok'::text, v_id, 0;
end;
$$;

-- Replaces the estimate of a reserved call with what the call really used. A call that failed
-- before the model answered costs nothing but still counts as a call. Safe to run twice.
create function public.ai_settle_call(
  p_call bigint,
  p_model text,
  p_input_tokens integer,
  p_output_tokens integer,
  p_cost_usd numeric,
  p_ok boolean
) returns void
language plpgsql set search_path = '' as $$
declare
  v_reserved numeric;
  v_day date;
  v_cost numeric := greatest(coalesce(p_cost_usd, 0), 0);
begin
  select u.cost_usd, (u.created_at at time zone 'utc')::date into v_reserved, v_day
  from public.ai_usage u where u.id = p_call and u.status = 'reserved' for update;
  if not found then return; end if;

  update public.ai_usage u set
    model = coalesce(p_model, u.model),
    input_tokens = greatest(coalesce(p_input_tokens, 0), 0),
    output_tokens = greatest(coalesce(p_output_tokens, 0), 0),
    cost_usd = v_cost,
    status = case when p_ok then 'done' else 'failed' end
  where u.id = p_call;

  update public.ai_budget_daily b set cost_usd = greatest(b.cost_usd + v_cost - v_reserved, 0) where b.day = v_day;
end;
$$;

-- Checks the mock quota and creates the session in one step.
-- p_limit / p_since: allowance of the plan and the date from which sessions count (null = ever).
-- p_max_active: cap on open sessions of this engine (null = none). Sessions idle for longer than
-- p_idle_minutes are closed first (v2 only, as before).
-- status: ok | limit | active_session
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
  p_idle_minutes integer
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

-- Takes the session for one reply or finish. False when another request holds it or the session
-- is not this user's. The lock expires by itself, so a crashed request cannot block a session.
create function public.interview_lock_session(p_session uuid, p_user uuid, p_seconds integer) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_ok boolean;
begin
  update public.interview_sessions s
  set busy_until = clock_timestamp() + make_interval(secs => greatest(least(coalesce(p_seconds, 180), 600), 1))
  where s.id = p_session and s.user_id = p_user and (s.busy_until is null or s.busy_until < clock_timestamp())
  returning true into v_ok;
  return coalesce(v_ok, false);
end;
$$;

create function public.interview_unlock_session(p_session uuid) returns void
language sql set search_path = '' as $$
  update public.interview_sessions set busy_until = null where id = p_session
$$;

-- Adds one injection flag without losing a concurrent update.
create function public.interview_add_flag(p_session uuid) returns integer
language sql set search_path = '' as $$
  update public.interview_sessions set injection_flags = injection_flags + 1 where id = p_session
  returning injection_flags
$$;

-- Server only. Supabase grants new functions to anon and authenticated by default.
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.ai_lock_user(uuid)',
    'public.ai_reserve_call(uuid, uuid, text, numeric, integer, integer, numeric, numeric, integer)',
    'public.ai_settle_call(bigint, text, integer, integer, numeric, boolean)',
    'public.interview_start_session(uuid, text, text, text, text, text, text, integer, timestamptz, integer, integer)',
    'public.interview_lock_session(uuid, uuid, integer)',
    'public.interview_unlock_session(uuid)',
    'public.interview_add_flag(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

-- The old read-only rate check is replaced by ai_reserve_call.
drop function public.interview_rate_state(uuid);
