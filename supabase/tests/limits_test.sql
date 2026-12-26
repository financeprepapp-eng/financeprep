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
  select * into r from public.interview_start_session(u1, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, null);
  if r.status <> 'ok' or r.mock_number <> 1 or r.used <> 0 then raise exception 'first free mock refused: %', r; end if;
  s1 := r.session_id;
  select * into r from public.interview_start_session(u1, 'v1', 'pe', null, null, 'text', 'English', 1, null, null, null, null);
  if r.status <> 'limit' or r.session_id is not null then raise exception 'second free mock allowed: %', r; end if;
  -- A window that starts later (new sprint) does not count older sessions.
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 5, now() + interval '1 second', 2, 90, null);
  if r.status <> 'ok' or r.mock_number <> 1 then raise exception 'sprint window wrong: %', r; end if;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90, null);
  if r.status <> 'ok' or r.mock_number <> 2 or r.used <> 2 then raise exception 'numbering wrong: %', r; end if;
  s2 := r.session_id;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90, null);
  if r.status <> 'active_session' then raise exception 'third open v2 session allowed: %', r; end if;
  -- Idle sessions are closed and free the slot.
  update public.interview_sessions set created_at = now() - interval '2 hours' where id = s2;
  select * into r from public.interview_start_session(u1, 'v2', 'ib', 'ib', 'short', 'text', 'English', 50, null, 2, 90, null);
  if r.status <> 'ok' then raise exception 'idle session not closed: %', r; end if;
  if (select end_reason from public.interview_sessions where id = s2) <> 'abandoned' then raise exception 'idle session not marked abandoned'; end if;
  begin
    perform * from public.interview_start_session(u1, 'v1', 'ib', null, null, 'text', 'English', null, null, null, null, null);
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

-- Deleting an account and signing up again with the same email does not reset the free mock (H2).
reset role;
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000003', 'again@test.dev'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'again@test.dev'),
  ('aaaaaaaa-0000-0000-0000-000000000005', 'never@test.dev');
set role service_role;
do $$
declare
  a1 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000003';
  a2 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000004';
  a3 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000005';
  h constant text := repeat('ab', 32);
  h3 constant text := repeat('cd', 32);
  r record;
begin
  select * into r from public.interview_start_session(a1, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, h);
  if r.status <> 'ok' then raise exception 'free mock of the first account refused: %', r; end if;
  if public.account_record_deletion(a1, h) <> 1 then raise exception 'deletion record wrong'; end if;
  -- A retried deletion does not count twice.
  if public.account_record_deletion(a1, h) <> 1 then raise exception 'retried deletion counted twice'; end if;

  select * into r from public.interview_start_session(a2, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, h);
  if r.status <> 'limit' or r.used <> 1 then raise exception 'free mock handed out again after delete + re-register: %', r; end if;
  select * into r from public.interview_start_session(a2, 'v2', 'ib', 'ib', 'short', 'text', 'English', 1, null, 2, 90, h);
  if r.status <> 'limit' then raise exception 'free mock handed out again (v2): %', r; end if;
  -- A bought sprint (window with a start date) is not affected by the old account.
  select * into r from public.interview_start_session(a2, 'v1', 'ib', null, null, 'text', 'English', 5, now() - interval '1 hour', null, null, h);
  if r.status <> 'ok' or r.used <> 0 then raise exception 'sprint blocked by a deleted account: %', r; end if;
  -- The second deletion adds its own mock to the record.
  if public.account_record_deletion(a2, h) <> 2 then raise exception 'second deletion not added'; end if;

  -- An account that never used a mock leaves no record.
  if public.account_record_deletion(a3, h3) <> 0 then raise exception 'record for an unused account'; end if;
  if exists (select 1 from public.deleted_account_usage where email_hash = h3) then raise exception 'hash stored for an unused account'; end if;
  -- Another email is not affected.
  select * into r from public.interview_start_session(a3, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, h3);
  if r.status <> 'ok' then raise exception 'other email blocked: %', r; end if;

  -- Records older than a year no longer count and are removed by the next deletion.
  update public.deleted_account_usage set deleted_at = now() - interval '13 months' where email_hash = h;
  delete from public.interview_sessions where user_id = a2;
  select * into r from public.interview_start_session(a2, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, h);
  if r.status <> 'ok' then raise exception 'expired record still counts: %', r; end if;
  perform public.account_record_deletion(a3, h3);
  if exists (select 1 from public.deleted_account_usage where email_hash = h) then raise exception 'expired record not purged'; end if;

  begin
    insert into public.deleted_account_usage (email_hash, mocks_used) values ('someone@example.com', 1);
    raise exception 'plain email accepted as hash';
  exception when check_violation then null;
  end;
end $$;

reset role;

-- A sprint restored on a new account after deletion continues with the mocks already used.
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000011', 'sprint@test.dev'),
  ('aaaaaaaa-0000-0000-0000-000000000012', 'sprint@test.dev'),
  ('aaaaaaaa-0000-0000-0000-000000000013', 'sprint@test.dev');
update public.profiles set is_premium = true, plan = 'sprint', sprint_started_at = '2026-12-20T10:00:00Z', premium_until = '2027-01-17T10:00:00Z'
  where id in ('aaaaaaaa-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-000000000012');
set role service_role;
do $$
declare
  s1 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000011';
  s2 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000012';
  s3 constant uuid := 'aaaaaaaa-0000-0000-0000-000000000013';
  h constant text := repeat('ef', 32);
  sprint constant timestamptz := '2026-12-20T10:00:00Z';
  r record;
begin
  for i in 1..3 loop
    select * into r from public.interview_start_session(s1, 'v1', 'ib', null, null, 'text', 'English', 5, sprint, null, null, h);
    if r.status <> 'ok' then raise exception 'sprint mock % refused: %', i, r; end if;
  end loop;
  if public.account_record_deletion(s1, h) <> 3 then raise exception 'sprint deletion record wrong'; end if;
  if public.account_record_deletion(s1, h) <> 3 then raise exception 'retried sprint deletion counted twice'; end if;
  if (select sprint_mocks from public.deleted_account_usage where email_hash = h) <> 3 then raise exception 'sprint mocks not recorded'; end if;

  -- Same sprint restored on the second account: 2 of 5 left.
  select * into r from public.interview_start_session(s2, 'v1', 'ib', null, null, 'text', 'English', 5, sprint, null, null, h);
  if r.status <> 'ok' or r.used <> 3 then raise exception 'restored sprint did not continue: %', r; end if;
  select * into r from public.interview_start_session(s2, 'v1', 'ib', null, null, 'text', 'English', 5, sprint, null, null, h);
  if r.status <> 'ok' then raise exception 'fifth sprint mock refused: %', r; end if;
  select * into r from public.interview_start_session(s2, 'v1', 'ib', null, null, 'text', 'English', 5, sprint, null, null, h);
  if r.status <> 'limit' or r.used <> 5 then raise exception 'sprint mocks handed out again after delete + restore: %', r; end if;
  -- A new sprint (bought later) starts at zero.
  select * into r from public.interview_start_session(s2, 'v1', 'ib', null, null, 'text', 'English', 5, now() + interval '1 second', null, null, h);
  if r.status <> 'ok' or r.used <> 0 then raise exception 'new sprint blocked by the old one: %', r; end if;
  delete from public.interview_sessions where id = r.session_id;

  if public.account_record_deletion(s2, h) <> 5 then raise exception 'second sprint deletion wrong'; end if;
  if (select sprint_mocks from public.deleted_account_usage where email_hash = h) <> 5 then raise exception 'sprint mocks not added up'; end if;
  -- A third account without a purchase gets no free mock, and deleting it keeps the sprint record.
  select * into r from public.interview_start_session(s3, 'v1', 'ib', null, null, 'text', 'English', 1, null, null, null, h);
  if r.status <> 'limit' then raise exception 'free mock after two deleted accounts: %', r; end if;
  perform public.account_record_deletion(s3, h);
  if (select sprint_mocks || ':' || mocks_used from public.deleted_account_usage where email_hash = h) <> '5:5' then raise exception 'sprint record lost'; end if;
end $$;
reset role;

-- Age confirmation is stored on the account (M7).
insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000006', 'age-yes@test.dev', '{"age_confirmed": true}'),
  ('aaaaaaaa-0000-0000-0000-000000000007', 'age-no@test.dev', '{"age_confirmed": "yes"}'),
  ('aaaaaaaa-0000-0000-0000-000000000008', 'age-none@test.dev', null);
do $$ begin
  if (select age_confirmed_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000006') is null then raise exception 'sign-up confirmation not stored'; end if;
  if (select count(*) from public.profiles where id in ('aaaaaaaa-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-000000000008') and age_confirmed_at is null) <> 2 then raise exception 'confirmation stored without a clear yes'; end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000008', false);
do $$
declare
  t1 timestamptz;
begin
  begin
    update public.profiles set age_confirmed_at = now() where id = 'aaaaaaaa-0000-0000-0000-000000000008';
    raise exception 'user wrote the age confirmation directly';
  exception when insufficient_privilege then null;
  end;
  t1 := public.confirm_age();
  if t1 is null then raise exception 'confirm_age did not store'; end if;
  if public.confirm_age() <> t1 then raise exception 'confirm_age changed an existing confirmation'; end if;
end $$;
reset role;
do $$ begin
  if (select age_confirmed_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000007') is not null then raise exception 'confirm_age touched another user'; end if;
end $$;
set role anon;
do $$ begin
  begin
    perform public.confirm_age();
    raise exception 'anon confirmed an age';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- One account cannot fill the table with invented lessons (M4).
set role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000008', false);
insert into public.lesson_progress (user_id, lesson_id, score, xp)
  select 'aaaaaaaa-0000-0000-0000-000000000008', 'ok-' || g, 1, 10 from generate_series(1, 2000) g;
do $$ begin
  begin
    insert into public.lesson_progress (user_id, lesson_id, score, xp) values ('aaaaaaaa-0000-0000-0000-000000000008', 'one-too-many', 1, 10);
    raise exception 'row cap not enforced for a single insert';
  exception when program_limit_exceeded then null;
  end;
  begin
    insert into public.lesson_progress (user_id, lesson_id, score, xp)
      select 'aaaaaaaa-0000-0000-0000-000000000008', 'junk-' || g, 0, 0 from generate_series(1, 5000) g;
    raise exception 'row cap not enforced for a bulk insert';
  exception when program_limit_exceeded then null;
  end;
  -- Updating existing lessons (a normal sync) still works at the cap.
  insert into public.lesson_progress (user_id, lesson_id, score, xp) values ('aaaaaaaa-0000-0000-0000-000000000008', 'ok-1', 1, 15)
    on conflict (user_id, lesson_id) do update set xp = excluded.xp;
  if (select count(*) from public.lesson_progress where user_id = 'aaaaaaaa-0000-0000-0000-000000000008') <> 2000 then raise exception 'row count wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-0000-0000-000000000007', false);
insert into public.lesson_progress (user_id, lesson_id, score, xp) values ('aaaaaaaa-0000-0000-0000-000000000007', 'f1-l1', 1, 15);
reset role;

select 'Limit tests passed' as result;
