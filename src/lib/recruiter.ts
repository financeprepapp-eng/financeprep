import { FunctionsHttpError } from '@supabase/supabase-js';

import type { PathId } from '@/content/types';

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
      throw new RecruiterError(payload.error ?? 'Something went wrong', payload.code);
    }
    throw new RecruiterError('Could not reach the interviewer. Check your connection.');
  }
  return data ?? {};
}

export const startInterview = (path: PathId) => call({ action: 'start', path });
export const sendAnswer = (sessionId: string, message: string) => call({ action: 'reply', sessionId, message });
export const finishInterview = (sessionId: string) => call({ action: 'finish', sessionId });
