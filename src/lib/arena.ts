// Client of the Arena (Edge Function `arena`). Not used by any screen while FLAGS.arena is false.
// The phone only shows questions and sends the choice: solutions, clock, points and places stay
// on the server.
import { FunctionsHttpError } from '@supabase/supabase-js';

import type { CrewId } from '@/components/Sprite';
import { FLAGS } from '@/config/flags';
import { getLocale, t } from '@/i18n';
import { useArenaLook } from '@/store/arena';

import type { ArenaPeriod, ArenaQuiz, BannerInfo, FlameItem, FrameItem, RewardKind } from './arenaUi';
import { supabase } from './supabase';

export type ArenaPlayer = { name: string; figure: CrewId; visible: boolean; banner: string | null; frame: FrameItem | null; flame: FlameItem | null; title: ArenaQuiz | null; crown: boolean };
export type QuizState = {
  quiz: ArenaQuiz;
  endsAt: string;
  status: 'open' | 'started' | 'done';
  score: number | null;
  correct: number | null;
  lastScore: number | null;
};
export type ArenaState = {
  /** Null until the first quiz or the first visit to the player page. */
  player: ArenaPlayer | null;
  quizzes: QuizState[];
  /** Look of the banners that can be won this week. */
  look: string;
  /** Banners also carry their month, rarity and number of owners. */
  items: ({ kind: RewardKind; item: string } & Partial<BannerInfo>)[];
  /** Rewards the player has not seen yet. */
  news: { kind: RewardKind; item: string; place: number; quiz: ArenaQuiz }[];
};
export type ArenaQuestion = { done: true } | { done: false; idx: number; prompt: string; options: string[]; msLeft: number; score: number };
export type ArenaAnswer = { answer: number; choice: number | null; points: number; why: string; score: number; correct: number; ms: number; done: boolean };
export type BoardRow = { place: number; points: number; name: string; figure: CrewId; banner: string | null; frame: FrameItem | null; title: ArenaQuiz | null; crown: boolean; me: boolean };
/** Proof from the server that a banner was really won. */
export type ArenaProof = { name: string; quiz: ArenaQuiz; place: number; item: string; endsAt: string; number: string } & BannerInfo;
export type ArenaBoard = { players: number; me: { place: number; points: number } | null; rows: BoardRow[] };

export class ArenaError extends Error {
  constructor(
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  // Belt and braces: with the flag off the app never reaches the function, whatever a screen does.
  if (!FLAGS.arena) throw new ArenaError(t('common.comingSoon'), 'disabled');
  const { data, error } = await supabase.functions.invoke<T>('arena', { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => ({}));
      throw new ArenaError(t('common.somethingWrong'), payload.code);
    }
    throw new ArenaError(t('arena.offline'), 'network');
  }
  return data as T;
}

async function callState(body: Record<string, unknown>): Promise<ArenaState> {
  const state = await call<ArenaState>(body);
  useArenaLook.getState().setFlame(state.player?.flame ?? null);
  return state;
}

export const getArena = () => callState({ action: 'state' });
export const startQuiz = (quiz: ArenaQuiz) => call<{ attemptId: string; finished: boolean }>({ action: 'start', quiz });
/** Questions exist in German and English. */
export const nextQuestion = (attemptId: string) => call<ArenaQuestion>({ action: 'next', attemptId, lang: getLocale() === 'de' ? 'de' : 'en' });
/** `choice` null skips the question. Safe to send again: the first answer that arrived counts. */
export const sendChoice = (attemptId: string, idx: number, choice: number | null) => call<ArenaAnswer>({ action: 'answer', attemptId, idx, choice });
export const getProof = (name: string) => call<ArenaProof>({ action: 'proof', name });
export const getBoard = (quiz: ArenaQuiz, period: ArenaPeriod) => call<ArenaBoard>({ action: 'board', quiz, period });
export const updatePlayer = (change: { reroll?: boolean; figure?: CrewId; visible?: boolean }) => callState({ action: 'profile', ...change });
export const equip = (kind: RewardKind, item: string | null) => callState({ action: 'equip', kind, item });
export const markRewardsSeen = () => call<object>({ action: 'seen' });
