import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { PathId } from '@/content/types';
import { dayKey } from '@/lib/date';

import { mergeProgress, nextStreak, xpFor, type LessonResult, type Plan, type RemoteProgress, type Streak } from './logic';

export * from './logic';

type State = {
  onboarded: boolean;
  paths: PathId[];
  activePath: PathId | null;
  guest: boolean;
  plan: Plan;
  completed: Record<string, LessonResult>;
  xp: number;
  dailyXp: Record<string, number>;
  streak: Streak;
  /** Bumped on each local change, used to know what to sync. */
  updatedAt: string | null;

  choosePaths: (paths: PathId[]) => void;
  setActivePath: (p: PathId) => void;
  setGuest: (g: boolean) => void;
  /** Saves the onboarding plan and picks its path, which marks onboarding done. */
  savePlan: (path: PathId, plan: Plan) => void;
  completeLesson: (lessonId: string, score: number) => { xp: number; streak: Streak; firstToday: boolean };
  mergeRemote: (r: RemoteProgress) => void;
  reset: () => void;
};

const initial = {
  onboarded: false,
  paths: [] as PathId[],
  activePath: null as PathId | null,
  guest: false,
  plan: {
    goal: null,
    level: null,
    branch: null,
    dailyLessons: 2,
    reminder: null,
    skipFoundations: false,
  } as Plan,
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

      savePlan: (path, plan) =>
        set({ plan, paths: [path], activePath: path, onboarded: true, updatedAt: new Date().toISOString() }),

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

      mergeRemote: (r) => set(mergeProgress(get(), r)),

      reset: () => set({ ...initial }),
    }),
    {
      name: 'financeprep-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ choosePaths, setActivePath, setGuest, savePlan, completeLesson, mergeRemote, reset, ...data }) => data,
    }
  )
);
