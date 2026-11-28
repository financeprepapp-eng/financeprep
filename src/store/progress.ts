import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PathId } from '@/content/types';
import { dayKey, daysBetween } from '@/lib/date';

export type LessonResult = {
  /** Share of exercises answered right on first try, 0..1. */
  score: number;
  xp: number;
  completedAt: string;
};

export type Streak = { current: number; longest: number; lastDay: string | null };

export const DAILY_GOAL_XP = 30;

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

type State = {
  onboarded: boolean;
  paths: PathId[];
  activePath: PathId | null;
  guest: boolean;
  completed: Record<string, LessonResult>;
  xp: number;
  dailyXp: Record<string, number>;
  streak: Streak;
  /** Bumped on each local change, used to know what to sync. */
  updatedAt: string | null;

  choosePaths: (paths: PathId[]) => void;
  setActivePath: (p: PathId) => void;
  setGuest: (g: boolean) => void;
  completeLesson: (lessonId: string, score: number) => { xp: number; streak: Streak; firstToday: boolean };
  mergeRemote: (r: {
    paths?: PathId[] | null;
    xp?: number;
    streak?: Streak;
    completed?: Record<string, LessonResult>;
  }) => void;
  reset: () => void;
};

const initial = {
  onboarded: false,
  paths: [] as PathId[],
  activePath: null as PathId | null,
  guest: false,
  completed: {} as Record<string, LessonResult>,
  xp: 0,
  dailyXp: {} as Record<string, number>,
  streak: { current: 0, longest: 0, lastDay: null } as Streak,
  updatedAt: null as string | null,
};

export const useProgress = create<State>()(
  persist(
    (set, get) => ({
      ...initial,

      choosePaths: (paths) =>
        set({ paths, activePath: paths[0] ?? null, onboarded: paths.length > 0, updatedAt: new Date().toISOString() }),

      setActivePath: (p) => set({ activePath: p }),

      setGuest: (guest) => set({ guest }),

      completeLesson: (lessonId, score) => {
        const s = get();
        const today = dayKey();
        const prev = s.completed[lessonId];
        const xp = xpFor(score, !!prev);
        const firstToday = s.streak.lastDay !== today;
        const streak = nextStreak(s.streak, today);
        set({
          completed: {
            ...s.completed,
            [lessonId]: {
              score: Math.max(score, prev?.score ?? 0),
              xp: (prev?.xp ?? 0) + xp,
              completedAt: new Date().toISOString(),
            },
          },
          xp: s.xp + xp,
          dailyXp: { ...s.dailyXp, [today]: (s.dailyXp[today] ?? 0) + xp },
          streak,
          updatedAt: new Date().toISOString(),
        });
        return { xp, streak, firstToday };
      },

      mergeRemote: (r) => {
        const s = get();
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
        set({
          completed,
          xp: Math.max(s.xp, r.xp ?? 0),
          streak,
          paths,
          activePath: s.activePath ?? paths[0] ?? null,
          onboarded: s.onboarded || paths.length > 0,
        });
      },

      reset: () => set({ ...initial }),
    }),
    {
      name: 'financeprep-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ choosePaths, setActivePath, setGuest, completeLesson, mergeRemote, reset, ...data }) => data,
    }
  )
);
