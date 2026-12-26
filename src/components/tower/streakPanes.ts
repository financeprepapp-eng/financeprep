// One window per day for the night facade. Pure, no React Native imports.
import { addDays, daysBetween } from '../../lib/date';
import type { Streak } from '../../store/logic';

export type DayPane = 'lit' | 'dark' | 'frozen';
export type PaneDay = { day: string; pane: DayPane; isToday: boolean };

/**
 * Windows from oldest to newest, in whole weeks (Monday to Sunday): `past` holds the weeks
 * before this one, `week` the current one with its coming days still dark.
 * lit = learned that day. Days inside the running streak count as well: after a sync from
 * another device only the length of the streak is known, not each day.
 */
export function streakPanes(
  streak: Streak,
  lessonsDone: Record<string, number>,
  dailyXp: Record<string, number>,
  today: string,
  pastWeeks = 4
): { past: PaneDay[]; week: PaneDay[] } {
  const frozen = new Set(streak.frozenDays ?? []);
  const learned = (day: string) => (lessonsDone[day] ?? 0) > 0 || (dailyXp[day] ?? 0) > 0;
  // Monday 2024-01-01 is the anchor for the weekday.
  const weekday = ((daysBetween('2024-01-01', today) % 7) + 7) % 7;
  const start = addDays(today, -weekday - pastWeeks * 7);

  // Walk back from the last active day. Frozen days hold the streak but do not add to it.
  const run = new Set<string>();
  for (let day = streak.lastDay, left = streak.current; day && left > 0 && day >= start; day = addDays(day, -1)) {
    if (frozen.has(day) && !learned(day)) continue;
    run.add(day);
    left--;
  }

  const days = Array.from({ length: (pastWeeks + 1) * 7 }, (_, i): PaneDay => {
    const day = addDays(start, i);
    const pane: DayPane = day > today ? 'dark' : learned(day) ? 'lit' : frozen.has(day) ? 'frozen' : run.has(day) ? 'lit' : 'dark';
    return { day, pane, isToday: day === today };
  });
  return { past: days.slice(0, pastWeeks * 7), week: days.slice(pastWeeks * 7) };
}
