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
    select * into r from public.ai_reserve_call(u1, s1, 'recruiter', 0.08, 3, 100, 10, 100, 1000, 1000000);
    if r.status <> 'ok' or r.call_id is null then raise exception 'call % refused: %', i, r; end if;
    if i = 1 then call1 := r.call_id; end if;
  end loop;
  select * into r from public.ai_reserve_call(u1, s1, 'recruiter', 0.08, 3, 100, 10, 100, 1000, 1000000);
  if r.status <> 'rate_minute' or r.call_id is not null or r.retry_after <> 60 then raise exception 'per-minute limit not enforced: %', r; end if;
  -- Another user is not affected.
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 3, 100, 10, 100, 1000, 1000000);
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
  select * into r from public.ai_reserve_call(u1, null, 'recruiter', 0.08, 100, 3, 10, 100, 1000, 1000000);
  if r.status <> 'rate_day' then raise exception 'per-day limit not enforced: %', r; end if;
  select * into r from public.ai_reserve_call(u1, null, 'recruiter', 0.08, 100, 100, 0.009, 100, 1000, 1000000);
  if r.status <> 'cost_day' then raise exception 'per-day cost cap not enforced: %', r; end if;

  -- App-wide daily budget: cost and number of calls, across users.
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, 0.1, 1000, 1000000);
  -- Here unsettled calls fill it, so the wait is short (see the last block of this file).
  if r.status <> 'global_budget' or r.retry_after <> 20 then raise exception 'app-wide cost budget not enforced: %', r; end if;
  select * into r from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, 100, 4, 1000000);
  if r.status <> 'global_budget' then raise exception 'app-wide call budget not enforced: %', r; end if;
  select count(*) into n from public.ai_usage where user_id = u2;
  if n <> 1 then raise exception 'refused calls left ledger rows'; end if;

  -- A missing limit is an error, never "no limit".
  begin
    perform * from public.ai_reserve_call(u2, null, 'recruiter', 0.08, 100, 100, 10, null, 1000, 1000000);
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

-- Second security review 2026-12-28 -----------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-0000000000f1', 'buyer@test.dev'),
  ('aaaaaaaa-0000-0000-0000-0000000000f2', 'second@test.dev'),
  ('aaaaaaaa-0000-0000-0000-0000000000f3', 'third@test.dev'),
  ('aaaaaaaa-0000-0000-0000-0000000000f4', 'free@test.dev');
delete from public.ai_budget_daily;
set role service_role;

-- A sprint's mocks belong to the purchase. Moving it to another account ("Restore purchases"),
-- or deleting the account and restoring it under a new email, does not refill them.
do $$
declare
  a constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f1';
  b constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f2';
  c constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f3';
  t0 constant timestamptz := now() - interval '1 day';
  r record;
  s uuid;
begin
  update public.profiles set is_premium = true, premium_until = t0 + interval '28 days', plan = 'sprint',
    sprint_started_at = t0, sprint_key = 'app_store:1001' where id = a;
  for i in 1..4 loop
    select * into r from public.interview_start_session(a, 'v1', 'ib', null, null, 'text', 'English', 5, t0, null, null, null);
    if r.status <> 'ok' or r.used <> i - 1 then raise exception 'sprint mock % refused: %', i, r; end if;
  end loop;
  if (select mocks_used from public.sprint_usage where sprint_key = 'app_store:1001') <> 4 then raise exception 'purchase ledger wrong'; end if;

  -- The purchase moves to account B (what the webhook writes on a TRANSFER).
  update public.profiles set is_premium = false, premium_until = null, plan = null where id = a;
  update public.profiles set is_premium = true, premium_until = t0 + interval '28 days', plan = 'sprint',
    sprint_started_at = t0, sprint_key = 'app_store:1001' where id = b;
  select * into r from public.interview_start_session(b, 'v1', 'ib', null, null, 'text', 'English', 5, t0, null, null, null);
  if r.status <> 'ok' or r.used <> 4 then raise exception 'receiver does not continue the count: %', r; end if;
  s := r.session_id;
  select * into r from public.interview_start_session(b, 'v1', 'ib', null, null, 'text', 'English', 5, t0, null, null, null);
  if r.status <> 'limit' or r.used <> 5 then raise exception 'moved sprint gave a sixth mock: %', r; end if;

  -- A session that never produced a first question gives the mock back, once.
  if not public.interview_discard_session(s) then raise exception 'empty session not discarded'; end if;
  if public.interview_discard_session(s) then raise exception 'session discarded twice'; end if;
  if (select mocks_used from public.sprint_usage where sprint_key = 'app_store:1001') <> 4 then raise exception 'discard did not give the mock back'; end if;
  select * into r from public.interview_start_session(b, 'v1', 'ib', null, null, 'text', 'English', 5, t0, null, null, null);
  if r.status <> 'ok' then raise exception 'mock not usable after discard: %', r; end if;
  -- An interview that was answered stays counted.
  insert into public.interview_messages (session_id, user_id, role, content) values (r.session_id, b, 'user', 'x');
  if public.interview_discard_session(r.session_id) then raise exception 'answered session discarded'; end if;

  -- Both accounts are deleted; a third one with another email restores the purchase.
  reset role;
  delete from auth.users where id in (a, b);
  set role service_role;
  update public.profiles set is_premium = true, premium_until = t0 + interval '28 days', plan = 'sprint',
    sprint_started_at = t0, sprint_key = 'app_store:1001' where id = c;
  select * into r from public.interview_start_session(c, 'v2', 'ib', 'ib', 'short', 'text', 'English', 5, t0, 2, 90, null);
  if r.status <> 'limit' then raise exception 'restore after deletion gave new mocks: %', r; end if;

  -- A second purchase is a new allowance.
  update public.profiles set sprint_started_at = now() - interval '1 minute', sprint_key = 'app_store:1002' where id = c;
  select * into r from public.interview_start_session(c, 'v2', 'ib', 'ib', 'short', 'text', 'English', 5, now() - interval '1 minute', 2, 90, null);
  if r.status <> 'ok' or r.used <> 0 then raise exception 'new purchase refused: %', r; end if;
end $$;

-- Free accounts only get a part of the app-wide budget; paying users can use all of it.
do $$
declare
  paid constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f3';
  free constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f4';
  r record;
  id1 bigint;
  b record;
begin
  delete from public.ai_budget_daily;
  -- Budget 1.00 a day, 0.20 of it for free accounts, 0.08 per call.
  select * into r from public.ai_reserve_call(free, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'ok' then raise exception 'first free call refused: %', r; end if;
  id1 := r.call_id;
  select * into r from public.ai_reserve_call(free, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'ok' then raise exception 'second free call refused: %', r; end if;
  select * into r from public.ai_reserve_call(free, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'global_budget' then raise exception 'free accounts passed their part of the budget: %', r; end if;
  -- The paying user is still served.
  select * into r from public.ai_reserve_call(paid, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'ok' then raise exception 'paying user locked out by free accounts: %', r; end if;
  select * into b from public.ai_budget_daily;
  if b.cost_usd <> 0.24 or b.free_cost_usd <> 0.16 then raise exception 'budget booking wrong: %', b; end if;
  -- Settling a free call frees its part again.
  perform public.ai_settle_call(id1, 'm', 10, 10, 0.01, true);
  select * into b from public.ai_budget_daily;
  if b.cost_usd <> 0.17 or b.free_cost_usd <> 0.09 then raise exception 'settlement wrong: %', b; end if;
  select * into r from public.ai_reserve_call(free, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'ok' then raise exception 'free call refused after settlement: %', r; end if;
  -- Expired access counts as free.
  update public.profiles set premium_until = now() - interval '1 second' where id = paid;
  select * into r from public.ai_reserve_call(paid, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.2);
  if r.status <> 'global_budget' then raise exception 'expired access used the paid part: %', r; end if;
  begin
    perform * from public.ai_reserve_call(free, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, null);
    raise exception 'call without the free part accepted';
  exception when raise_exception then
    if sqlerrm not like '%missing argument%' then raise; end if;
  end;
end $$;
reset role;

-- Rights nothing uses are gone: no access without sign-in, no client writes to server tables.
do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'lesson_progress', 'interview_sessions', 'interview_messages', 'ai_usage', 'sprint_usage', 'ai_budget_daily', 'deleted_account_usage'] loop
    if has_table_privilege('anon', 'public.' || t, 'select') or has_table_privilege('anon', 'public.' || t, 'insert')
      or has_table_privilege('anon', 'public.' || t, 'update') or has_table_privilege('anon', 'public.' || t, 'delete')
      or has_table_privilege('anon', 'public.' || t, 'truncate') then
      raise exception 'anon has rights on %', t;
    end if;
    if has_table_privilege('authenticated', 'public.' || t, 'truncate') or has_table_privilege('authenticated', 'public.' || t, 'delete') then
      raise exception 'authenticated can delete or truncate %', t;
    end if;
  end loop;
  foreach t in array array['interview_sessions', 'interview_messages', 'ai_usage', 'sprint_usage'] loop
    if has_table_privilege('authenticated', 'public.' || t, 'insert') or has_table_privilege('authenticated', 'public.' || t, 'update') then
      raise exception 'authenticated can write %', t;
    end if;
  end loop;
  if has_column_privilege('authenticated', 'public.profiles', 'sprint_key', 'update') then raise exception 'users can set their sprint key'; end if;
  if has_function_privilege('authenticated', 'public.interview_discard_session(uuid)', 'execute')
    or has_function_privilege('anon', 'public.interview_discard_session(uuid)', 'execute') then
    raise exception 'clients can discard sessions';
  end if;
end $$;

-- A budget that is only full of running calls answers "in a moment", a spent one "tomorrow".
set role service_role;
do $$
declare
  u constant uuid := 'aaaaaaaa-0000-0000-0000-0000000000f4';
  r record;
  id1 bigint;
begin
  delete from public.ai_budget_daily;
  delete from public.ai_usage where user_id = u;
  -- Estimates left open by the tests above are not part of the fresh budget row.
  update public.ai_usage set status = 'failed' where status = 'reserved';
  select * into r from public.ai_reserve_call(u, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.1);
  if r.status <> 'ok' then raise exception 'first call refused: %', r; end if;
  id1 := r.call_id;
  select * into r from public.ai_reserve_call(u, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.1);
  if r.status <> 'global_budget' or r.retry_after <> 20 then raise exception 'running call should mean a short wait: %', r; end if;
  -- An estimate nobody settled for five minutes no longer counts as running.
  update public.ai_usage set created_at = now() - interval '6 minutes' where id = id1;
  select * into r from public.ai_reserve_call(u, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.1);
  if r.status <> 'global_budget' or r.retry_after < 60 then raise exception 'stale estimate treated as running: %', r; end if;
  update public.ai_usage set created_at = now() where id = id1;
  -- Really spent: wait until the next day.
  perform public.ai_settle_call(id1, 'm', 1, 1, 0.09, true);
  select * into r from public.ai_reserve_call(u, null, 'recruiter', 0.08, 100, 100, 10, 1, 1000, 0.1);
  if r.status <> 'global_budget' or r.retry_after < 60 then raise exception 'spent budget should wait for tomorrow: %', r; end if;
end $$;
reset role;

select 'Limit tests passed' as result;
