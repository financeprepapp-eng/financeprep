// Pure progress rules, kept free of React Native imports so they can be unit tested.
import type { BackgroundId } from '../content/backgrounds';
import type { BranchId, PathId } from '../content/types';
import { addDays, dayKey, daysBetween } from '../lib/date';

export type LessonResult = {
  /** Share of exercises answered right on first try, 0..1. */
  score: number;
  xp: number;
  completedAt: string;
};

export type Streak = {
  current: number;
  longest: number;
  lastDay: string | null;
  /** Streak freezes in stock. Missing in data saved before freezes existed and in server data. */
  freezes?: number;
  /** Recent days (YYYY-MM-DD) a freeze covered, for the week view. */
  frozenDays?: string[];
};

/** Everyone starts with one freeze, earns one every 7 streak days and can hold two. */
export const START_FREEZES = 1;
export const MAX_FREEZES = 2;
export const FREEZE_EVERY = 7;
/** Streak lengths that get the big celebration. The flame changes color at 30 and 100. */
export const STREAK_MILESTONES = [30, 100, 365];

export const DAILY_GOAL_XP = 30;

/** About 15 XP per lesson, so the daily goal follows the lessons per day picked in onboarding. */
export function dailyGoalXp(lessonsPerDay: number | null | undefined): number {
  return lessonsPerDay ? lessonsPerDay * 15 : DAILY_GOAL_XP;
}

export type Goal = 'interview' | 'switch' | 'study' | 'curious';
export type Level = 'beginner' | 'basics' | 'advanced';

/** Learning plan picked in onboarding. */
export type Plan = {
  goal: Goal | null;
  level: Level | null;
  branch: BranchId | null;
  /** Career so far. Missing in plans saved before this was asked. */
  background?: BackgroundId | null;
  /** 1, 2 or 3 lessons per day. */
  dailyLessons: number;
  /** Daily reminder time "HH:MM", or null for none. */
  reminder: string | null;
  /** True when placement showed the shared foundations can be skipped. */
  skipFoundations: boolean;
};

/** Placement: anyone above beginner with at least 2 of 3 right skips the foundations. */
export function placementSkips(level: Level | null, correct: number): boolean {
  return level !== null && level !== 'beginner' && correct >= 2;
}

/**
 * Most XP one lesson can hold in the lesson record. The database rejects more
 * (lesson_progress_xp_max), and one rejected row used to fail the whole sync. Replays still add
 * to the total XP; only the per-lesson record is capped.
 */
export const MAX_LESSON_XP = 15;

/** XP stored on a lesson after a run that earned `earned`. */
export function lessonXpAfter(previous: number | undefined, earned: number): number {
  return Math.min(MAX_LESSON_XP, Math.max(0, previous ?? 0) + Math.max(0, earned));
}

const LESSON_ID = /^[a-z0-9-]{1,40}$/;

export type ProgressRow = { user_id: string; lesson_id: string; score: number; xp: number; completed_at: string };

/**
 * Lesson results as rows the server accepts: values are brought into the ranges the database
 * enforces, and entries it would reject anyway (unknown id format) are left out. Devices can
 * hold values from before the cap existed, so this runs on every push.
 */
export function progressRows(completed: Record<string, LessonResult>, userId: string, now: Date = new Date()): ProgressRow[] {
  const rows: ProgressRow[] = [];
  for (const [lesson_id, r] of Object.entries(completed)) {
    if (!LESSON_ID.test(lesson_id) || !r) continue;
    const at = Date.parse(r.completedAt);
    const score = Number.isFinite(r.score) ? Math.min(1, Math.max(0, r.score)) : 0;
    const xp = Number.isFinite(r.xp) ? Math.min(MAX_LESSON_XP, Math.max(0, Math.round(r.xp))) : 0;
    // A clock that runs ahead must not block the sync (the database allows at most one day ahead).
    const completed_at = Number.isFinite(at) && at <= now.getTime() ? new Date(at).toISOString() : now.toISOString();
    rows.push({ user_id: userId, lesson_id, score, xp, completed_at });
  }
  return rows;
}

/** XP for a finished lesson: 10 base + up to 5 for accuracy. Replays give half. */
export function xpFor(score: number, replay: boolean): number {
  const xp = 10 + Math.round(score * 5);
  return replay ? Math.ceil(xp / 2) : xp;
}

export function freezesOf(s: Streak): number {
  return s.freezes ?? START_FREEZES;
}

/** Full days missed between the last active day and `today`. */
function missedDays(s: Streak, today: string): number {
  return s.lastDay ? Math.max(0, daysBetween(s.lastDay, today) - 1) : 0;
}

/** Uses up freezes for missed days, if there are enough to save the whole gap. Otherwise returns `s` as is. */
export function applyFreezes(s: Streak, today: string): Streak {
  const missed = missedDays(s, today);
  const freezes = freezesOf(s);
  if (!s.lastDay || s.current === 0 || missed === 0 || missed > freezes) return s;
  const covered = Array.from({ length: missed }, (_, i) => addDays(s.lastDay!, i + 1));
  return {
    ...s,
    lastDay: covered[covered.length - 1],
    freezes: freezes - missed,
    frozenDays: [...(s.frozenDays ?? []), ...covered].slice(-14),
  };
}

/** Streak after activity on `today`. Pure, so it can be tested and reused for sync. */
export function nextStreak(prev: Streak, today: string): Streak {
  // Also when the local date went back (flight west, clock changed): the day is already counted.
  if (prev.lastDay && today <= prev.lastDay) return prev;
  const s = applyFreezes(prev, today);
  const gap = s.lastDay ? daysBetween(s.lastDay, today) : Infinity;
  const current = gap === 1 ? s.current + 1 : 1;
  const freezes = Math.min(MAX_FREEZES, freezesOf(s) + (current % FREEZE_EVERY === 0 ? 1 : 0));
  return { ...s, current, longest: Math.max(s.longest, current), lastDay: today, freezes };
}

/** The streak as shown today: broken once more days were missed than freezes can cover. */
export function visibleStreak(s: Streak, today: string = dayKey()): number {
  return s.lastDay && missedDays(s, today) <= freezesOf(s) ? s.current : 0;
}

export type FlameTier = 'fire' | 'blue' | 'violet';

export function flameTier(days: number): FlameTier {
  return days >= 100 ? 'violet' : days >= 30 ? 'blue' : 'fire';
}

/** Hour (local) from which an unfinished day counts as "streak in danger". */
export const RISK_HOUR = 19;

/** True in the evening while the streak still needs a lesson today. */
export function streakAtRisk(s: Streak, today: string, hour: number): boolean {
  return hour >= RISK_HOUR && s.lastDay !== today && visibleStreak(s, today) > 0;
}

export type WeekDay = { day: string; state: 'done' | 'frozen' | 'open' };

/** Monday to Sunday of the week around `today`. */
export function streakWeek(s: Streak, lessonsDone: Record<string, number>, today: string): WeekDay[] {
  const [y, m, d] = today.split('-').map(Number);
  const sinceMonday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => {
    const day = addDays(today, i - sinceMonday);
    return { day, state: lessonsDone[day] ? 'done' : s.frozenDays?.includes(day) ? 'frozen' : 'open' };
  });
}

/**
 * True when the progress on this device was last synced for a different account. It must then
 * be cleared before the new account is loaded, or one person's progress would be merged into
 * another's (security test 2026-12-26, M5). Guest progress (no owner) is adopted by whoever
 * signs in first: that is the normal path from onboarding to an account.
 */
export function ownedByOther(ownerId: string | null | undefined, userId: string): boolean {
  return !!ownerId && ownerId !== userId;
}

export type LocalProgress = {
  paths: PathId[];
  activePath: PathId | null;
  onboarded: boolean;
  completed: Record<string, LessonResult>;
  xp: number;
  streak: Streak;
};

export type RemoteProgress = {
  paths?: PathId[] | null;
  xp?: number;
  streak?: Streak;
  completed?: Record<string, LessonResult>;
};

/**
 * Merges server progress into local progress, keeping the best of both.
 * `adopt`: the local progress was made as a guest and is now joined to an existing account
 * (new phone, "I already have an account" after onboarding). The account then keeps its paths,
 * its streak carries on, and the XP of the guest lessons is added on top.
 */
export function mergeProgress(s: LocalProgress, r: RemoteProgress, adopt = false): LocalProgress {
  if (adopt && r.streak?.lastDay) return adoptGuest(s, r);
  const completed = { ...s.completed };
  for (const [id, res] of Object.entries(r.completed ?? {})) {
    const mine = completed[id];
    completed[id] = mine
      ? { score: Math.max(mine.score, res.score), xp: Math.min(MAX_LESSON_XP, Math.max(mine.xp, res.xp)), completedAt: mine.completedAt }
      : res;
  }
  const rs = r.streak;
  const streak =
    rs && rs.lastDay && (!s.streak.lastDay || rs.lastDay > s.streak.lastDay)
      ? // Local first: freezes live on this device only, the server row does not carry them.
        { ...s.streak, ...rs, longest: Math.max(rs.longest, s.streak.longest) }
      : { ...s.streak, longest: Math.max(s.streak.longest, rs?.longest ?? 0) };
  const paths = s.paths.length ? s.paths : (r.paths ?? []);
  return {
    completed,
    xp: Math.max(s.xp, r.xp ?? 0),
    streak,
    paths,
    activePath: s.activePath ?? paths[0] ?? null,
    onboarded: s.onboarded || paths.length > 0,
  };
}

function adoptGuest(s: LocalProgress, r: RemoteProgress): LocalProgress {
  const base = mergeProgress(s, r);
  const remote = r.completed ?? {};
  const extraXp = Object.entries(s.completed).reduce((sum, [id, res]) => (remote[id] ? sum : sum + Math.max(0, res.xp)), 0);
  const rs = r.streak!;
  const ls = s.streak;
  let streak = base.streak;
  if (ls.lastDay && rs.lastDay && ls.lastDay > rs.lastDay) {
    // The guest lessons were done after the account's last day: they continue its streak when
    // the gap is one day (or covered by freezes on the old device, which we cannot see: one day only).
    const gap = daysBetween(rs.lastDay, ls.lastDay);
    const current = gap <= ls.current ? rs.current + gap : ls.current;
    streak = { ...ls, current, longest: Math.max(rs.longest, ls.longest, current) };
  }
  const paths = [...new Set([...(r.paths ?? []), ...s.paths])];
  return { ...base, streak, paths, xp: (r.xp ?? 0) + extraXp, activePath: s.activePath ?? paths[0] ?? null };
}
