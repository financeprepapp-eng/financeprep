import type { PathId } from '@/content/types';
import { ownedByOther, progressRows, useProgress, type LessonResult } from '@/store/progress';

import { supabase } from './supabase';

/**
 * Progress lives on the device first (works offline) and is mirrored to Supabase
 * when the user is signed in. Merge rule: keep the best of both sides.
 */
/**
 * Makes sure the progress on this device belongs to `userId` before anything is merged or
 * uploaded. Progress left behind by another account is cleared; guest progress is adopted.
 */
export function claimProgress(userId: string): boolean {
  const s = useProgress.getState();
  if (ownedByOther(s.ownerId, userId)) s.reset();
  const adopted = useProgress.getState().ownerId !== userId;
  if (adopted) useProgress.getState().setOwner(userId);
  // Guest lessons joining an account: merged once, in the pull that follows.
  if (adopted && Object.keys(useProgress.getState().completed).length > 0) adopting = userId;
  return adopted;
}

/** Account whose first pull must treat the local progress as guest progress. */
let adopting: string | null = null;

/** False once someone signed out or switched account while a request was on its way. */
const stillOwner = (userId: string) => useProgress.getState().ownerId === userId;

export async function pullProgress(userId: string) {
  claimProgress(userId);
  const [{ data: profile, error: e1 }, { data: rows, error: e2 }] = await Promise.all([
    supabase.from('profiles').select('paths, xp, streak_current, streak_longest, streak_last_day').eq('id', userId).maybeSingle(),
    supabase.from('lesson_progress').select('lesson_id, score, xp, completed_at').eq('user_id', userId),
  ]);
  if (e1 || e2) throw e1 ?? e2;
  // A late answer must not put this account's progress back on a device that was signed out meanwhile.
  if (!stillOwner(userId)) return;
  const adopt = adopting === userId;
  adopting = null;
  const completed: Record<string, LessonResult> = {};
  for (const r of rows ?? []) completed[r.lesson_id] = { score: r.score, xp: r.xp, completedAt: r.completed_at };
  useProgress.getState().mergeRemote({
    paths: (profile?.paths as PathId[] | null) ?? null,
    xp: profile?.xp ?? 0,
    streak: profile
      ? { current: profile.streak_current, longest: profile.streak_longest, lastDay: profile.streak_last_day }
      : undefined,
    completed,
  }, adopt);
}

export async function pushProgress(userId: string) {
  claimProgress(userId);
  if (!stillOwner(userId)) return;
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
  // Values are brought into the ranges the server enforces, so one odd entry cannot fail the batch.
  const rows = progressRows(s.completed, userId);
  let { error: e2 } = rows.length
    ? await supabase.from('lesson_progress').upsert(rows, { onConflict: 'user_id,lesson_id' })
    : { error: null };
  if (e2) {
    // The server takes a batch all or nothing. Save lesson by lesson so one rejected row
    // does not cost the backup of all the others.
    let saved = 0;
    for (const row of rows) {
      const { error } = await supabase.from('lesson_progress').upsert(row, { onConflict: 'user_id,lesson_id' });
      if (!error) saved += 1;
    }
    if (saved === rows.length) e2 = null;
    else console.warn(`Progress sync: ${rows.length - saved} of ${rows.length} lessons were rejected`);
  }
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
