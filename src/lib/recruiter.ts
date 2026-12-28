import { FunctionsHttpError } from '@supabase/supabase-js';

import type { PathId } from '@/content/types';
import { LOCALE_ENGLISH_NAMES, t, type Locale } from '@/i18n';

import { withPurchaseSync } from './purchases';
import { supabase } from './supabase';

/** Fixed rubric, scored 1 to 5 in every mock (see supabase/functions/recruiter/personas.ts). */
export const RUBRIC = ['technical', 'structure', 'communication', 'commercial', 'fit'] as const;
export type RubricKey = (typeof RUBRIC)[number];

export type Feedback = {
  score: number;
  /** Missing on mocks from before the rubric existed. */
  rubric?: Record<RubricKey, number>;
  summary: string;
  strengths: string[];
  improvements: string[];
  recommended_topics: string[];
};

export type RecruiterResponse = {
  sessionId?: string;
  /** An open interview was picked up again: everything said so far. */
  messages?: { role: 'user' | 'assistant'; content: string }[];
  reply?: string;
  turnsLeft?: number;
  /** Mocks the plan still allows after this one. */
  mocksLeft?: number;
  feedback?: Feedback;
};

export class RecruiterError extends Error {
  constructor(
    message: string,
    public code?: string,
    /** With code 'limit': whether the server sees a paid plan. */
    public premium?: boolean
  ) {
    super(message);
  }
}

async function call(body: Record<string, unknown>): Promise<RecruiterResponse> {
  const { data, error } = await supabase.functions.invoke<RecruiterResponse>('recruiter', { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => ({}));
      throw new RecruiterError(payload.error ?? t('common.somethingWrong'), payload.code, payload.premium);
    }
    throw new RecruiterError(t('chat.unreachable'));
  }
  return data ?? {};
}

// The recruiter speaks the app language. Sent on every call, so switching language mid-interview works too.
const lang = (locale: Locale) => LOCALE_ENGLISH_NAMES[locale];

export const startInterview = (path: PathId, locale: Locale) =>
  withPurchaseSync(() => call({ action: 'start', path, language: lang(locale) }));
export const sendAnswer = (sessionId: string, message: string, locale: Locale) =>
  call({ action: 'reply', sessionId, message, language: lang(locale) });
export const finishInterview = (sessionId: string, locale: Locale) => call({ action: 'finish', sessionId, language: lang(locale) });

export type MockSummary = { id: string; path: PathId; mockNumber: number | null; score: number | null; rubric: Record<RubricKey, number> | null; endedAt: string | null };

/** Finished mocks of the signed-in user, oldest first (RLS: own rows only). */
export async function finishedMocks(path: PathId): Promise<MockSummary[]> {
  const { data, error } = await supabase
    .from('interview_sessions')
    .select('id, path, mock_number, score, feedback, ended_at')
    .eq('path', path)
    .eq('status', 'finished')
    // Interviews closed without a result (abandoned) have no score and are not shown.
    .not('score', 'is', null)
    .order('created_at');
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    path: r.path,
    mockNumber: r.mock_number,
    score: r.score,
    rubric: (r.feedback as Feedback | null)?.rubric ?? null,
    endedAt: r.ended_at,
  }));
}
