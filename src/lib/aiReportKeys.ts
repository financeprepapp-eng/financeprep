// Pure helpers of "Report AI answer" (no Supabase import, so tests can load them).
export const REPORT_REASONS = ['wrong', 'harmful', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Same limit as the database. */
export const MAX_REPORT_NOTE = 500;

export type ReportTarget = {
  sessionId: string;
  /** Which answer of the interviewer, counted from 0 in the order shown. Null: the feedback. */
  answer: number | null;
};

/** Position of message `index` among the interviewer's answers (what the server counts). */
export function answerNumber(messages: readonly { role: 'user' | 'assistant' }[], index: number): number {
  let n = -1;
  for (let i = 0; i <= index && i < messages.length; i++) if (messages[i].role === 'assistant') n++;
  return n;
}

/** Key of a target, to remember on the screen what was already reported. */
export const reportKey = (target: ReportTarget) => `${target.sessionId}:${target.answer ?? 'feedback'}`;
