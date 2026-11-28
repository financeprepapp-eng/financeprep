import type { PathId } from '@/content/types';
import { useProgress, type LessonResult } from '@/store/progress';

import { supabase } from './supabase';

/**
 * Progress lives on the device first (works offline) and is mirrored to Supabase
 * when the user is signed in. Merge rule: keep the best of both sides.
 */
export async function pullProgress(userId: string) {
  const [{ data: profile, error: e1 }, { data: rows, error: e2 }] = await Promise.all([
    supabase.from('profiles').select('paths, xp, streak_current, streak_longest, streak_last_day').eq('id', userId).maybeSingle(),
    supabase.from('lesson_progress').select('lesson_id, score, xp, completed_at').eq('user_id', userId),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  const completed: Record<string, LessonResult> = {};
  for (const r of rows ?? []) completed[r.lesson_id] = { score: r.score, xp: r.xp, completedAt: r.completed_at };
  useProgress.getState().mergeRemote({
    paths: (profile?.paths as PathId[] | null) ?? null,
    xp: profile?.xp ?? 0,
    streak: profile
      ? { current: profile.streak_current, longest: profile.streak_longest, lastDay: profile.streak_last_day }
      : undefined,
    completed,
  });
}

export async function pushProgress(userId: string) {
  const s = useProgress.getState();
  const { error: e1 } = await supabase
    .from('profiles')
    .update({
      paths: s.paths,
      xp: s.xp,
      streak_current: s.streak.current,
      streak_longest: s.streak.longest,
      streak_last_day: s.streak.lastDay,
    })
    .eq('id', userId);
  const rows = Object.entries(s.completed).map(([lesson_id, r]) => ({
    user_id: userId,
    lesson_id,
    score: r.score,
    xp: r.xp,
    completed_at: r.completedAt,
  }));
  const { error: e2 } = rows.length
    ? await supabase.from('lesson_progress').upsert(rows, { onConflict: 'user_id,lesson_id' })
    : { error: null };
  if (e1 || e2) throw e1 ?? e2;
}

/** Pull then push. Failures are ignored: the next sync will catch up. */
export async function syncProgress(userId: string) {
  try {
    await pullProgress(userId);
    await pushProgress(userId);
  } catch (e) {
    console.warn('Progress sync failed', e);
  }
}
