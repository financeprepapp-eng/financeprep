-- Block field tampering: the app may write these columns (RLS limits it to the own row),
-- so the database enforces sane ranges and formats instead of trusting the client.
-- Max XP per lesson in the app is 15 (src/store/logic.ts).

alter table public.profiles
  add constraint profiles_display_name_len check (display_name is null or char_length(display_name) <= 50),
  add constraint profiles_paths_valid check (paths <@ array['ib', 'pe', 'quant']::text[]),
  add constraint profiles_xp_max check (xp <= 10000000),
  add constraint profiles_streak_valid check (
    streak_current between 0 and 100000
    and streak_longest between 0 and 100000
    and streak_current <= streak_longest
  ),
  add constraint profiles_streak_day_valid check (streak_last_day is null or streak_last_day <= current_date + 1);

alter table public.lesson_progress
  add constraint lesson_progress_id_format check (lesson_id ~ '^[a-z0-9-]{1,40}$'),
  add constraint lesson_progress_xp_max check (xp <= 15),
  add constraint lesson_progress_not_future check (completed_at <= now() + interval '1 day');

-- Interview content written by the Edge Function: cap size as a second line of defense.
alter table public.interview_messages
  add constraint interview_messages_len check (char_length(content) <= 20000);
