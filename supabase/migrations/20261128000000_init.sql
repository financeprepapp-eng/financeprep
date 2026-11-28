-- FinancePrep initial schema.
-- Lesson content ships inside the app as typed data (src/content), so only user data lives here.
-- Row Level Security is on for every table. Writes to premium status, interviews and AI usage
-- happen only from Edge Functions with the service role, never from the app.

-- Profiles ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  paths text[] not null default '{}',
  xp integer not null default 0 check (xp >= 0),
  streak_current integer not null default 0,
  streak_longest integer not null default 0,
  streak_last_day date,
  is_premium boolean not null default false,
  premium_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "profiles: update own" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Users may only change these columns. Premium fields are set by the RevenueCat webhook.
revoke update on public.profiles from authenticated, anon;
grant update (display_name, paths, xp, streak_current, streak_longest, streak_last_day)
  on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Lesson progress ----------------------------------------------------------
create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null,
  score real not null check (score between 0 and 1),
  xp integer not null default 0 check (xp >= 0),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

alter table public.lesson_progress enable row level security;

create policy "lesson_progress: read own" on public.lesson_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "lesson_progress: insert own" on public.lesson_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "lesson_progress: update own" on public.lesson_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- AI recruiter ---------------------------------------------------------------
create table public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  path text not null check (path in ('ib', 'pe', 'quant')),
  status text not null default 'active' check (status in ('active', 'finished')),
  score integer check (score between 0 and 100),
  feedback jsonb,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);

create index interview_sessions_user_idx on public.interview_sessions (user_id, created_at desc);

create table public.interview_messages (
  id bigint generated always as identity primary key,
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index interview_messages_session_idx on public.interview_messages (session_id, id);

alter table public.interview_sessions enable row level security;
alter table public.interview_messages enable row level security;

create policy "interview_sessions: read own" on public.interview_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "interview_messages: read own" on public.interview_messages
  for select to authenticated using ((select auth.uid()) = user_id);

-- AI usage and cost log --------------------------------------------------------
create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null,
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_usd numeric(10, 6) not null default 0,
  created_at timestamptz not null default now()
);

create index ai_usage_user_idx on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;

create policy "ai_usage: read own" on public.ai_usage
  for select to authenticated using ((select auth.uid()) = user_id);
