// Pure progress rules, kept free of React Native imports so they can be unit tested.
import type { BackgroundId } from '../content/backgrounds';
import type { BranchId, PathId } from '../content/types';
import { dayKey, daysBetween } from '../lib/date';

export type LessonResult = {
  /** Share of exercises answered right on first try, 0..1. */
  score: number;
  xp: number;
  completedAt: string;
};

export type Streak = { current: number; longest: number; lastDay: string | null };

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

/** XP for a finished lesson: 10 base + up to 5 for accuracy. Replays give half. */
export function xpFor(score: number, replay: boolean): number {
  const xp = 10 + Math.round(score * 5);
  return replay ? Math.ceil(xp / 2) : xp;
}

/** Streak after activity on `today`. Pure, so it can be tested and reused for sync. */
export function nextStreak(s: Streak, today: string): Streak {
  if (s.lastDay === today) return s;
  const gap = s.lastDay ? daysBetween(s.lastDay, today) : Infinity;
  const current = gap === 1 ? s.current + 1 : 1;
  return { current, longest: Math.max(s.longest, current), lastDay: today };
}

/** The streak as shown today: broken if the last active day is before yesterday. */
export function visibleStreak(s: Streak, today: string = dayKey()): number {
  if (!s.lastDay) return 0;
  return daysBetween(s.lastDay, today) <= 1 ? s.current : 0;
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

/** Merges server progress into local progress, keeping the best of both. */
export function mergeProgress(s: LocalProgress, r: RemoteProgress): LocalProgress {
  const completed = { ...s.completed };
  for (const [id, res] of Object.entries(r.completed ?? {})) {
    const mine = completed[id];
    completed[id] = mine
      ? { score: Math.max(mine.score, res.score), xp: Math.max(mine.xp, res.xp), completedAt: mine.completedAt }
      : res;
  }
  const rs = r.streak;
  const streak =
    rs && rs.lastDay && (!s.streak.lastDay || rs.lastDay > s.streak.lastDay)
      ? { ...rs, longest: Math.max(rs.longest, s.streak.longest) }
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
