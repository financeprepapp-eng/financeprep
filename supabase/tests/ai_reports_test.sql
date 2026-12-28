-- Run after stub.sql and the migrations.
-- Fails (raises) if a report can be written for someone else, read by someone else or flooded.
\set ON_ERROR_STOP on
create function pg_temp.expect(got text, want text, what text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception '%: got %, expected %', what, got, want; end if;
end $$;

insert into auth.users (id, email) values
  ('a1a1a1a1-1111-1111-1111-111111111111', 'report-a@test.dev'),
  ('b2b2b2b2-2222-2222-2222-222222222222', 'report-b@test.dev');

-- A session of user A with two answers of the interviewer, and one of user B.
insert into public.interview_sessions (id, user_id, path, mock_number, feedback) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a1a1a1a1-1111-1111-1111-111111111111', 'ib', 7, '{"summary": "ok"}'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'b2b2b2b2-2222-2222-2222-222222222222', 'ib', 7, null);
insert into public.interview_messages (session_id, user_id, role, content) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a1a1a1a1-1111-1111-1111-111111111111', 'assistant', 'first question'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a1a1a1a1-1111-1111-1111-111111111111', 'user', 'my answer'),
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a1a1a1a1-1111-1111-1111-111111111111', 'assistant', 'second question'),
  ('bbbbbbbb-0000-0000-0000-000000000001', 'b2b2b2b2-2222-2222-2222-222222222222', 'assistant', 'question for B');

-- Not signed in: no way in.
set role anon;
do $$
declare s text;
begin
  foreach s in array array[
    'select * from public.ai_reports', 'select * from public.ai_report_review',
    'select public.ai_report(''aaaaaaaa-0000-0000-0000-000000000001'', 0, ''wrong'')'
  ] loop
    begin
      execute s;
      raise exception 'anon could run: %', s;
    exception when insufficient_privilege then null;
    end;
  end loop;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', 'a1a1a1a1-1111-1111-1111-111111111111', false);
do $$
declare s text;
begin
  -- Direct writes and the operator's view are closed.
  foreach s in array array[
    'insert into public.ai_reports (user_id, session_id, target, reason) values (''a1a1a1a1-1111-1111-1111-111111111111'', ''aaaaaaaa-0000-0000-0000-000000000001'', ''feedback'', ''wrong'')',
    'update public.ai_reports set note = ''x''', 'delete from public.ai_reports',
    'select * from public.ai_report_review'
  ] loop
    begin
      execute s;
      raise exception 'user could run: %', s;
    exception when insufficient_privilege then null;
    end;
  end loop;

  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', 1, 'wrong', '  the multiple is wrong  '), 'ok', 'report second answer');
  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', 1, 'harmful'), 'ok', 'same answer again');
  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', null, 'other', repeat('x', 900)), 'ok', 'report feedback');
  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', null, 'other'), 'ok', 'feedback again');
  perform pg_temp.expect((select count(*)::text from public.ai_reports), '2', 'one row per answer and one for the feedback');
  perform pg_temp.expect((select note from public.ai_reports where target = 'message'), 'the multiple is wrong', 'note is trimmed');
  perform pg_temp.expect((select length(note)::text from public.ai_reports where target = 'feedback'), '500', 'note is cut at 500');
  perform pg_temp.expect(
    (select m.content from public.ai_reports r join public.interview_messages m on m.id = r.message_id), 'second question', 'points at the right answer');

  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', 2, 'wrong'), 'invalid', 'answer that does not exist');
  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', -1, 'wrong'), 'invalid', 'negative answer');
  perform pg_temp.expect(public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', 0, 'spam'), 'invalid', 'unknown reason');
  perform pg_temp.expect(public.ai_report('bbbbbbbb-0000-0000-0000-000000000001', 0, 'wrong'), 'invalid', 'session of another user');
end $$;

-- User B sees none of A's reports.
select set_config('request.jwt.claim.sub', 'b2b2b2b2-2222-2222-2222-222222222222', false);
do $$ begin
  perform pg_temp.expect((select count(*)::text from public.ai_reports), '0', 'B reads reports of A');
end $$;
reset role;

-- The operator's view shows the reported text.
do $$ begin
  perform pg_temp.expect((select count(*)::text from public.ai_report_review where reported_text in ('second question', '{"summary": "ok"}')), '2', 'review view');
end $$;

-- Daily limit: 30 reports per user.
insert into public.interview_messages (session_id, user_id, role, content)
  select 'aaaaaaaa-0000-0000-0000-000000000001', 'a1a1a1a1-1111-1111-1111-111111111111', 'assistant', 'q' || g from generate_series(1, 40) g;
set role authenticated;
select set_config('request.jwt.claim.sub', 'a1a1a1a1-1111-1111-1111-111111111111', false);
do $$
declare i integer; r text;
begin
  for i in 2..40 loop
    r := public.ai_report('aaaaaaaa-0000-0000-0000-000000000001', i, 'wrong');
  end loop;
  perform pg_temp.expect(r, 'slow', 'daily limit');
  perform pg_temp.expect((select count(*)::text from public.ai_reports), '30', 'rows at the limit');
end $$;
reset role;

-- Deleting the session or the account removes the reports.
delete from public.interview_sessions where id = 'aaaaaaaa-0000-0000-0000-000000000001';
do $$ begin
  perform pg_temp.expect((select count(*)::text from public.ai_reports), '0', 'reports go with the session');
end $$;

-- ... and with the account.
insert into public.interview_messages (session_id, user_id, role, content) values
  ('bbbbbbbb-0000-0000-0000-000000000001', 'b2b2b2b2-2222-2222-2222-222222222222', 'assistant', 'another question');
set role authenticated;
select set_config('request.jwt.claim.sub', 'b2b2b2b2-2222-2222-2222-222222222222', false);
do $$ begin
  perform pg_temp.expect(public.ai_report('bbbbbbbb-0000-0000-0000-000000000001', 0, 'harmful'), 'ok', 'B reports own answer');
end $$;
reset role;
delete from auth.users where id in ('a1a1a1a1-1111-1111-1111-111111111111', 'b2b2b2b2-2222-2222-2222-222222222222');
do $$ begin
  perform pg_temp.expect((select count(*)::text from public.ai_reports), '0', 'reports go with the account');
end $$;
