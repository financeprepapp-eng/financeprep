-- Sprint offer and cost per mock interview (decided 2026-12-01).

-- One-time 4-week IB sprint. Set only by the RevenueCat webhook (service role):
-- the column grant on profiles lists what users may update, so these stay read-only for them.
alter table public.profiles
  add column plan text check (plan in ('sprint', 'subscription')),
  add column sprint_started_at timestamptz;

-- Mock number per user and path (1 = first mock). The recruiter picks a different
-- question set per mock, scored on the same rubric, so first and last can be compared.
alter table public.interview_sessions
  add column mock_number integer check (mock_number between 1 and 1000);

-- Link every AI call to its interview session, so cost per mock includes retries
-- and calls of sessions that were never finished.
alter table public.ai_usage
  add column session_id uuid references public.interview_sessions (id) on delete set null;

create index ai_usage_session_idx on public.ai_usage (session_id) where session_id is not null;

-- Cost per mock session. security_invoker: users see only their own rows (RLS of both tables).
create view public.mock_costs with (security_invoker = true) as
select
  s.id as session_id,
  s.user_id,
  s.path,
  s.mock_number,
  s.status,
  s.created_at,
  count(u.id) as calls,
  coalesce(sum(u.cost_usd), 0)::numeric(10, 6) as cost_usd
from public.interview_sessions s
left join public.ai_usage u on u.session_id = s.id
group by s.id;

revoke all on public.mock_costs from anon;
grant select on public.mock_costs to authenticated;

-- Weekly totals for the economics review: all sessions' cost divided by finished mocks,
-- so abandoned and retried sessions are counted. Across all users: service role only.
create view public.mock_cost_summary as
select
  date_trunc('week', s.created_at) as week,
  count(*) as sessions,
  count(*) filter (where s.status = 'finished') as finished_mocks,
  coalesce(sum(c.cost), 0)::numeric(12, 6) as total_cost_usd,
  (coalesce(sum(c.cost), 0) / nullif(count(*) filter (where s.status = 'finished'), 0))::numeric(12, 6)
    as cost_per_finished_mock_usd
from public.interview_sessions s
left join lateral (
  select sum(u.cost_usd) as cost from public.ai_usage u where u.session_id = s.id
) c on true
group by 1;

revoke all on public.mock_cost_summary from anon, authenticated;
grant select on public.mock_cost_summary to service_role;
