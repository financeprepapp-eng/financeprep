// Client of the AI recruiter v2 (Edge Function `interview`). Not used by any screen while
// FLAGS.interviewV2 is false. The app only ever sends text and receives the interviewer's words:
// prompts, API keys, notes and scoring rules stay on the server.
import { FunctionsHttpError } from '@supabase/supabase-js';

import { FLAGS } from '@/config/flags';
import type { InterviewTrackId } from '@/content/interviewTracks';
import { LOCALE_ENGLISH_NAMES, t, type Locale } from '@/i18n';

import { withPurchaseSync } from './purchases';
import { supabase } from './supabase';

export type InterviewLength = 'short' | 'full';

/** `index` counts from 1. */
export type StageInfo = { id: string; title: string; index: number; total: number };

export type EndReason = 'completed' | 'candidate_request' | 'underage' | 'abuse' | 'abandoned';

export type InterviewTurn = {
  sessionId: string;
  /** The interviewer's words. Empty when the session was closed by the server. */
  reply: string;
  stage: StageInfo;
  turnsLeft: number;
  /** The interview is over: call finishInterviewV2 for the feedback. */
  done: boolean;
  endReason?: EndReason;
  mocksLeft?: number;
  length?: InterviewLength;
  /** Show support information (the candidate's message suggested distress). */
  support?: boolean;
  /** Must be shown in the chat: the user is talking to an AI. */
  aiNotice: string;
};

export type CriterionScore = { key: string; label: string; score: number; evidence: string; comment: string };

export type InterviewFeedback = {
  score: number;
  band: 'strong_hire' | 'likely_pass' | 'borderline' | 'not_ready';
  rubric: Record<string, number>;
  criteria: CriterionScore[];
  summary: string;
  strengths: string[];
  improvements: string[];
  model_answers: { question: string; better_answer: string }[];
  /** unitIds point at units in src/content/units, so the screen can link to lessons. */
  recommended_topics: { id: string; label: string; unitIds: string[] }[];
  confidence: 'low' | 'medium' | 'high';
  disclaimer: string;
};

export type InterviewFinish = { sessionId: string; feedback: InterviewFeedback | null; endReason: string };

export type TrackInfo = {
  id: InterviewTrackId;
  path: string;
  title: string;
  subtitle: string;
  stages: string[];
  rubric: { key: string; label: string; weight: number }[];
  turns: { short: number; full: number };
};

/** Codes the screens handle. Anything else shows the generic error. */
export type InterviewErrorCode =
  | 'disabled'
  | 'coming_soon'
  | 'auth'
  | 'age'
  | 'limit'
  | 'active_session'
  | 'finished'
  | 'rate_minute'
  | 'rate_day'
  | 'cost_day'
  | 'ai_budget'
  | 'busy'
  | 'ai_busy'
  | 'ai_error'
  | 'network';

export class InterviewError extends Error {
  constructor(
    message: string,
    public code?: InterviewErrorCode | string,
    public retryAfterSec?: number,
    /** With code 'limit': whether the server sees a paid plan. */
    public premium?: boolean
  ) {
    super(message);
  }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  // Belt and braces: with the flag off the app never reaches the function, whatever a screen does.
  if (!FLAGS.interviewV2) throw new InterviewError(t('common.comingSoon'), 'disabled');
  const { data, error } = await supabase.functions.invoke<T>('interview', { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => ({}));
      throw new InterviewError(payload.error ?? t('common.somethingWrong'), payload.code, payload.retryAfterSec, payload.premium);
    }
    throw new InterviewError(t('chat.unreachable'), 'network');
  }
  return data as T;
}

export const listTracks = () => call<{ tracks: TrackInfo[] }>({ action: 'tracks' }).then((r) => r.tracks);

/**
 * Stores on the account that the user confirmed being 16 or older. The AI functions read it from
 * there; a flag in the request is not believed. Accounts created through the sign-up form have
 * it already, so this only matters for older accounts. Safe to call again.
 */
export async function confirmAge(): Promise<void> {
  const { error } = await supabase.rpc('confirm_age');
  if (error) throw new InterviewError(t('common.somethingWrong'));
}

/** Starts a mock. The server needs a stored age confirmation on the account (see confirmAge). */
export const startInterviewV2 = (opts: { track: InterviewTrackId; locale: Locale; length?: InterviewLength }) =>
  withPurchaseSync(() =>
    call<InterviewTurn>({
      action: 'start',
      track: opts.track,
      language: LOCALE_ENGLISH_NAMES[opts.locale],
      length: opts.length ?? 'short',
      mode: 'text',
    })
  );

export const sendAnswerV2 = (sessionId: string, message: string) => call<InterviewTurn>({ action: 'reply', sessionId, message });

export const finishInterviewV2 = (sessionId: string) => call<InterviewFinish>({ action: 'finish', sessionId });
