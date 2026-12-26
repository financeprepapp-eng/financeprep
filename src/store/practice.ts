// Pure rules for the practice loop: the mistake queue, the lesson goal and the 14-day plan.
// No React Native imports, so everything here is unit tested.
import { nextLesson, sectionsFor, type PathOptions } from '../content';
import type { BranchId, PathId } from '../content/types';
import { addDays, daysBetween } from '../lib/date';

// Mistake queue -------------------------------------------------------------------------
// Every missed exercise comes back on a growing interval (1, 3, 7 days) until it has been
// answered right three times in a row. One wrong answer sends it back to the start.

export type Mistake = { lessonId: string; box: number; due: string };
export type Mistakes = Record<string, Mistake>;

const INTERVALS = [1, 3, 7];

export function recordMiss(m: Mistakes, exerciseId: string, lessonId: string, today: string): Mistakes {
  return { ...m, [exerciseId]: { lessonId, box: 0, due: addDays(today, 1) } };
}

export function recordHit(m: Mistakes, exerciseId: string, today: string): Mistakes {
  const cur = m[exerciseId];
  if (!cur) return m;
  const box = cur.box + 1;
  const { [exerciseId]: _, ...rest } = m;
  if (box >= INTERVALS.length) return rest;
  return { ...rest, [exerciseId]: { ...cur, box, due: addDays(today, INTERVALS[box]) } };
}

/** Exercise ids due today or earlier, oldest first. */
export function dueMistakes(m: Mistakes, today: string, limit = 10): string[] {
  return Object.entries(m)
    .filter(([, x]) => x.due <= today)
    .sort((a, b) => (a[1].due === b[1].due ? a[0].localeCompare(b[0]) : a[1].due.localeCompare(b[1].due)))
    .slice(0, limit)
    .map(([id]) => id);
}

/** Lesson id from an exercise id ("ib1-l2-e3" -> "ib1-l2"). */
export function lessonOf(exerciseId: string): string {
  return exerciseId.replace(/-e\d+$/, '');
}

// Lesson goal ---------------------------------------------------------------------------
// The daily goal counts finished lessons (a review session counts as one), not XP.

export function lessonsToday(
  done: Record<string, number>,
  completed: Record<string, { completedAt: string }>,
  today: string,
  toDay: (iso: string) => string = (iso) => iso.slice(0, 10)
): number {
  // Lessons finished before the counter existed still count, via their completion date.
  const fromCompleted = Object.values(completed).filter((c) => toDay(c.completedAt) === today).length;
  return Math.max(done[today] ?? 0, fromCompleted);
}

// 14-day practice plan ------------------------------------------------------------------

export const PLAN_DAYS = 14;

export type PlanDay = {
  day: number;
  lessons: string[];
  /** Review queue from day 2 on. */
  review: boolean;
  /** Mock interview day (end of each week). */
  mock: boolean;
};

export type PlanInput = {
  path: PathId;
  branch?: BranchId | null;
  /** Lessons whose diagnostic question was missed. They come first. */
  weak: string[];
  dailyLessons: number;
  done?: (id: string) => boolean;
} & PathOptions;

/** Lessons of the path in learning order, respecting a skipped foundations block and the chosen branch. */
export function pathOrder(path: PathId, opts: PathOptions & { branch?: BranchId | null } = {}): string[] {
  const { trunk, branches } = sectionsFor(path, 'en', opts);
  const sections = [
    ...(opts.skipFoundations ? [trunk[1], trunk[0]] : trunk),
    ...branches.filter((b) => !opts.branch || b.key === opts.branch),
  ];
  const ids = sections.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.id)));
  // Known lessons stay available at the very end, as optional refreshers.
  const known = opts.known;
  return known ? [...ids.filter((id) => !known.has(id)), ...ids.filter((id) => known.has(id))] : ids;
}

/**
 * The plan shown after the diagnostic: weak topics first (in path order), then the rest of
 * the path, `dailyLessons` per day for 14 days. A mock interview closes each week.
 */
export function buildPlan(input: PlanInput): PlanDay[] {
  const done = input.done ?? (() => false);
  const order = pathOrder(input.path, input).filter((id) => !done(id));
  const weak = new Set(input.weak);
  const queue = [...order.filter((id) => weak.has(id)), ...order.filter((id) => !weak.has(id))];
  const per = Math.max(1, input.dailyLessons);
  return Array.from({ length: PLAN_DAYS }, (_, i) => ({
    day: i + 1,
    lessons: queue.slice(i * per, i * per + per),
    review: i > 0,
    mock: (i + 1) % 7 === 0,
  }));
}

/** Plan day for today, 1-based, or null before the start or after the end. */
export function planDay(startedOn: string | null, today: string): number | null {
  if (!startedOn) return null;
  const n = daysBetween(startedOn, today) + 1;
  return n >= 1 && n <= PLAN_DAYS ? n : null;
}

/** Today's next lesson: the plan's pick if not done yet, else the path's next lesson. */
export function todaysLesson(plan: PlanDay[], day: number | null, path: PathId, done: (id: string) => boolean, opts: PathOptions = {}) {
  const pick = day ? plan[day - 1]?.lessons.find((id) => !done(id)) : undefined;
  return pick ?? nextLesson(path, done, opts);
}

/** After the diagnostic: skip the shared foundations when the learner is not a beginner, missed no foundations question and got at least half right. */
export function diagnosticSkips(level: string | null, weak: string[], foundations: Set<string>, correct: number, total: number): boolean {
  if (!level || level === 'beginner' || total === 0) return false;
  return !weak.some((id) => foundations.has(id)) && correct * 2 >= total;
}
