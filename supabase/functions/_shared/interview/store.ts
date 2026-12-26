// What the engine needs from a database. supabaseStore.ts implements it for production,
// MemoryStore in testing.ts for tests and evals.

import type { Access, RateDecision } from './limits.ts';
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

/** What happened to a request for a new session. `used` counts the sessions that already existed. */
export type StartDecision = { status: 'ok'; session: Session; used: number } | { status: 'limit' | 'active_session'; used: number };

export type StartRequest = NewSessionInput & {
  /** Mock allowance of the plan and the date from which sessions count (null: ever). */
  limit: number;
  since: string | null;
  maxActive: number;
  idleMinutes: number;
  /** Keyed hash of the caller's email: mocks used by a deleted account with the same address count too. */
  emailHash: string | null;
  now: Date;
};

export type NewSessionInput = Omit<NewSession, 'mockNumber'>;

export type CallReservation = { ok: true; callId: string } | Exclude<RateDecision, { ok: true }>;

export type CallRequest = {
  userId: string;
  sessionId: string | null;
  feature: string;
  /** Booked against the limits until the real cost is known. */
  estimateUsd: number;
  now: Date;
};

/** Real usage of a finished call. null: the call failed before the model answered. */
export type CallResult = (UsageRow & { model: string; ok: boolean }) | null;

export interface InterviewStore {
  access(userId: string): Promise<Access>;
  /**
   * Checks the mock quota and the cap on open sessions and creates the session, as ONE atomic
   * step: parallel requests must not all pass on the same count. Closes abandoned sessions first.
   */
  startSession(req: StartRequest): Promise<StartDecision>;
  /**
   * Checks the rate, cost and app-wide budget limits and books the call, as ONE atomic step,
   * before the model is called. The booking counts against the limits while the call runs.
   */
  reserveCall(req: CallRequest): Promise<CallReservation>;
  /** Replaces the booking of reserveCall with the real usage. Must not throw. */
  settleCall(callId: string, result: CallResult): Promise<void>;
  /** Takes the session for one reply or finish. False while another request holds it. */
  lockSession(sessionId: string, userId: string): Promise<boolean>;
  unlockSession(sessionId: string): Promise<void>;
  getSession(id: string): Promise<(Session & { feedback: Feedback | null; endReason: string | null }) | null>;
  deleteSession(id: string): Promise<void>;
  addFlag(sessionId: string): Promise<number>;
  closeSession(id: string, result: { feedback: Feedback | null; score: number | null; endReason: string }): Promise<void>;
  messages(sessionId: string): Promise<StoredMessage[]>;
  addMessage(sessionId: string, userId: string, role: 'user' | 'assistant', content: string, meta: MessageMeta): Promise<void>;
  sessionTokens(sessionId: string): Promise<number>;
}
