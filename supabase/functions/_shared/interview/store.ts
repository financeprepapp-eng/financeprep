// What the engine needs from a database. supabaseStore.ts implements it for production,
// MemoryStore in testing.ts for tests and evals.

import type { Access, RateState } from './limits.ts';
import type { UsageRow } from './models.ts';
import type { Feedback, InterviewLength, InterviewMode, MessageMeta, Session, StoredMessage, TrackId } from './types.ts';

export type NewSession = {
  userId: string;
  track: TrackId;
  mockNumber: number;
  length: InterviewLength;
  mode: InterviewMode;
  language: string;
};

export type UsageLog = UsageRow & { userId: string; sessionId: string | null; feature: string; model: string };

export interface InterviewStore {
  access(userId: string): Promise<Access>;
  /** Calls and cost of this user in the last minute and the last 24 hours. */
  rateState(userId: string, now: Date): Promise<RateState>;
  /** Sessions the user has started since `since` (all time when null), any engine. */
  countSessions(userId: string, since: string | null): Promise<number>;
  /** Sessions of this user on one track, for the mock number. */
  countTrackSessions(userId: string, track: TrackId): Promise<number>;
  /** Active v2 sessions with the time of their last message. */
  activeSessions(userId: string): Promise<{ id: string; lastActivity: string }[]>;
  createSession(s: NewSession): Promise<Session>;
  getSession(id: string): Promise<(Session & { feedback: Feedback | null; endReason: string | null }) | null>;
  deleteSession(id: string): Promise<void>;
  addFlag(sessionId: string): Promise<number>;
  closeSession(id: string, result: { feedback: Feedback | null; score: number | null; endReason: string }): Promise<void>;
  messages(sessionId: string): Promise<StoredMessage[]>;
  addMessage(sessionId: string, userId: string, role: 'user' | 'assistant', content: string, meta: MessageMeta): Promise<void>;
  sessionTokens(sessionId: string): Promise<number>;
  logUsage(row: UsageLog): Promise<void>;
}
