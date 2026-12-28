-- Second security review (2026-12-28). Three gaps that were left after the fixes of 2026-12-26.
-- Not applied to the live project by CI; see docs/Security-Deploy.md.
--
-- 1. Sprint mocks were counted per account. A sprint can move to another account ("Restore
--    purchases" on a second account transfers it, and a deleted account with a new email gets it
--    back), and the new account started at zero: one purchase gave 5 mocks per account, without end.
--    Mocks are now counted per purchase, in a ledger that has no user in it and survives accounts.
-- 2. The app-wide daily AI budget was shared by everyone. A few dozen free accounts could use it
--    up and lock out the people who paid. Free accounts now only get a part of it.
-- 3. Table rights that nothing uses are removed, so a mistake in a policy opens less.

-- 1. Mocks per purchase ---------------------------------------------------------------------

-- Identifies the purchase behind the sprint (store + transaction id from RevenueCat). Set by the
-- webhook only: the column is not part of the column grant on profiles.
alter table public.profiles add column sprint_key text check (char_length(sprint_key) between 1 and 200);

-- How many mocks of one purchase are used, across every account that ever held it.
-- No user id: the row stays when an account is deleted. Dropped half a year after the last mock
-- (see interview_start_session); the privacy policy names it (src/content/legal/privacy.ts).
create table public.sprint_usage (
  sprint_key text primary key check (char_length(sprint_key) between 1 and 200),
  mocks_used integer not null default 0 check (mocks_used >= 0),
  updated_at timestamptz not null default now()
);

-- RLS on with no policy: only the service role (Edge Functions) can read or write.
alter table public.sprint_usage enable row level security;
revoke all on public.sprint_usage from public, anon, authenticated;
grant select, insert, update, delete on public.sprint_usage to service_role;

-- Which purchase a session was booked on, so a session that never started can be taken back.
alter table public.interview_sessions add column sprint_key text;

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
  v_key text;
  v_ledger integer;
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

  -- A sprint allowance belongs to the purchase, not to the account. The row lock makes the count
  -- exact when two accounts that hold the same purchase start at the same moment.
  if p_since is not null then
    select p.sprint_key into v_key from public.profiles p
    where p.id = p_user and p.plan = 'sprint' and p.sprint_key is not null;
    if v_key is not null then
      -- Data minimization: a sprint runs for 28 days, so counts untouched for half a year are dropped.
      delete from public.sprint_usage u where u.updated_at < now() - interval '180 days' and u.sprint_key <> v_key;
      insert into public.sprint_usage (sprint_key) values (v_key) on conflict (sprint_key) do nothing;
      select u.mocks_used into v_ledger from public.sprint_usage u where u.sprint_key = v_key for update;
      v_used := greatest(v_used, v_ledger);
    end if;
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

  insert into public.interview_sessions (user_id, path, track, engine, mock_number, length, mode, language, sprint_key)
  values (p_user, p_path, p_track, p_engine, v_number, p_length, coalesce(p_mode, 'text'), p_language, v_key)
  returning id into v_id;
  if v_key is not null then
    update public.sprint_usage u set mocks_used = v_used + 1, updated_at = now() where u.sprint_key = v_key;
  end if;
  return query select 'ok'::text, v_id, v_number, v_used;
end;
$$;

-- Removes a session whose first question could not be produced, and gives the mock back to the
-- purchase it was booked on. Only sessions without an answer: a started interview stays counted.
create function public.interview_discard_session(p_session uuid) returns boolean
language plpgsql set search_path = '' as $$
declare
  v_key text;
begin
  delete from public.interview_sessions s
  where s.id = p_session
    and not exists (select 1 from public.interview_messages m where m.session_id = s.id and m.role = 'user')
  returning s.sprint_key into v_key;
  if not found then return false; end if;
  if v_key is not null then
    update public.sprint_usage u set mocks_used = greatest(u.mocks_used - 1, 0), updated_at = now() where u.sprint_key = v_key;
  end if;
  return true;
end;
$$;

revoke all on function public.interview_discard_session(uuid) from public, anon, authenticated;
grant execute on function public.interview_discard_session(uuid) to service_role;

-- 2. A part of the daily budget is kept for paying users --------------------------------------

alter table public.ai_budget_daily
  add column free_cost_usd numeric(12, 6) not null default 0 check (free_cost_usd >= 0);
-- True when the call was made by an account without running paid access.
alter table public.ai_usage add column free_tier boolean not null default false;

drop function public.ai_reserve_call(uuid, uuid, text, numeric, integer, integer, numeric, numeric, integer);

-- As before, plus p_global_free_cost_day: what all accounts without paid access may spend
-- together per UTC day. They are refused at that amount, paying users only at p_global_cost_day.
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
  p_global_calls_day integer,
  p_global_free_cost_day numeric
) returns table (status text, call_id bigint, retry_after integer)
language plpgsql set search_path = '' as $$
declare
  v_minute integer;
  v_day integer;
  v_cost numeric;
  v_today date := (now() at time zone 'utc')::date;
  v_calls integer;
  v_spent numeric;
  v_free_spent numeric;
  v_free boolean;
  v_id bigint;
begin
  -- A missing limit must never mean "no limit".
  if p_user is null or p_feature is null or p_reserve_usd is null or p_reserve_usd < 0
    or p_per_minute is null or p_per_day is null or p_user_cost_day is null
    or p_global_cost_day is null or p_global_calls_day is null or p_global_free_cost_day is null then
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

  -- An account counts as paying while its access runs. Anything else, also a missing profile, is free.
  v_free := not exists (
    select 1 from public.profiles p
    where p.id = p_user and p.is_premium and (p.premium_until is null or p.premium_until > now())
  );

  -- The row lock on today's budget row makes the app-wide check exact across all users.
  insert into public.ai_budget_daily (day) values (v_today) on conflict (day) do nothing;
  select b.calls, b.cost_usd, b.free_cost_usd into v_calls, v_spent, v_free_spent
  from public.ai_budget_daily b where b.day = v_today for update;
  if v_calls >= p_global_calls_day or v_spent + p_reserve_usd > p_global_cost_day
    or (v_free and v_free_spent + p_reserve_usd > p_global_free_cost_day) then
    return query select 'global_budget'::text, null::bigint,
      greatest(60, extract(epoch from ((v_today + 1)::timestamp - (now() at time zone 'utc')))::integer);
    return;
  end if;
  update public.ai_budget_daily b set
    calls = b.calls + 1,
    cost_usd = b.cost_usd + p_reserve_usd,
    free_cost_usd = b.free_cost_usd + case when v_free then p_reserve_usd else 0 end
  where b.day = v_today;

  insert into public.ai_usage (user_id, feature, model, cost_usd, session_id, status, free_tier)
  values (p_user, p_feature, 'pending', p_reserve_usd, p_session, 'reserved', v_free)
  returning id into v_id;
  return query select 'ok'::text, v_id, 0;
end;
$$;

revoke all on function public.ai_reserve_call(uuid, uuid, text, numeric, integer, integer, numeric, numeric, integer, numeric) from public, anon, authenticated;
grant execute on function public.ai_reserve_call(uuid, uuid, text, numeric, integer, integer, numeric, numeric, integer, numeric) to service_role;

create or replace function public.ai_settle_call(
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
  v_free boolean;
  v_cost numeric := greatest(coalesce(p_cost_usd, 0), 0);
begin
  select u.cost_usd, (u.created_at at time zone 'utc')::date, u.free_tier into v_reserved, v_day, v_free
  from public.ai_usage u where u.id = p_call and u.status = 'reserved' for update;
  if not found then return; end if;

  update public.ai_usage u set
    model = coalesce(p_model, u.model),
    input_tokens = greatest(coalesce(p_input_tokens, 0), 0),
    output_tokens = greatest(coalesce(p_output_tokens, 0), 0),
    cost_usd = v_cost,
    status = case when p_ok then 'done' else 'failed' end
  where u.id = p_call;

  update public.ai_budget_daily b set
    cost_usd = greatest(b.cost_usd + v_cost - v_reserved, 0),
    free_cost_usd = case when v_free then greatest(b.free_cost_usd + v_cost - v_reserved, 0) else b.free_cost_usd end
  where b.day = v_day;
end;
$$;

-- 3. Rights nothing uses ------------------------------------------------------------------------
-- Supabase gives every role every right on new tables and relies on RLS to stop them. RLS does
-- its job here (tested), but a right that is not there cannot be opened by a wrong policy.
-- The app never talks to the database without a signed-in user.
revoke all on public.profiles, public.lesson_progress, public.interview_sessions,
  public.interview_messages, public.ai_usage from anon;

-- Signed-in users: profiles are read and a few columns updated; lessons are read, added and
-- updated; interviews, messages and the cost log are only read (the Edge Functions write them).
revoke insert, delete, truncate, references, trigger on public.profiles from authenticated;
revoke delete, truncate, references, trigger on public.lesson_progress from authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.interview_sessions, public.interview_messages, public.ai_usage from authenticated;
