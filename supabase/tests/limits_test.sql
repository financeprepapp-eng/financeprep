-- Rules of the atomic limit functions (migration 20261226000000). Run after rls_test.sql, as the
-- service role, the way the Edge Functions call them. Fails (raises) if a rule is broken.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'limits1@test.dev'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'limits2@test.dev');
delete from public.ai_budget_daily;
set role service_role;

do $$
declare
  u1 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000001';
  u2 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000002';
  r record;
  s1 uuid;
  s2 uuid;
  call1 bigint;
  n integer;
begin
  -- Sessions: quota, numbering, cap on open sessions.
  select * into r from public.interview_start_session(u1, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null);
  if r.status <> 'ok' or r.mock_number <> 1 or r.used <> 0 then raise exception 'first free mock refused: %', r; end if;
  s1 := r.session_id;
  select * into r from public.interview_start_session(u1, 'v1', 'pe', null, null, 'text', 'English', 1, null, null, null);
  if r.status <> 'limit' or r.session_id is not null then raise exception 'second free mock allowed: %', r; end if;
  -- A window that starts later (new sprint) does not count older sessions.
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 5, now() + interval '1 second', 2, 90);
  if r.status <> 'ok' or r.mock_number <> 1 then raise exception 'sprint window wrong: %', r; end if;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90);
  if r.status <> 'ok' or r.mock_number <> 2 or r.used <> 2 then raise exception 'numbering wrong: %', r; end if;
  s2 := r.session_id;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90);
  if r.status <> 'active_session' then raise exception 'third open v2 session allowed: %', r; end if;
  -- Idle sessions are closed and free the slot.
  update public.interview_sessions set created_at = now() - interval '2 hours' where id = s2;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90);
  if r.status <> 'ok' then raise exception 'idle session not closed: %', r; end if;
  if (select end_reason from public.interview_sessions where id = s2) <> 'abandoned' then raise exception 'idle session not marked abandoned'; end if;
  begin
    perform * from public.interview_start_session(u1, 'v1', 'ib', null, null, 'text', 'English', null, null, null, null);
    raise exception 'start without a limit accepted';
  exception when raise_exception then
    if sqlerrm not like '%missing argument%' then raise; end if;
  end;

  -- One reply or finish per session at a time.
  if not public.interview_lock_session(s1, u1, 60) then raise exception 'free session not lockable'; end if;
  if public.interview_lock_session(s1, u1, 60) then raise exception 'session locked twice'; end if;
  if public.interview_lock_session(s1, u2, 60) then raise exception 'foreign session locked'; end if;
  perform public.interview_unlock_session(s1);
  if public.interview_lock_session(s1, u2, 60) then raise exception 'foreign session locked after unlock'; end if;
  if not public.interview_lock_session(s1, u1, 60) then raise exception 'unlock did not free the session'; end if;
  -- A lock left behind by a crashed request expires.
  update public.interview_sessions set busy_until = clock_timestamp() - interval '1 second' where id = s1;
  if not public.interview_lock_session(s1, u1, 60) then raise exception 'expired lock still holds'; end if;

  if public.interview_add_flag(s1) <> 1 or public.interview_add_flag(s1) <> 2 then raise exception 'flag counter wrong'; end if;

  -- Calls: per-minute limit, booking, settlement.
  for i in 1..3 loop
    select * into r from public.ai_reserve_call(u1, s1, 'recruiter', 0.08, 3, 100, 10, 100, 1000);
    if r.status <> 'ok' or r.call_id is null then raise exception 'call % refused: %', i, r; end if;
    if i = 1 then call1 := r.call_id; end if;
  end loop;
  select * into r from public.ai_reserve_call(u1, s1, 'recruiter', 0.08, 3, 100, 10, 100, 1000);
  if r.status <> 'rate_minute' or r.call_id is not null or r.retry_after <> 60 then raise exception 'per-minute limit not enforced: %', r; end if;
  -- Another user is not affected.
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 3, 100, 10, 100, 1000);
  if r.status <> 'ok' then raise exception 'limit of one user hit another: %', r; end if;

  if (select count(*) from public.ai_usage where user_id = u1 and status = 'reserved' and cost_usd = 0.08 and model = 'pending') <> 3 then raise exception 'bookings not in the ledger'; end if;
  if (select cost_usd from public.ai_budget_daily where day = (now() at time zone 'utc')::date) <> 0.32 then raise exception 'budget does not include bookings'; end if;
  if (select calls from public.ai_budget_daily where day = (now() at time zone 'utc')::date) <> 4 then raise exception 'budget call count wrong'; end if;

  perform public.ai_settle_call(call1, 'claude-sonnet-5-5', 2500, 400, 0.009, true);
  select * into r from public.ai_usage where id = call1;
  if r.status <> 'done' or r.cost_usd <> 0.009 or r.input_tokens <> 2500 or r.model <> 'claude-sonnet-5-5' then raise exception 'settle wrong: %', r; end if;
  if (select cost_usd from public.ai_budget_daily where day = (now() at time zone 'utc')::date) <> 0.249 then raise exception 'budget not corrected by settle'; end if;
  -- Settling twice changes nothing.
  perform public.ai_settle_call(call1, 'x', 1, 1, 5, true);
  if (select cost_usd from public.ai_usage where id = call1) <> 0.009 then raise exception 'call settled twice'; end if;
  -- A failed call costs nothing but stays in the ledger as a call.
  perform public.ai_settle_call(call1 + 1, null, 0, 0, 0, false);
  if (select status || ':' || cost_usd::text from public.ai_usage where id = call1 + 1) <> 'failed:0.000000' then raise exception 'failed call wrong'; end if;
  -- A negative cost cannot lower the budget.
  perform public.ai_settle_call(call1 + 2, 'm', 0, 0, -50, true);
  if (select cost_usd from public.ai_usage where id = call1 + 2) <> 0 then raise exception 'negative cost accepted'; end if;

  -- Per-day call limit and per-day cost cap of one user.
  select * into r from public.ai_reserve_call(u1, null, 'recruiter', 0.08, 100, 3, 10, 100, 1000);
  if r.status <> 'rate_day' then raise exception 'per-day limit not enforced: %', r; end if;
  select * into r from public.ai_reserve_call(u1, null, 'recruiter', 0.08, 100, 100, 0.009, 100, 1000);
  if r.status <> 'cost_day' then raise exception 'per-day cost cap not enforced: %', r; end if;

  -- App-wide daily budget: cost and number of calls, across users.
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, 0.1, 1000);
  if r.status <> 'global_budget' or r.retry_after < 60 then raise exception 'app-wide cost budget not enforced: %', r; end if;
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, 100, 4);
  if r.status <> 'global_budget' then raise exception 'app-wide call budget not enforced: %', r; end if;
  select count(*) into n from public.ai_usage where user_id = u2;
  if n <> 1 then raise exception 'refused calls left ledger rows'; end if;

  -- A missing limit is an error, never "no limit".
  begin
    perform * from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, null, 1000);
    raise exception 'call without an app-wide budget accepted';
  exception when raise_exception then
    if sqlerrm not like '%missing argument%' then raise; end if;
  end;
end $$;

reset role;
select 'Limit tests passed' as result;
