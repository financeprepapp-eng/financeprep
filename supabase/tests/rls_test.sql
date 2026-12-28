-- Run after stub.sql and the migrations. Fails (raises) if a policy is wrong.
\set ON_ERROR_STOP on
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@test.dev'),
  ('22222222-2222-2222-2222-222222222222', 'b@test.dev');

do $$ begin
  if (select count(*) from public.profiles) <> 2 then raise exception 'profile trigger did not run'; end if;
end $$;

-- Act as user A.
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);

do $$ begin
  if (select count(*) from public.profiles) <> 1 then raise exception 'A sees other profiles'; end if;
end $$;

update public.profiles set xp = 50, paths = '{ib}' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set xp = 999 where id = '22222222-2222-2222-2222-222222222222'; -- silently affects 0 rows

insert into public.lesson_progress (user_id, lesson_id, score, xp) values
  ('11111111-1111-1111-1111-111111111111', 'f1-l1', 1, 15);

do $$ begin
  begin
    insert into public.lesson_progress (user_id, lesson_id, score, xp)
      values ('22222222-2222-2222-2222-222222222222', 'f1-l1', 1, 15);
    raise exception 'A inserted progress for B';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set is_premium = true where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'A made themselves premium';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.ai_usage (user_id, feature, model) values ('11111111-1111-1111-1111-111111111111', 'x', 'y');
    raise exception 'A wrote ai_usage';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.interview_sessions (user_id, path) values ('11111111-1111-1111-1111-111111111111', 'ib');
    raise exception 'A created an interview session';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Sprint fields are webhook-only, and the cross-user cost summary is not readable.
do $$ begin
  begin
    update public.profiles set purchase_checked_at = null where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'A reset the purchase check';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.claim_purchase_check('11111111-1111-1111-1111-111111111111', 0);
    raise exception 'A claimed a purchase check';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.profiles set plan = 'sprint' where id = '11111111-1111-1111-1111-111111111111';
    raise exception 'A changed their own plan';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.mock_cost_summary;
    raise exception 'A read the cost summary';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;

-- Mock costs: B's session and AI calls are invisible to A.
insert into public.interview_sessions (id, user_id, path, mock_number) values
  ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'ib', 1);
insert into public.ai_usage (user_id, feature, model, cost_usd, session_id) values
  ('22222222-2222-2222-2222-222222222222', 'recruiter', 'm', 0.01, '33333333-3333-3333-3333-333333333333'),
  ('22222222-2222-2222-2222-222222222222', 'recruiter', 'm', 0.02, '33333333-3333-3333-3333-333333333333');
do $$ begin
  if (select cost_usd from public.mock_costs where session_id = '33333333-3333-3333-3333-333333333333') <> 0.03 then
    raise exception 'mock_costs sum wrong';
  end if;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if (select count(*) from public.mock_costs) <> 0 then raise exception 'A sees mock costs of B'; end if;
end $$;
reset role;

do $$ begin
  if (select xp from public.profiles where id = '22222222-2222-2222-2222-222222222222') <> 0 then raise exception 'B was changed by A'; end if;
  if (select xp from public.profiles where id = '11111111-1111-1111-1111-111111111111') <> 50 then raise exception 'A could not update own profile'; end if;
end $$;

-- Interview engine v2: users read what they saw, never the interviewer's private notes.
insert into public.interview_sessions (id, user_id, path, engine, track, length, mock_number) values
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'pe', 'v2', 'pe-paper-lbo', 'short', 1);
insert into public.interview_messages (session_id, user_id, role, content) values
  ('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'assistant', 'What is the MOIC?');
insert into public.interview_message_private (message_id, user_id, data)
  select id, user_id, '{"raw": "{\"note\": \"private\"}"}' from public.interview_messages
  where session_id = '44444444-4444-4444-4444-444444444444';
insert into public.ai_usage (user_id, feature, model, cost_usd, session_id) values
  ('11111111-1111-1111-1111-111111111111', 'interview_interviewer', 'm', 0.004, '44444444-4444-4444-4444-444444444444');
do $$ begin
  if (select sessions from public.interview_track_summary where track = 'pe-paper-lbo') <> 1 then raise exception 'track summary wrong'; end if;
  begin
    insert into public.interview_sessions (user_id, path, engine) values ('11111111-1111-1111-1111-111111111111', 'ib', 'v2');
    raise exception 'v2 session without a track';
  exception when check_violation then null;
  end;
  begin
    insert into public.interview_sessions (user_id, path, engine, track) values ('11111111-1111-1111-1111-111111111111', 'ib', 'v2', 'astrology');
    raise exception 'unknown track accepted';
  exception when check_violation then null;
  end;
end $$;
set role authenticated;
select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', false);
do $$ begin
  if (select count(*) from public.interview_messages where session_id = '44444444-4444-4444-4444-444444444444') <> 1 then
    raise exception 'A cannot read own interview messages';
  end if;
  begin
    perform * from public.interview_message_private;
    raise exception 'A read private interviewer notes';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.ai_reserve_call('11111111-1111-1111-1111-111111111111', null, 'x', 0, 1000, 1000, 1000, 1000, 1000, 1000);
    raise exception 'A booked an AI call';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ai_settle_call(1, 'm', 0, 0, 0, true);
    raise exception 'A settled an AI call';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.interview_start_session('11111111-1111-1111-1111-111111111111', 'v1', 'ib', null, null, 'text', 'English', 1000, null, null, null, null);
    raise exception 'A created a session through the start function';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.interview_lock_session('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 60);
    raise exception 'A locked a session';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.interview_unlock_session('44444444-4444-4444-4444-444444444444');
    raise exception 'A unlocked a session';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.interview_add_flag('44444444-4444-4444-4444-444444444444');
    raise exception 'A changed injection flags';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ai_lock_user('11111111-1111-1111-1111-111111111111');
    raise exception 'A took the user lock';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.account_record_deletion('11111111-1111-1111-1111-111111111111', repeat('a', 64));
    raise exception 'A wrote a deletion record';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.deleted_account_usage;
    raise exception 'A read the deletion records';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.ai_budget_daily;
    raise exception 'A read the app-wide budget';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.interview_track_summary;
    raise exception 'A read the track summary';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.interview_sessions set score = 100, injection_flags = 0 where id = '44444444-4444-4444-4444-444444444444';
    if found then raise exception 'A changed their own score'; end if;
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  if (select count(*) from public.interview_messages where session_id = '44444444-4444-4444-4444-444444444444') <> 0 then
    raise exception 'B reads interview messages of A';
  end if;
end $$;
reset role;

-- Anonymous users see nothing.
set role anon;
do $$ begin
  -- Without sign-in there is no right on the table at all (not only zero rows).
  begin
    perform 1 from public.profiles;
    raise exception 'anon can query profiles';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
-- Account deletion cascades to every user table.
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
do $$ begin
  if exists (select 1 from public.profiles where id = '11111111-1111-1111-1111-111111111111') then raise exception 'profile not deleted'; end if;
  if exists (select 1 from public.lesson_progress where user_id = '11111111-1111-1111-1111-111111111111') then raise exception 'progress not deleted'; end if;
  if exists (select 1 from public.interview_message_private where user_id = '11111111-1111-1111-1111-111111111111') then raise exception 'private interview data not deleted'; end if;
  if exists (select 1 from public.interview_sessions where user_id = '11111111-1111-1111-1111-111111111111') then raise exception 'interview sessions not deleted'; end if;
  -- The cost log stays, without the user and without the session.
  if exists (select 1 from public.ai_usage where user_id = '11111111-1111-1111-1111-111111111111') then raise exception 'cost log still names the user'; end if;
  if not exists (select 1 from public.ai_usage where user_id is null and session_id is null and feature = 'interview_interviewer' and cost_usd = 0.004) then raise exception 'cost log row lost on account deletion'; end if;
end $$;


-- Field tampering: out-of-range values are rejected even on the own row.
set role authenticated;
select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', false);
do $$ begin
  begin
    insert into public.lesson_progress (user_id, lesson_id, score, xp)
      values ('22222222-2222-2222-2222-222222222222', 'f1-l2', 1, 100000);
    raise exception 'B wrote absurd lesson xp';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set paths = '{hacker}' where id = '22222222-2222-2222-2222-222222222222';
    raise exception 'B wrote an unknown path';
  exception when check_violation then null;
  end;
end $$;
reset role;

select 'RLS tests passed' as result;
