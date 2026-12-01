import { FunctionsHttpError } from '@supabase/supabase-js';

import type { PathId } from '@/content/types';
import { LOCALE_ENGLISH_NAMES, t, type Locale } from '@/i18n';

import { supabase } from './supabase';

export type Feedback = {
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  recommended_topics: string[];
};

export type RecruiterResponse = {
  sessionId?: string;
  reply?: string;
  turnsLeft?: number;
  feedback?: Feedback;
};

export class RecruiterError extends Error {
  constructor(
    message: string,
    public code?: string
  ) {
    super(message);
  }
}

async function call(body: Record<string, unknown>): Promise<RecruiterResponse> {
  const { data, error } = await supabase.functions.invoke<RecruiterResponse>('recruiter', { body });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      const payload = await error.context.json().catch(() => ({}));
      throw new RecruiterError(payload.error ?? t('common.somethingWrong'), payload.code);
    }
    throw new RecruiterError(t('chat.unreachable'));
  }
  return data ?? {};
}

// The recruiter speaks the app language. Sent on every call, so switching language mid-interview works too.
const lang = (locale: Locale) => LOCALE_ENGLISH_NAMES[locale];

export const startInterview = (path: PathId, locale: Locale) => call({ action: 'start', path, language: lang(locale) });
export const sendAnswer = (sessionId: string, message: string, locale: Locale) =>
  call({ action: 'reply', sessionId, message, language: lang(locale) });
export const finishInterview = (sessionId: string, locale: Locale) => call({ action: 'finish', sessionId, language: lang(locale) });
