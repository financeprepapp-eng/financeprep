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
