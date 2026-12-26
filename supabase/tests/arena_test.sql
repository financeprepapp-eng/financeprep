-- Arena: rights, one attempt per week, server clock, points, rankings, rewards.
-- Players 1 to 6 play the quant quiz; 7 has no age confirmation.
insert into auth.users (id, email, raw_user_meta_data)
  select format('dddddddd-0000-0000-0000-%s', lpad(g::text, 12, '0'))::uuid, 'arena' || g || '@test.dev',
    case when g < 7 then '{"age_confirmed": "true"}'::jsonb else '{}'::jsonb end
  from generate_series(1, 7) g;
create function pg_temp.u(g integer) returns uuid language sql as $$ select format('dddddddd-0000-0000-0000-%s', lpad(g::text, 12, '0'))::uuid $$;
create function pg_temp.tpl() returns text[] language sql as $$ select array_agg('t' || g order by g) from generate_series(0, 9) g $$;
create function pg_temp.question(i integer) returns jsonb language sql as $$
  select jsonb_build_object('template', 't' || i, 'prompt', 'Question ' || i, 'options', '["a","b","c","d"]'::jsonb, 'answer', 2, 'why', 'Because')
$$;
-- Plays a whole quiz: the first p_right answers are right, the rest wrong, each after p_ms (plus some spread).
create function pg_temp.play(p_player integer, p_quiz text, p_right integer, p_ms integer) returns uuid language plpgsql as $$
declare v uuid; r jsonb;
begin
  select attempt_id into v from public.arena_start(pg_temp.u(p_player), p_quiz, pg_temp.tpl());
  for i in 0..9 loop
    r := public.arena_next(pg_temp.u(p_player), v, pg_temp.question(i));
    if r ->> 'status' <> 'ok' or (r ->> 'idx')::int <> i then raise exception 'next failed: %', r; end if;
    if r ? 'answer' or r ? 'why' then raise exception 'solution leaked: %', r; end if;
    update public.arena_questions set served_at = clock_timestamp() - make_interval(secs => (p_ms + i * 300) / 1000.0) where attempt_id = v and idx = i;
    r := public.arena_answer(pg_temp.u(p_player), v, i, case when i < p_right then 2 else 1 end);
  end loop;
  if not (r ->> 'done')::boolean then raise exception 'not done: %', r; end if;
  return v;
end $$;

insert into public.arena_players (user_id, name) select pg_temp.u(g), 'Test Fox ' || g from generate_series(1, 5) g;

do $$
declare
  v uuid; w uuid; r jsonb; s text;
begin
  select status into s from public.arena_start(pg_temp.u(7), 'quant', pg_temp.tpl());
  if s <> 'age' then raise exception 'played without age confirmation: %', s; end if;
  select status into s from public.arena_start(pg_temp.u(6), 'quant', pg_temp.tpl());
  if s <> 'no_player' then raise exception 'played without a name: %', s; end if;

  -- Same attempt on every start; the first question set stays.
  select attempt_id into v from public.arena_start(pg_temp.u(1), 'general', pg_temp.tpl());
  select attempt_id into w from public.arena_start(pg_temp.u(1), 'general', array['x','x','x','x','x','x','x','x','x','x']);
  if v <> w or (select templates[1] from public.arena_attempts where id = v) <> 't0' then raise exception 'second start gave new questions'; end if;

  -- Without a question the server says which template is due; a wrong one is not stored.
  r := public.arena_next(pg_temp.u(1), v);
  if r ->> 'status' <> 'need' or r ->> 'template' <> 't0' then raise exception 'need: %', r; end if;
  r := public.arena_next(pg_temp.u(1), v, pg_temp.question(5));
  if r ->> 'status' <> 'need' then raise exception 'wrong template accepted: %', r; end if;
  if (public.arena_next(pg_temp.u(2), v, pg_temp.question(0))) ->> 'status' <> 'not_found' then raise exception 'foreign attempt opened'; end if;

  -- An open question comes back as it was, with less time.
  perform public.arena_next(pg_temp.u(1), v, pg_temp.question(0));
  update public.arena_questions set served_at = served_at - interval '10 seconds' where attempt_id = v;
  r := public.arena_next(pg_temp.u(1), v, pg_temp.question(0));
  if (r ->> 'idx')::int <> 0 or (r ->> 'msLeft')::int not between 14000 and 15000 then raise exception 'clock was reset: %', r; end if;
  if public.arena_answer(pg_temp.u(2), v, 0, 2) ->> 'status' <> 'not_found' then raise exception 'foreign answer accepted'; end if;
  if public.arena_answer(pg_temp.u(1), v, 1, 2) ->> 'status' <> 'not_found' then raise exception 'answered an unsent question'; end if;

  -- The first answer stands.
  r := public.arena_answer(pg_temp.u(1), v, 0, 1);
  if (r ->> 'points')::int <> -50 or (r ->> 'score')::int <> 0 then raise exception 'wrong answer: %', r; end if;
  r := public.arena_answer(pg_temp.u(1), v, 0, 2);
  if (r ->> 'points')::int <> -50 then raise exception 'answer was changed: %', r; end if;

  -- Too late counts as skipped, also with the right choice; within the grace it counts.
  perform public.arena_next(pg_temp.u(1), v, pg_temp.question(1));
  update public.arena_questions set served_at = served_at - interval '27 seconds' where attempt_id = v and idx = 1;
  r := public.arena_answer(pg_temp.u(1), v, 1, 2);
  if (r ->> 'points')::int <> 0 or r ->> 'choice' is not null then raise exception 'late answer counted: %', r; end if;
  perform public.arena_next(pg_temp.u(1), v, pg_temp.question(2));
  update public.arena_questions set served_at = served_at - interval '25.8 seconds' where attempt_id = v and idx = 2;
  r := public.arena_answer(pg_temp.u(1), v, 2, 2);
  if (r ->> 'points')::int <> 100 then raise exception 'grace: %', r; end if;
  -- An expired open question is closed when the next one is asked for.
  perform public.arena_next(pg_temp.u(1), v, pg_temp.question(3));
  update public.arena_questions set served_at = served_at - interval '40 seconds' where attempt_id = v and idx = 3;
  r := public.arena_next(pg_temp.u(1), v, pg_temp.question(4));
  if (r ->> 'idx')::int <> 4 then raise exception 'expired question blocks: %', r; end if;

  if public.arena_points(true, 1000) <> 150 or public.arena_points(true, 14000) <> 125 or public.arena_points(true, 25000) <> 100
    or public.arena_points(false, 1000) <> -50 or public.arena_points(null, 25000) <> 0 then raise exception 'points formula'; end if;
end $$;

-- Rankings: player 1 best, 5 hidden, 2 and 3 tie on points and 3 is faster.
do $$
declare
  v uuid; r jsonb;
begin
  perform pg_temp.play(1, 'quant', 9, 4000);
  perform pg_temp.play(2, 'quant', 5, 6000);
  perform pg_temp.play(3, 'quant', 5, 5000);
  perform pg_temp.play(4, 'quant', 3, 5000);
  perform pg_temp.play(5, 'quant', 8, 5000);
  update public.arena_players set visible = true where user_id <> pg_temp.u(5) and user_id::text like 'dddddddd%';
  if exists (select 1 from public.arena_attempts where status <> 'ok') then raise exception 'honest run was marked'; end if;

  r := public.arena_board(pg_temp.u(1), 'quant', 'week');
  if (r ->> 'players')::int <> 4 or r -> 'rows' -> 0 ->> 'name' <> 'Test Fox 1' or not (r -> 'rows' -> 0 ->> 'me')::boolean
    or r -> 'rows' -> 1 ->> 'name' <> 'Test Fox 3' then raise exception 'ranking: %', r; end if;
  if r::text like '%dddddddd%' then raise exception 'ranking leaks user ids'; end if;
  -- The hidden player sees their own place, others do not see them.
  r := public.arena_board(pg_temp.u(5), 'quant', 'week');
  if (r -> 'me' ->> 'place')::int <> 2 or (r ->> 'players')::int <> 5 then raise exception 'own place: %', r; end if;
  if public.arena_board(pg_temp.u(6), 'pe', 'all') <> '{"me": null, "rows": [], "players": 0}'::jsonb then raise exception 'empty board'; end if;

  -- A run with impossible speed waits for a person and is hidden meanwhile.
  v := pg_temp.play(4, 'pe', 10, 200);
  if (select status from public.arena_attempts where id = v) <> 'review' then raise exception 'fast run not marked'; end if;
  if (public.arena_board(pg_temp.u(1), 'pe', 'week') ->> 'players')::int <> 0 then raise exception 'marked run is public'; end if;
  perform public.arena_review(v, true);
  if (public.arena_board(pg_temp.u(1), 'pe', 'week') ->> 'players')::int <> 1 then raise exception 'cleared run missing'; end if;
end $$;

-- Rewards. With four visible players nobody wins; with five the places are paid out once.
do $$
declare
  v_round bigint := (public.arena_round('quant')).id; r jsonb;
begin
  perform public.arena_award(v_round);
  if exists (select 1 from public.arena_rewards) then raise exception 'rewards with four players'; end if;
  update public.arena_players set visible = true where user_id = pg_temp.u(5);
  update public.arena_rounds set starts_at = starts_at - interval '7 days', ends_at = ends_at - interval '7 days' where id = v_round;
  perform public.arena_close_rounds();
  if (select closed_at from public.arena_rounds where id = v_round) is null and now() > (select ends_at + interval '1 hour' from public.arena_rounds where id = v_round)
    then raise exception 'round not closed'; end if;
  -- Before the hour is over nothing is paid out; then only the top 3 win, once.
  update public.arena_rounds set ends_at = now() - interval '2 hours', closed_at = null where id = v_round;
  perform public.arena_close_rounds();
  perform public.arena_award(v_round);
  perform public.arena_award(v_round);
  if (select closed_at from public.arena_rounds where id = v_round) is null then raise exception 'honest round held back'; end if;
  update public.arena_rounds set ends_at = starts_at + interval '7 days' where id = v_round;
  if (select string_agg(kind || ':' || item, ',' order by kind) from public.arena_rewards where user_id = pg_temp.u(1)) !~ '^banner:(cosmos|metal|skyline)-1,flame:violet,frame:gold,title:quant$'
    then raise exception 'winner rewards wrong'; end if;
  if (select string_agg(place || kind, ',' order by place, kind) from public.arena_rewards) <> '1banner,1flame,1frame,1title,2banner,2frame,3banner,3frame'
    then raise exception 'rewards: %', (select string_agg(place || kind, ',' order by place, kind) from public.arena_rewards); end if;
  if (select count(distinct item) from public.arena_rewards where kind = 'banner') <> 3 then raise exception 'banners are not different'; end if;

  r := public.arena_state(pg_temp.u(1));
  if jsonb_array_length(r -> 'quizzes') <> 4 or jsonb_array_length(r -> 'items') <> 4 or jsonb_array_length(r -> 'news') <> 4 or r ->> 'look' is null
    or r -> 'quizzes' -> 1 ->> 'status' <> 'open' or (r -> 'quizzes' -> 1 ->> 'lastScore')::int < 1000 then raise exception 'state: %', r; end if;
  if (public.arena_board(pg_temp.u(1), 'quant', 'last_week') ->> 'players')::int <> 5 then raise exception 'last week'; end if;
  if (public.arena_board(pg_temp.u(1), 'quant', 'week') ->> 'players')::int <> 0 then raise exception 'new week not empty'; end if;

  if not public.arena_equip(pg_temp.u(1), 'frame', 'gold') then raise exception 'own frame refused'; end if;
  if public.arena_equip(pg_temp.u(4), 'frame', 'gold') then raise exception 'put on a frame that was not won'; end if;
  if not public.arena_equip(pg_temp.u(1), 'frame', null) then raise exception 'cannot take off'; end if;
end $$;

-- The second check before a prize, the proof, and taking a prize back.
do $$
declare
  v_week timestamptz := date_trunc('week', now() at time zone 'utc') at time zone 'utc';
  v_round bigint; v uuid; w uuid; r jsonb; v_banner text;
begin
  v_round := (public.arena_round('pe')).id;
  delete from public.arena_attempts where round_id = v_round;
  -- Four right answers within 3.5 seconds: fine for the ranking, not for a prize.
  v := pg_temp.play(1, 'pe', 9, 2100);
  w := pg_temp.play(2, 'pe', 8, 6000);
  perform pg_temp.play(3, 'pe', 7, 6000);
  perform pg_temp.play(4, 'pe', 6, 6000);
  perform pg_temp.play(5, 'pe', 5, 6000);
  if (select status from public.arena_attempts where id = v) <> 'ok' then raise exception 'marked too early'; end if;
  update public.arena_rounds set starts_at = v_week - interval '7 days', ends_at = v_week where id = v_round;
  if public.arena_check_top(v_round) then raise exception 'suspicious winner passed'; end if;
  if (select status from public.arena_attempts where id = v) <> 'review' or exists (select 1 from public.arena_rewards where round_id = v_round)
    then raise exception 'suspicious winner not held'; end if;
  if not exists (select 1 from public.arena_log where round_id = v_round and action = 'held' and detail = 'top_fast') then raise exception 'hold not recorded'; end if;
  -- Cleared by a person: the prizes go out as earned.
  perform public.arena_review(v, true);
  if not public.arena_check_top(v_round) then raise exception 'cleared run held again'; end if;
  perform public.arena_award(v_round);
  update public.arena_rounds set closed_at = now() where id = v_round;
  select item into v_banner from public.arena_rewards where round_id = v_round and user_id = pg_temp.u(1) and kind = 'banner';
  if v_banner not like '%-1' or not public.arena_equip(pg_temp.u(1), 'banner', v_banner) or not public.arena_equip(pg_temp.u(1), 'title', 'pe') then raise exception 'winner banner'; end if;
  r := public.arena_proof(pg_temp.u(2), 'Test Fox 1');
  if (r ->> 'owners')::int <> 1 or r ->> 'rarity' <> 'new' or r ->> 'quiz' <> 'pe' or (r ->> 'place')::int <> 1 or r ->> 'number' !~ '^P-\d{4}-\d{2}-\d+$' or r::text like '%dddddddd%' then raise exception 'proof: %', r; end if;
  if not public.arena_crown(pg_temp.u(1)) or public.arena_crown(pg_temp.u(2)) then raise exception 'crown'; end if;
  if public.arena_proof(pg_temp.u(2), 'Test Fox 3') is not null then raise exception 'proof without a banner'; end if;
  update public.arena_players set visible = false where user_id = pg_temp.u(1);
  if public.arena_proof(pg_temp.u(2), 'Test Fox 1') is not null then raise exception 'proof shows a hidden player'; end if;
  update public.arena_players set visible = true where user_id = pg_temp.u(1);

  -- Found out later: everything goes, the next ones move up, and the record stays.
  perform public.arena_review(v, false);
  if exists (select 1 from public.arena_rewards where round_id = v_round and user_id = pg_temp.u(1) and revoked_at is null)
    or (select title from public.arena_players where user_id = pg_temp.u(1)) is not null
    or public.arena_equip(pg_temp.u(1), 'title', 'pe') then raise exception 'cheater kept a prize'; end if;
  if (select string_agg(place || ':' || right(user_id::text, 1), ',' order by place) from public.arena_rewards
      where round_id = v_round and kind = 'banner' and revoked_at is null) <> '1:2,2:3,3:4' then raise exception 'players did not move up'; end if;
  if (select count(*) from public.arena_log where round_id = v_round and action = 'revoked' and user_id = pg_temp.u(1)) <> 4 then raise exception 'revocation not recorded'; end if;
end $$;
-- The record cannot be changed, not even by the server.
set role service_role;
do $$ begin
  begin update public.arena_log set detail = 'x'; raise exception 'log changed'; exception when insufficient_privilege then null; end;
  begin delete from public.arena_log; raise exception 'log deleted'; exception when insufficient_privilege then null; end;
end $$;
reset role;

-- A new look every month that never comes back, and rarity that grows with age.
do $$
declare
  v text[];
begin
  update public.arena_looks set first_month = null, last_month = null;
  select array_agg(public.arena_look(m) order by m) into v from (select timestamptz '2030-01-15 00:00Z' + make_interval(months => g) as m from generate_series(0, 4) g) x;
  if v <> array['cosmos', 'metal', 'skyline', 'skyline', 'skyline'] then raise exception 'looks: %', v; end if;
  if public.arena_look('2030-02-01 00:00Z') <> 'cosmos' or public.arena_look('2030-02-04 00:00Z') <> 'metal' then raise exception 'month border'; end if;
  insert into public.arena_looks (look) values ('ocean');
  if public.arena_look('2030-06-10 00:00Z') <> 'ocean' or public.arena_look('2030-05-10 00:00Z') <> 'skyline' then raise exception 'new look'; end if;
  begin insert into public.arena_looks (look) values ('cosmos'); raise exception 'a look came back'; exception when unique_violation then null; end;
  for i in 0..13 loop
    update public.arena_looks set first_month = x, last_month = x from (select (date_trunc('month', now() at time zone 'utc') - make_interval(months => i))::date x) y where look = 'cosmos';
    if public.arena_banner('cosmos-1') ->> 'rarity' <> (case when i = 0 then 'new' when i < 3 then 'rare' when i < 12 then 'epic' else 'legend' end) then
      raise exception 'rarity after % months: %', i, public.arena_banner('cosmos-1'); end if;
  end loop;
end $$;

-- All-time ranking adds the best ten weeks.
do $$
declare
  v_round bigint;
begin
  for w in 2..12 loop
    insert into public.arena_rounds (quiz, starts_at, ends_at, closed_at) values ('ib', now() - make_interval(days => 7 * w), now() - make_interval(days => 7 * w - 7), now()) returning id into v_round;
    insert into public.arena_attempts (user_id, round_id, templates, score, correct, ms, finished_at) values (pg_temp.u(1), v_round, pg_temp.tpl(), w * 100, 5, 1000, now());
  end loop;
  -- Weeks worth 200 to 1200: the worst (200) drops out.
  if (public.arena_board(pg_temp.u(2), 'ib', 'all') -> 'rows' -> 0 ->> 'points')::int <> 7500 then raise exception 'best ten: %', public.arena_board(pg_temp.u(2), 'ib', 'all'); end if;
end $$;

-- Rate limit.
do $$ begin
  for i in 1..60 loop
    if not public.arena_hit(pg_temp.u(6), 60) and date_trunc('minute', now()) = (select minute from public.arena_hits where user_id = pg_temp.u(6)) then raise exception 'limit too early at %', i; end if;
  end loop;
  if public.arena_hit(pg_temp.u(6), 60) then raise exception 'limit not enforced'; end if;
end $$;

-- Client rights: own rows only, no solutions, no review status, no writes, no functions.
set role authenticated;
select set_config('request.jwt.claim.sub', 'dddddddd-0000-0000-0000-000000000001', false);
do $$ declare n integer; begin
  select count(*) into n from public.arena_players; if n <> 1 then raise exception 'sees % players', n; end if;
  if exists (select user_id from public.arena_attempts where user_id <> 'dddddddd-0000-0000-0000-000000000001') then raise exception 'sees other attempts'; end if;
  if not exists (select id, score from public.arena_attempts) then raise exception 'own attempts hidden'; end if;
  if exists (select 1 from public.arena_rewards where user_id <> 'dddddddd-0000-0000-0000-000000000001') then raise exception 'sees other rewards'; end if;
  begin perform status from public.arena_attempts; raise exception 'reads the review status'; exception when insufficient_privilege then null; end;
  begin perform templates from public.arena_attempts; raise exception 'reads the templates'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.arena_questions; raise exception 'reads solutions'; exception when insufficient_privilege then null; end;
  begin update public.arena_attempts set score = 1500; raise exception 'writes a score'; exception when insufficient_privilege then null; end;
  begin update public.arena_players set banner = 'cosmos-1'; raise exception 'writes a banner'; exception when insufficient_privilege then null; end;
  begin insert into public.arena_rewards (user_id, round_id, kind, item, place) values ('dddddddd-0000-0000-0000-000000000001', 1, 'frame', 'gold', 1); raise exception 'writes a reward'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.arena_log; raise exception 'reads the log'; exception when insufficient_privilege then null; end;
  begin perform public.arena_board('dddddddd-0000-0000-0000-000000000002', 'quant', 'week'); raise exception 'calls a server function'; exception when insufficient_privilege then null; end;
  begin perform public.arena_answer('dddddddd-0000-0000-0000-000000000001', gen_random_uuid(), 0, 0); raise exception 'calls arena_answer'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  -- No arena function may be open to clients, also not one that is added later.
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'arena\_%'
    and (has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute'))) then
    raise exception 'an arena function is open to clients';
  end if;
end $$;

-- Deleting the account removes everything.
delete from auth.users where id = pg_temp.u(1);
do $$ begin
  if exists (select 1 from public.arena_attempts where user_id = pg_temp.u(1)) or exists (select 1 from public.arena_rewards where user_id = pg_temp.u(1))
    or exists (select 1 from public.arena_players where user_id = pg_temp.u(1)) then raise exception 'arena data survived account deletion'; end if;
end $$;

select 'Arena tests passed' as result;
