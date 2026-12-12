-- Interview engine v2 (AI recruiter with role tracks). Additive: v1 rows and the v1 function keep working.
-- Not applied to the live project until the feature flag is switched on.

-- Sessions: which track, which engine, how the session ended.
alter table public.interview_sessions
  add column engine text not null default 'v1' check (engine in ('v1', 'v2')),
  add column track text check (
    track in (
      'ib',
      'quant-researcher', 'quant-trader', 'quant-developer', 'quant-risk', 'quant-desk',
      'pe-fit', 'pe-technicals', 'pe-case', 'pe-paper-lbo'
    )
  ),
  add column length text check (length in ('short', 'full')),
  add column mode text not null default 'text' check (mode in ('text', 'voice')),
  add column language text,
  add column injection_flags integer not null default 0 check (injection_flags >= 0),
  add column end_reason text;

-- v2 sessions always have a track.
alter table public.interview_sessions
  add constraint interview_sessions_v2_track check (engine = 'v1' or track is not null);

create index interview_sessions_active_idx on public.interview_sessions (user_id) where status = 'active';
create index interview_sessions_track_idx on public.interview_sessions (user_id, track) where track is not null;

-- Server-only data per message: the interviewer's structured turn (with its private note for the
-- grader) and guard metadata (turn number, injection flags). interview_messages.content keeps only
-- what the candidate saw or wrote, so the existing "read own" policy stays safe.
create table public.interview_message_private (
  message_id bigint primary key references public.interview_messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  data jsonb not null
);

create index interview_message_private_user_idx on public.interview_message_private (user_id);

-- RLS on with no policy: only the service role (Edge Functions) can read or write.
alter table public.interview_message_private enable row level security;
revoke all on public.interview_message_private from anon, authenticated;

-- Calls and cost of one user in the last minute and day, for the rate limiter. One round trip.
create function public.interview_rate_state(p_user uuid)
returns table (calls_minute integer, calls_day integer, cost_day numeric)
language sql stable set search_path = '' as $$
  select
    count(*) filter (where created_at > now() - interval '1 minute')::integer,
    count(*)::integer,
    coalesce(sum(cost_usd), 0)
  from public.ai_usage
  where user_id = p_user and created_at > now() - interval '1 day'
$$;

revoke all on function public.interview_rate_state(uuid) from public, anon, authenticated;
grant execute on function public.interview_rate_state(uuid) to service_role;

-- Cost and quality per track, for tuning models and limits. Across all users: service role only.
create view public.interview_track_summary as
select
  s.track,
  date_trunc('week', s.created_at) as week,
  count(*) as sessions,
  count(*) filter (where s.status = 'finished' and s.score is not null) as graded,
  round(avg(s.score) filter (where s.score is not null), 1) as avg_score,
  count(*) filter (where s.injection_flags > 0) as sessions_with_flags,
  coalesce(sum(c.cost), 0)::numeric(12, 6) as total_cost_usd
from public.interview_sessions s
left join lateral (select sum(u.cost_usd) as cost from public.ai_usage u where u.session_id = s.id) c on true
where s.engine = 'v2'
group by 1, 2;

revoke all on public.interview_track_summary from anon, authenticated;
grant select on public.interview_track_summary to service_role;
