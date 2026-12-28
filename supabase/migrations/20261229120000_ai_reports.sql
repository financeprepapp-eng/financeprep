-- "Report AI answer" (2026-12-28). Google Play asks apps with AI-generated content for a way to
-- report it inside the app. Both interview screens have a flag on every AI answer and on the
-- AI feedback.
--
-- Stored is only what a review needs: who reported, which session and which answer, the reason
-- and an optional short note. The text of the answer is not copied: it is already in
-- interview_messages (or interview_sessions.feedback) and is found through the ids.
-- Reports go when the session or the account is deleted (cascade).

create table public.ai_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  -- 'message': one answer of the interviewer. 'feedback': the evaluation at the end.
  target text not null check (target in ('message', 'feedback')),
  message_id bigint references public.interview_messages (id) on delete cascade,
  reason text not null check (reason in ('wrong', 'harmful', 'other')),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  check ((target = 'message') = (message_id is not null))
);

create index ai_reports_user_idx on public.ai_reports (user_id, created_at desc);
create index ai_reports_created_idx on public.ai_reports (created_at desc);
-- One report per answer (and one for the feedback) and user: sending twice changes nothing.
create unique index ai_reports_once_message on public.ai_reports (user_id, message_id) where message_id is not null;
create unique index ai_reports_once_feedback on public.ai_reports (user_id, session_id) where target = 'feedback';

alter table public.ai_reports enable row level security;
revoke all on public.ai_reports from public, anon, authenticated;
-- Users can read their own reports (data export). Writing goes only through ai_report() below.
grant select on public.ai_reports to authenticated;
create policy "ai_reports: read own" on public.ai_reports
  for select to authenticated using ((select auth.uid()) = user_id);

-- p_answer: which answer of the interviewer in this session, counted from 0 in the order shown.
-- Null reports the feedback. Returns 'ok', 'invalid' or 'slow' (too many reports today).
create function public.ai_report(p_session uuid, p_answer integer, p_reason text, p_note text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  c_per_day constant integer := 30;
  v_user uuid := (select auth.uid());
  v_message bigint;
  v_note text := nullif(left(trim(coalesce(p_note, '')), 500), '');
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if p_reason is null or p_reason not in ('wrong', 'harmful', 'other') then return 'invalid'; end if;
  -- Only the caller's own sessions.
  if not exists (select 1 from public.interview_sessions s where s.id = p_session and s.user_id = v_user) then
    return 'invalid';
  end if;

  if p_answer is not null then
    if p_answer < 0 or p_answer > 1000 then return 'invalid'; end if;
    select m.id into v_message from public.interview_messages m
    where m.session_id = p_session and m.role = 'assistant'
    order by m.id offset p_answer limit 1;
    if v_message is null then return 'invalid'; end if;
  end if;

  -- One at a time per user, so parallel calls cannot slip past the daily limit.
  perform pg_advisory_xact_lock(hashtextextended('ai_report:' || v_user::text, 0));
  if (select count(*) from public.ai_reports r where r.user_id = v_user and r.created_at > now() - interval '1 day') >= c_per_day then
    return 'slow';
  end if;

  insert into public.ai_reports (user_id, session_id, target, message_id, reason, note)
  values (v_user, p_session, case when p_answer is null then 'feedback' else 'message' end, v_message, p_reason, v_note)
  on conflict do nothing;
  return 'ok';
end;
$$;

revoke all on function public.ai_report(uuid, integer, text, text) from public, anon;
grant execute on function public.ai_report(uuid, integer, text, text) to authenticated;

-- For the operator (dashboard, service role): reports with the reported text, newest first.
-- Across all users: service role only.
create view public.ai_report_review as
select
  r.id, r.created_at, r.reason, r.note, r.target, r.session_id, r.user_id,
  s.engine, s.path, s.track, s.language,
  case when r.target = 'message' then m.content else s.feedback::text end as reported_text
from public.ai_reports r
join public.interview_sessions s on s.id = r.session_id
left join public.interview_messages m on m.id = r.message_id
order by r.created_at desc;

revoke all on public.ai_report_review from public, anon, authenticated;
grant select on public.ai_report_review to service_role;
