import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { BackgroundId } from '@/content/backgrounds';
import type { PathId } from '@/content/types';
import { dayKey } from '@/lib/date';

import { applyFreezes, freezesOf, lessonXpAfter, mergeProgress, nextStreak, xpFor, type LessonResult, type Plan, type RemoteProgress, type Streak } from './logic';
import { lessonOf, recordHit, recordMiss, type Mistakes } from './practice';

export * from './logic';
export * from './practice';

/** Result of the onboarding diagnostic. */
export type Diagnostic = { path: PathId; correct: number; total: number; weak: string[]; takenOn: string };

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
  /** Day the "streak in danger" screen was last shown, so it shows once a day. */
  riskShownOn: string | null;
  /** Lessons finished per day (YYYY-MM-DD), for the lesson goal. */
  lessonsDone: Record<string, number>;
  /** Missed exercises waiting in the review queue. */
  mistakes: Mistakes;
  diagnostic: Diagnostic | null;
  /** Day the 14-day practice plan started. */
  planStartedOn: string | null;
  /** Bumped on each local change, used to know what to sync. */
  updatedAt: string | null;
  /** Account this device's progress was last synced for. null: guest progress, not tied to anyone yet. */
  ownerId: string | null;
  /** The owner signed out while the progress could not be saved (offline): it waits here for their next sign-in. */
  signedOut: boolean;

  /** Ties the progress on this device to an account (see ownedByOther in logic.ts). */
  setOwner: (userId: string) => void;
  choosePaths: (paths: PathId[]) => void;
  setActivePath: (p: PathId) => void;
  setGuest: (g: boolean) => void;
  setBackground: (b: BackgroundId | null) => void;
  /** Saves the onboarding plan and picks its path, which marks onboarding done. */
  savePlan: (path: PathId, plan: Plan) => void;
  completeLesson: (lessonId: string, score: number) => { xp: number; streak: Streak; firstToday: boolean; freezeEarned: boolean };
  /** Feeds the mistake queue: a miss adds the exercise, a hit moves it along. */
  recordAnswer: (exerciseId: string, lessonId: string, correct: boolean) => void;
  /** A finished review session: XP and the lesson goal, but no lesson marked done. */
  completeReview: (score: number) => { xp: number; streak: Streak; firstToday: boolean; freezeEarned: boolean };
  saveDiagnostic: (d: Diagnostic, missedExerciseIds: string[]) => void;
  /** Lets freezes cover missed days. Returns true when one was used, so the app can show it. */
  spendFreezes: () => boolean;
  markRiskShown: () => void;
  /** `adopt`: guest progress joins an existing account (see mergeProgress). */
  mergeRemote: (r: RemoteProgress, adopt?: boolean) => void;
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
    background: null,
    dailyLessons: 2,
    reminder: null,
    skipFoundations: false,
  } as Plan,
  completed: {} as Record<string, LessonResult>,
  xp: 0,
  dailyXp: {} as Record<string, number>,
  streak: { current: 0, longest: 0, lastDay: null } as Streak,
  riskShownOn: null as string | null,
  lessonsDone: {} as Record<string, number>,
  mistakes: {} as Mistakes,
  diagnostic: null as Diagnostic | null,
  planStartedOn: null as string | null,
  updatedAt: null as string | null,
  ownerId: null as string | null,
  signedOut: false,
};

export const useProgress = create<State>()(
  persist(
    (set, get) => ({
      ...initial,

      setOwner: (ownerId) => set({ ownerId, signedOut: false }),

      choosePaths: (paths) =>
        set({ paths, activePath: paths[0] ?? null, onboarded: paths.length > 0, updatedAt: new Date().toISOString() }),

      setActivePath: (p) => set({ activePath: p }),

      setGuest: (guest) => set({ guest }),

      setBackground: (background) => set({ plan: { ...get().plan, background } }),

      savePlan: (path, plan) =>
        set({ plan, paths: [path], activePath: path, onboarded: true, planStartedOn: dayKey(), updatedAt: new Date().toISOString() }),

      saveDiagnostic: (d, missed) => {
        // Every missed diagnostic question goes straight into the review queue.
        const today = dayKey();
        const mistakes = missed.reduce((m, id) => recordMiss(m, id, lessonOf(id), today), get().mistakes);
        set({ diagnostic: d, mistakes, updatedAt: new Date().toISOString() });
      },

      recordAnswer: (exerciseId, lessonId, correct) => {
        const s = get();
        const today = dayKey();
        set({ mistakes: correct ? recordHit(s.mistakes, exerciseId, today) : recordMiss(s.mistakes, exerciseId, lessonId, today) });
      },

      completeReview: (score) => {
        const s = get();
        const today = dayKey();
        const xp = xpFor(score, false);
        const firstToday = s.streak.lastDay !== today;
        const streak = nextStreak(s.streak, today);
        set({
          xp: s.xp + xp,
          dailyXp: { ...s.dailyXp, [today]: (s.dailyXp[today] ?? 0) + xp },
          lessonsDone: { ...s.lessonsDone, [today]: (s.lessonsDone[today] ?? 0) + 1 },
          streak,
          updatedAt: new Date().toISOString(),
        });
        return { xp, streak, firstToday, freezeEarned: freezesOf(streak) > freezesOf(s.streak) };
      },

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
              // Capped per lesson (the server rejects more); the total XP below still gets the replay XP.
              xp: lessonXpAfter(prev?.xp, xp),
              completedAt: new Date().toISOString(),
            },
          },
          xp: s.xp + xp,
          dailyXp: { ...s.dailyXp, [today]: (s.dailyXp[today] ?? 0) + xp },
          lessonsDone: { ...s.lessonsDone, [today]: (s.lessonsDone[today] ?? 0) + 1 },
          streak,
          updatedAt: new Date().toISOString(),
        });
        return { xp, streak, firstToday, freezeEarned: freezesOf(streak) > freezesOf(s.streak) };
      },

      spendFreezes: () => {
        const { streak } = get();
        const next = applyFreezes(streak, dayKey());
        if (next === streak) return false;
        set({ streak: next, updatedAt: new Date().toISOString() });
        return true;
      },

      markRiskShown: () => set({ riskShownOn: dayKey() }),

      mergeRemote: (r, adopt) => set(mergeProgress(get(), r, adopt)),

      reset: () => set({ ...initial }),
    }),
    {
      name: 'financeprep-progress',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({
        setOwner,
        choosePaths,
        setActivePath,
        setGuest,
        setBackground,
        savePlan,
        completeLesson,
        recordAnswer,
        completeReview,
        saveDiagnostic,
        spendFreezes,
        markRiskShown,
        mergeRemote,
        reset,
        ...data
      }) => data,
    }
  )
);
