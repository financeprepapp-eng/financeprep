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

-- Anonymous users see nothing.
set role anon;
do $$ begin
  if (select count(*) from public.profiles) <> 0 then raise exception 'anon sees profiles'; end if;
end $$;
reset role;
-- Account deletion cascades to every user table.
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
do $$ begin
  if exists (select 1 from public.profiles where id = '11111111-1111-1111-1111-111111111111') then raise exception 'profile not deleted'; end if;
  if exists (select 1 from public.lesson_progress where user_id = '11111111-1111-1111-1111-111111111111') then raise exception 'progress not deleted'; end if;
end $$;

select 'RLS tests passed' as result;
