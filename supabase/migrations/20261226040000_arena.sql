-- Arena: one timed quiz per week for each of four areas (general, quant, ib, pe), with rankings
-- and customizations for the winners. Switched off in the app (FLAGS.arena) and on the server
-- (secret ARENA_ENABLED). Not applied to the live project by CI; see docs/Security-Deploy.md.
--
-- Rules that keep it fair:
--   * Only the Edge Function `arena` (service role) writes. Clients can read their own rows.
--   * The database clock measures the time, not the phone.
--   * A question is stored when it is sent out, and its solution never leaves arena_questions
--     before it is answered.
--   * One attempt per person and week, enforced by a unique key.
--   * The ranking never uses profiles.xp, which clients can write.

create table public.arena_players (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Rolled by the server, never free text, so no real names and nothing to moderate.
  name text not null unique check (char_length(name) between 3 and 40),
  figure text not null default 'bix' check (figure in ('bix', 'ava', 'kai', 'nova', 'rio', 'theo')),
  -- Off until the player says yes. Only visible players appear in rankings and win places.
  visible boolean not null default false,
  frame text,
  flame text,
  title text,
  created_at timestamptz not null default now()
);

create table public.arena_rounds (
  id bigint generated always as identity primary key,
  quiz text not null check (quiz in ('general', 'quant', 'ib', 'pe')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  -- Set once the places are final and the rewards are handed out.
  closed_at timestamptz,
  unique (quiz, starts_at)
);

create table public.arena_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  round_id bigint not null references public.arena_rounds (id) on delete cascade,
  templates text[] not null check (cardinality(templates) = 10),
  score integer not null default 0 check (score between 0 and 1500),
  correct smallint not null default 0 check (correct between 0 and 10),
  -- Total answering time, decides ties.
  ms integer not null default 0 check (ms >= 0),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- ok: counts. review: looks unusual, waits for a person. blocked: a person decided it does not count.
  status text not null default 'ok' check (status in ('ok', 'review', 'blocked')),
  flags text[] not null default '{}',
  unique (user_id, round_id)
);
create index arena_attempts_ranking on public.arena_attempts (round_id, score desc, ms) where finished_at is not null and status = 'ok';

-- Questions as they were sent out, with the solution.
create table public.arena_questions (
  attempt_id uuid not null references public.arena_attempts (id) on delete cascade,
  idx smallint not null check (idx between 0 and 9),
  template text not null,
  prompt text not null,
  options jsonb not null check (jsonb_array_length(options) = 4),
  answer smallint not null check (answer between 0 and 3),
  why text not null,
  served_at timestamptz not null default clock_timestamp(),
  answered_at timestamptz,
  -- Null when skipped or too late.
  choice smallint check (choice between 0 and 3),
  ms integer,
  points smallint,
  primary key (attempt_id, idx)
);

-- What a player won, and where. place is kept so later rules (such as four wins in a row) can be computed.
create table public.arena_rewards (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  round_id bigint not null references public.arena_rounds (id) on delete cascade,
  kind text not null check (kind in ('frame', 'flame', 'title')),
  item text not null,
  place integer not null check (place > 0),
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (user_id, round_id, kind)
);

-- Fixed one-minute windows per user, for the rate limit.
create table public.arena_hits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minute timestamptz not null,
  hits integer not null
);

-- Row Level Security: players read their own rows and write nothing.
alter table public.arena_players enable row level security;
alter table public.arena_rounds enable row level security;
alter table public.arena_attempts enable row level security;
alter table public.arena_questions enable row level security;
alter table public.arena_rewards enable row level security;
alter table public.arena_hits enable row level security;

revoke all on public.arena_players, public.arena_rounds, public.arena_attempts, public.arena_questions,
  public.arena_rewards, public.arena_hits from public, anon, authenticated;
grant all on public.arena_players, public.arena_rounds, public.arena_attempts, public.arena_questions,
  public.arena_rewards, public.arena_hits to service_role;

grant select on public.arena_players, public.arena_rounds, public.arena_rewards to authenticated;
-- Without status, flags and templates: they would tell a cheater what was noticed.
grant select (id, user_id, round_id, score, correct, ms, started_at, finished_at) on public.arena_attempts to authenticated;

create policy "own arena player" on public.arena_players for select to authenticated using ((select auth.uid()) = user_id);
create policy "arena rounds" on public.arena_rounds for select to authenticated using (true);
create policy "own arena attempts" on public.arena_attempts for select to authenticated using ((select auth.uid()) = user_id);
create policy "own arena rewards" on public.arena_rewards for select to authenticated using ((select auth.uid()) = user_id);

-- True while the user is under the limit for the current minute.
create function public.arena_hit(p_user uuid, p_per_minute integer) returns boolean
language sql set search_path = '' as $$
  insert into public.arena_hits as h (user_id, minute, hits)
  values (p_user, date_trunc('minute', now()), 1)
  on conflict (user_id) do update set
    hits = case when h.minute = excluded.minute then h.hits + 1 else 1 end,
    minute = excluded.minute
  returning hits <= p_per_minute
$$;

-- This week's round of a quiz (Monday to Sunday, UTC), created on first use.
create function public.arena_round(p_quiz text) returns public.arena_rounds
language plpgsql set search_path = '' as $$
declare
  v_start timestamptz := date_trunc('week', now() at time zone 'utc') at time zone 'utc';
  v public.arena_rounds;
begin
  select * into v from public.arena_rounds r where r.quiz = p_quiz and r.starts_at = v_start;
  if not found then
    insert into public.arena_rounds (quiz, starts_at, ends_at) values (p_quiz, v_start, v_start + interval '7 days')
    on conflict (quiz, starts_at) do nothing;
    select * into v from public.arena_rounds r where r.quiz = p_quiz and r.starts_at = v_start;
  end if;
  return v;
end $$;

-- The one attempt of this week. Calling it again returns the same attempt, so a crash or a second
-- phone never gives a new set of questions.
-- status: ok | age | no_player | finished
create function public.arena_start(p_user uuid, p_quiz text, p_templates text[])
returns table (status text, attempt_id uuid)
language plpgsql set search_path = '' as $$
declare
  v_round bigint;
  v_id uuid;
  v_done timestamptz;
begin
  if not exists (select 1 from public.profiles p where p.id = p_user and p.age_confirmed_at is not null) then
    return query select 'age'::text, null::uuid;
    return;
  end if;
  if not exists (select 1 from public.arena_players p where p.user_id = p_user) then
    return query select 'no_player'::text, null::uuid;
    return;
  end if;
  v_round := (public.arena_round(p_quiz)).id;
  insert into public.arena_attempts (user_id, round_id, templates) values (p_user, v_round, p_templates)
  on conflict (user_id, round_id) do nothing;
  select a.id, a.finished_at into v_id, v_done from public.arena_attempts a where a.user_id = p_user and a.round_id = v_round;
  return query select case when v_done is null then 'ok' else 'finished' end, v_id;
end $$;

-- Closes the attempt and marks unusual runs. Nobody is blocked automatically: a marked run only
-- stays out of the ranking until a person has looked at it (arena_review).
create function public.arena_finish(p_attempt uuid) returns void
language plpgsql set search_path = '' as $$
declare
  a public.arena_attempts;
  v_flags text[] := '{}';
  v_fast integer;
  v_answered integer;
  v_spread numeric;
  v_before numeric;
  v_runs integer;
begin
  select * into a from public.arena_attempts x where x.id = p_attempt for update;
  if a.finished_at is not null then return; end if;

  select count(*) filter (where q.points > 0 and q.ms < 2000),
         count(*) filter (where q.choice is not null),
         stddev_pop(q.ms) filter (where q.choice is not null)
    into v_fast, v_answered, v_spread
    from public.arena_questions q where q.attempt_id = p_attempt;
  -- Right within two seconds, again and again: nobody reads and calculates that fast.
  if v_fast >= 3 then v_flags := array_append(v_flags, 'too_fast'); end if;
  -- Always the same time: looks like a script.
  if v_answered >= 8 and a.correct >= 8 and v_spread < 400 then v_flags := array_append(v_flags, 'same_pace'); end if;
  -- From weak to perfect in one week.
  select avg(x.correct), count(*) into v_before, v_runs
    from public.arena_attempts x join public.arena_rounds r on r.id = x.round_id
    where x.user_id = a.user_id and x.finished_at is not null
      and r.quiz = (select r2.quiz from public.arena_rounds r2 where r2.id = a.round_id);
  if v_runs >= 2 and v_before <= 4 and a.correct = 10 then v_flags := array_append(v_flags, 'jump'); end if;

  update public.arena_attempts x set
    finished_at = clock_timestamp(),
    flags = v_flags,
    status = case when cardinality(v_flags) > 0 then 'review' else 'ok' end
  where x.id = p_attempt;
end $$;

-- Points for one answer: 100 for right plus up to 50 for speed (full for the first 3 of 25 seconds),
-- -50 for wrong, 0 for skipped or too late.
create function public.arena_points(p_right boolean, p_ms integer) returns integer
language sql immutable set search_path = '' as $$
  select case
    when p_right is null then 0
    when p_right then 100 + round(50 * greatest(0, least(1, (25000 - p_ms) / 22000.0)))::integer
    else -50
  end
$$;

-- Answers the open question, or closes it with 0 points when it is too late. The first answer
-- stands: sending it again returns the stored result, and nothing can be changed afterwards.
-- 1.5 seconds of grace cover a slow connection.
-- status: ok | not_found
create function public.arena_answer(p_user uuid, p_attempt uuid, p_idx integer, p_choice integer) returns jsonb
language plpgsql set search_path = '' as $$
declare
  a public.arena_attempts;
  q public.arena_questions;
  v_ms integer;
  v_choice smallint := p_choice;
begin
  select * into a from public.arena_attempts x where x.id = p_attempt and x.user_id = p_user for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  select * into q from public.arena_questions x where x.attempt_id = p_attempt and x.idx = p_idx;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  if q.answered_at is null then
    v_ms := least(25000, greatest(0, extract(epoch from clock_timestamp() - q.served_at) * 1000))::integer;
    if clock_timestamp() > q.served_at + interval '26.5 seconds' then v_choice := null; end if;
    update public.arena_questions x set
      answered_at = clock_timestamp(),
      choice = v_choice,
      ms = case when v_choice is null then 25000 else v_ms end,
      points = public.arena_points(v_choice = x.answer, v_ms)
    where x.attempt_id = p_attempt and x.idx = p_idx returning * into q;
    -- The total can dip below zero along the way; the stored score never does.
    update public.arena_attempts x set
      score = greatest(0, s.points), correct = s.correct, ms = s.ms
    from (select sum(y.points) points, count(*) filter (where y.points > 0) correct, sum(y.ms) ms
          from public.arena_questions y where y.attempt_id = p_attempt) s
    where x.id = p_attempt returning x.* into a;
    if p_idx = 9 then perform public.arena_finish(p_attempt); end if;
  end if;
  return jsonb_build_object('status', 'ok', 'answer', q.answer, 'choice', q.choice, 'points', q.points, 'why', q.why,
    'score', a.score, 'correct', a.correct, 'ms', a.ms, 'done', p_idx = 9);
end $$;

-- The next question. The function calls it twice: first without p_question to learn which template
-- is due, then with the question it built. An open question comes back unchanged with the time that
-- is left, so closing the app does not stop the clock.
-- status: ok | need | done | not_found | closed
create function public.arena_next(p_user uuid, p_attempt uuid, p_question jsonb default null) returns jsonb
language plpgsql set search_path = '' as $$
declare
  a public.arena_attempts;
  q public.arena_questions;
  v_idx integer;
  v_left integer;
begin
  select * into a from public.arena_attempts x where x.id = p_attempt and x.user_id = p_user for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  if a.finished_at is not null then return jsonb_build_object('status', 'done'); end if;

  select * into q from public.arena_questions x where x.attempt_id = p_attempt order by x.idx desc limit 1;
  v_idx := coalesce(q.idx + 1, 0);
  if q.idx is not null and q.answered_at is null then
    v_left := 25000 - (extract(epoch from clock_timestamp() - q.served_at) * 1000)::integer;
    if v_left > 0 then
      return jsonb_build_object('status', 'ok', 'idx', q.idx, 'prompt', q.prompt, 'options', q.options,
        'msLeft', v_left, 'score', a.score);
    end if;
    perform public.arena_answer(p_user, p_attempt, q.idx, null);
    if q.idx = 9 then return jsonb_build_object('status', 'done'); end if;
    select * into a from public.arena_attempts x where x.id = p_attempt;
  end if;

  -- Ten minutes after the end of the week no new question goes out.
  if exists (select 1 from public.arena_rounds r where r.id = a.round_id and now() > r.ends_at + interval '10 minutes') then
    return jsonb_build_object('status', 'closed');
  end if;
  if p_question is null or p_question ->> 'template' is distinct from a.templates[v_idx + 1] then
    return jsonb_build_object('status', 'need', 'template', a.templates[v_idx + 1]);
  end if;
  insert into public.arena_questions (attempt_id, idx, template, prompt, options, answer, why)
  values (p_attempt, v_idx, p_question ->> 'template', p_question ->> 'prompt', p_question -> 'options',
    (p_question ->> 'answer')::smallint, p_question ->> 'why');
  return jsonb_build_object('status', 'ok', 'idx', v_idx, 'prompt', p_question ->> 'prompt',
    'options', p_question -> 'options', 'msLeft', 25000, 'score', a.score);
end $$;

-- Places of finished rounds: visible players whose run counts, best score first, faster wins a tie.
create function public.arena_places(p_round bigint)
returns table (user_id uuid, place integer, players integer)
language sql stable set search_path = '' as $$
  select a.user_id, rank() over (order by a.score desc, a.ms)::integer, count(*) over ()::integer
  from public.arena_attempts a join public.arena_players p on p.user_id = a.user_id
  where a.round_id = p_round and a.finished_at is not null and a.status = 'ok' and p.visible and a.score > 0
$$;

-- Hands out the rewards of one round. Safe to run again: nobody gets one twice.
--   1st place: gold frame, the title of the quiz, the flame colour of the quiz
--   2nd and 3rd: silver frame, the flame colour of the quiz
--   best tenth: bronze frame
-- With fewer than 5 players nobody wins, so a place is never empty of meaning.
create function public.arena_award(p_round bigint) returns void
language sql set search_path = '' as $$
  with won as (
    select w.user_id, w.place, r.quiz
    from public.arena_places(p_round) w join public.arena_rounds r on r.id = p_round
    where w.players >= 5 and (w.place <= 3 or w.place <= ceil(w.players / 10.0))
  )
  insert into public.arena_rewards (user_id, round_id, kind, item, place)
  select user_id, p_round, 'frame', case when place = 1 then 'gold' when place <= 3 then 'silver' else 'bronze' end, place from won
  union all
  select user_id, p_round, 'flame', case quiz when 'general' then 'rose' when 'quant' then 'violet' when 'ib' then 'blue' else 'green' end, place
  from won where place <= 3
  union all
  select user_id, p_round, 'title', quiz, place from won where place = 1
  on conflict do nothing
$$;

-- Closes every week that ended more than an hour ago. Called on the way by the function, so no
-- scheduled job is needed. Also drops the texts of old questions, which nobody needs any more.
create function public.arena_close_rounds() returns void
language plpgsql set search_path = '' as $$
declare
  v_round bigint;
begin
  for v_round in
    select r.id from public.arena_rounds r where r.closed_at is null and r.ends_at < now() - interval '1 hour'
    for update skip locked
  loop
    perform public.arena_award(v_round);
    update public.arena_rounds r set closed_at = now() where r.id = v_round;
    delete from public.arena_questions q using public.arena_attempts a, public.arena_rounds r
      where q.attempt_id = a.id and a.round_id = r.id and r.ends_at < now() - interval '90 days';
  end loop;
end $$;

-- A person's decision about a marked run. Cleared runs get the rewards they earned.
create function public.arena_review(p_attempt uuid, p_ok boolean) returns void
language plpgsql set search_path = '' as $$
declare
  v_round bigint;
begin
  update public.arena_attempts a set status = case when p_ok then 'ok' else 'blocked' end
  where a.id = p_attempt returning a.round_id into v_round;
  if p_ok and exists (select 1 from public.arena_rounds r where r.id = v_round and r.closed_at is not null) then
    perform public.arena_award(v_round);
  end if;
end $$;

-- Ranking of one quiz. p_period: week, last_week, month (best 3 weeks that end in this month)
-- or all (best 10 weeks). Only name, figure, look and points leave the database, no ids.
-- The player always sees their own place, also while hidden from everyone else.
create function public.arena_board(p_user uuid, p_quiz text, p_period text) returns jsonb
language sql stable set search_path = '' as $$
  with week as (
    select date_trunc('week', now() at time zone 'utc') at time zone 'utc' as starts
  ), rounds as (
    select r.id from public.arena_rounds r, week w
    where r.quiz = p_quiz and case p_period
      when 'week' then r.starts_at = w.starts
      when 'last_week' then r.starts_at = w.starts - interval '7 days'
      -- A week counts for the month of its last day.
      when 'month' then date_trunc('month', (r.ends_at - interval '1 second') at time zone 'utc')
        = date_trunc('month', (w.starts + interval '7 days' - interval '1 second') at time zone 'utc')
      else true end
  ), runs as (
    select a.user_id, a.score, a.ms, row_number() over (partition by a.user_id order by a.score desc, a.ms) as nth
    from public.arena_attempts a join rounds r on r.id = a.round_id join public.arena_players p on p.user_id = a.user_id
    where a.finished_at is not null and ((p.visible and a.status = 'ok') or a.user_id = p_user)
  ), totals as (
    select user_id, sum(score)::integer as points, sum(ms)::integer as ms
    from runs where nth <= case p_period when 'month' then 3 when 'all' then 10 else 1 end
    group by user_id
  ), ranked as (
    select t.*, rank() over (order by points desc, ms) as place, count(*) over () as players from totals t
  )
  select jsonb_build_object(
    'players', coalesce(max(k.players), 0),
    'me', (select jsonb_build_object('place', m.place, 'points', m.points) from ranked m where m.user_id = p_user),
    'rows', coalesce(jsonb_agg(jsonb_build_object('place', k.place, 'points', k.points, 'name', p.name, 'figure', p.figure,
      'frame', p.frame, 'title', p.title, 'me', k.user_id = p_user) order by k.place, p.name) filter (where k.place <= 100), '[]'::jsonb))
  from ranked k join public.arena_players p on p.user_id = k.user_id
$$;

-- Everything the start page of the Arena shows for one player.
create function public.arena_state(p_user uuid) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v_quizzes jsonb := '[]';
  v_quiz text;
  r public.arena_rounds;
begin
  perform public.arena_close_rounds();
  foreach v_quiz in array array['general', 'quant', 'ib', 'pe'] loop
    r := public.arena_round(v_quiz);
    v_quizzes := v_quizzes || (
      select jsonb_build_object('quiz', v_quiz, 'endsAt', r.ends_at,
        'status', case when a.id is null then 'open' when a.finished_at is null then 'started' else 'done' end,
        'score', a.score, 'correct', a.correct,
        'lastScore', (select x.score from public.arena_attempts x join public.arena_rounds y on y.id = x.round_id
          where x.user_id = p_user and x.finished_at is not null and y.quiz = v_quiz and y.starts_at = r.starts_at - interval '7 days'))
      from (select 1) one left join public.arena_attempts a on a.round_id = r.id and a.user_id = p_user);
  end loop;
  return jsonb_build_object(
    'player', (select jsonb_build_object('name', p.name, 'figure', p.figure, 'visible', p.visible,
      'frame', p.frame, 'flame', p.flame, 'title', p.title) from public.arena_players p where p.user_id = p_user),
    'quizzes', v_quizzes,
    'items', (select coalesce(jsonb_agg(distinct jsonb_build_object('kind', w.kind, 'item', w.item)), '[]'::jsonb)
      from public.arena_rewards w where w.user_id = p_user),
    'news', (select coalesce(jsonb_agg(jsonb_build_object('kind', w.kind, 'item', w.item, 'place', w.place, 'quiz', y.quiz) order by w.place, w.id), '[]'::jsonb)
      from public.arena_rewards w join public.arena_rounds y on y.id = w.round_id where w.user_id = p_user and w.seen_at is null));
end $$;

-- Puts on (or takes off, with a null item) something the player has won.
create function public.arena_equip(p_user uuid, p_kind text, p_item text) returns boolean
language plpgsql set search_path = '' as $$
begin
  if p_item is not null and not exists (
    select 1 from public.arena_rewards w where w.user_id = p_user and w.kind = p_kind and w.item = p_item) then
    return false;
  end if;
  update public.arena_players p set
    frame = case when p_kind = 'frame' then p_item else p.frame end,
    flame = case when p_kind = 'flame' then p_item else p.flame end,
    title = case when p_kind = 'title' then p_item else p.title end
  where p.user_id = p_user;
  return found;
end $$;

revoke all on function
  public.arena_hit(uuid, integer), public.arena_round(text), public.arena_start(uuid, text, text[]),
  public.arena_finish(uuid), public.arena_points(boolean, integer), public.arena_answer(uuid, uuid, integer, integer),
  public.arena_next(uuid, uuid, jsonb), public.arena_places(bigint), public.arena_award(bigint),
  public.arena_close_rounds(), public.arena_review(uuid, boolean), public.arena_board(uuid, text, text),
  public.arena_state(uuid), public.arena_equip(uuid, text, text)
from public, anon, authenticated;
grant execute on function
  public.arena_hit(uuid, integer), public.arena_round(text), public.arena_start(uuid, text, text[]),
  public.arena_finish(uuid), public.arena_points(boolean, integer), public.arena_answer(uuid, uuid, integer, integer),
  public.arena_next(uuid, uuid, jsonb), public.arena_places(bigint), public.arena_award(bigint),
  public.arena_close_rounds(), public.arena_review(uuid, boolean), public.arena_board(uuid, text, text),
  public.arena_state(uuid), public.arena_equip(uuid, text, text)
to service_role;
