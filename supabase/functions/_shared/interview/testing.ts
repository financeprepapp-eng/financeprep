// In-memory store and scripted model for unit tests, the offline eval and local demos.
// Not used by the Edge Function.

import { checkRate, GLOBAL_DEFAULTS, LIMITS, type Access, type GlobalLimits } from './limits.ts';
import type { LlmClient, LlmRequest, LlmResponse } from './llm.ts';
import type { CallRequest, CallReservation, CallResult, InterviewStore, StartDecision, StartRequest } from './store.ts';
import { TRACKS } from './tracks.ts';
import type { Feedback, MessageMeta, Session, StoredMessage } from './types.ts';

type Row = Session & { feedback: Feedback | null; endReason: string | null; createdAt: Date; engine: 'v1' | 'v2' };

export type UsageEntry = {
  userId: string;
  sessionId: string | null;
  feature: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  status: 'reserved' | 'done' | 'failed';
  at: Date;
  /** The call was made by an account without paid access. */
  freeTier?: boolean;
};

/**
 * Follows the same rules as the database functions (supabase/migrations/..._atomic_ai_limits.sql).
 * Check and write happen without an await in between, which makes them atomic in JavaScript.
 */
export class MemoryStore implements InterviewStore {
  sessions = new Map<string, Row>();
  msgs = new Map<string, (StoredMessage & { at: Date })[]>();
  usage: UsageEntry[] = [];
  profile: Access = { premium: true, plan: 'subscription', sprintStartedAt: null, ageConfirmed: true };
  now: () => Date = () => new Date();
  limits: typeof LIMITS = LIMITS;
  global: GlobalLimits = { ...GLOBAL_DEFAULTS };
  /** Earlier mocks to pretend on a track, so a local chat can open with a later question set. */
  mockOffset = 0;
  /** Development only (live eval, local chat): no quota, no cap on open sessions. */
  unlimitedSessions = false;
  /** Mocks used by deleted accounts, by email hash (table deleted_account_usage). */
  deleted = new Map<string, number>();
  private locks = new Set<string>();
  private seq = 0;

  async access() {
    return this.profile;
  }

  async startSession(req: StartRequest): Promise<StartDecision> {
    const mine = [...this.sessions.values()].filter((s) => s.userId === req.userId);
    for (const s of mine) {
      const last = this.msgs.get(s.id)?.at(-1)?.at ?? s.createdAt;
      if (s.status === 'active' && req.now.getTime() - last.getTime() > req.idleMinutes * 60_000) {
        s.status = 'finished';
        s.endReason = 'abandoned';
      }
    }
    const carried = !req.since && req.emailHash ? (this.deleted.get(req.emailHash) ?? 0) : 0;
    const used = mine.filter((s) => !req.since || s.createdAt >= new Date(req.since)).length + carried;
    if (!this.unlimitedSessions && used >= req.limit) return { status: 'limit', used };
    if (!this.unlimitedSessions && mine.filter((s) => s.status === 'active').length >= req.maxActive) return { status: 'active_session', used };
    const id = `session-${++this.seq}`;
    const row: Row = {
      id,
      userId: req.userId,
      track: req.track,
      path: TRACKS[req.track].path,
      status: 'active',
      mockNumber: mine.filter((s) => s.track === req.track).length + 1 + this.mockOffset,
      length: req.length,
      mode: req.mode,
      language: req.language,
      injectionFlags: 0,
      feedback: null,
      endReason: null,
      createdAt: req.now,
      engine: 'v2',
    };
    this.sessions.set(id, row);
    this.msgs.set(id, []);
    return { status: 'ok', session: row, used };
  }

  async reserveCall(req: CallRequest): Promise<CallReservation> {
    const t = req.now.getTime();
    const day = this.usage.filter((u) => t - u.at.getTime() < 86_400_000);
    const mine = day.filter((u) => u.userId === req.userId);
    const decision = checkRate(
      {
        callsLastMinute: mine.filter((u) => t - u.at.getTime() < 60_000).length,
        callsLastDay: mine.length,
        costLastDayUsd: mine.reduce((s, u) => s + u.costUsd, 0),
      },
      this.limits
    );
    if (!decision.ok) return decision;
    const spent = day.reduce((s, u) => s + u.costUsd, 0);
    // Accounts without paid access only get a part of the budget (ai_reserve_call).
    const freeTier = !this.profile.premium;
    const freeSpent = day.filter((u) => u.freeTier).reduce((s, u) => s + u.costUsd, 0);
    if (
      day.length >= this.global.callsPerDay ||
      spent + req.estimateUsd > this.global.costPerDayUsd ||
      (freeTier && freeSpent + req.estimateUsd > this.global.freeCostPerDayUsd)
    ) {
      return { ok: false, code: 'global_budget', retryAfterSec: 3600 };
    }
    this.usage.push({
      userId: req.userId,
      sessionId: req.sessionId,
      feature: req.feature,
      model: 'pending',
      inputTokens: 0,
      outputTokens: 0,
      costUsd: req.estimateUsd,
      status: 'reserved',
      at: req.now,
      freeTier,
    });
    return { ok: true, callId: String(this.usage.length - 1) };
  }

  async settleCall(callId: string, result: CallResult) {
    const row = this.usage[Number(callId)];
    if (!row || row.status !== 'reserved') return;
    row.status = result?.ok ? 'done' : 'failed';
    row.costUsd = result?.costUsd ?? 0;
    row.inputTokens = result?.inputTokens ?? 0;
    row.outputTokens = result?.outputTokens ?? 0;
    if (result) row.model = result.model;
  }

  async lockSession(sessionId: string, userId: string) {
    if (this.locks.has(sessionId) || this.sessions.get(sessionId)?.userId !== userId) return false;
    this.locks.add(sessionId);
    return true;
  }
  async unlockSession(sessionId: string) {
    this.locks.delete(sessionId);
  }

  async getSession(id: string) {
    return this.sessions.get(id) ?? null;
  }
  /** What the delete-account function does: remember the used mocks, then drop the user's rows. */
  deleteAccount(userId: string, emailHash: string) {
    const own = [...this.sessions.values()].filter((s) => s.userId === userId);
    if (own.length || this.deleted.has(emailHash)) this.deleted.set(emailHash, (this.deleted.get(emailHash) ?? 0) + own.length);
    for (const s of own) {
      this.sessions.delete(s.id);
      this.msgs.delete(s.id);
    }
    for (const u of this.usage) if (u.userId === userId) u.userId = '';
  }
  async deleteSession(id: string) {
    this.sessions.delete(id);
    this.msgs.delete(id);
  }
  async addFlag(id: string) {
    const s = this.sessions.get(id)!;
    s.injectionFlags += 1;
    return s.injectionFlags;
  }
  async closeSession(id: string, result: { feedback: Feedback | null; score: number | null; endReason: string }) {
    const s = this.sessions.get(id)!;
    s.status = 'finished';
    s.feedback = result.feedback;
    s.endReason = result.endReason;
  }
  async messages(id: string) {
    return (this.msgs.get(id) ?? []).map(({ role, content, meta }) => ({ role, content, meta }));
  }
  async addMessage(id: string, _userId: string, role: 'user' | 'assistant', content: string, meta: MessageMeta) {
    this.msgs.get(id)!.push({ role, content, meta, at: this.now() });
  }
  async sessionTokens(id: string) {
    return this.usage.filter((u) => u.sessionId === id).reduce((s, u) => s + u.inputTokens + u.outputTokens, 0);
  }
}

export type Script = (req: LlmRequest, callIndex: number) => string | Record<string, unknown> | Error;

/** A model whose replies come from a function. Records every request it receives. */
export class ScriptedLlm implements LlmClient {
  requests: LlmRequest[] = [];
  constructor(
    private script: Script,
    private usage = { inputTokens: 1000, outputTokens: 100, costUsd: 0.003 }
  ) {}
  async complete(req: LlmRequest): Promise<LlmResponse> {
    const out = this.script(req, this.requests.length);
    this.requests.push(req);
    if (out instanceof Error) throw out;
    return { text: typeof out === 'string' ? out : JSON.stringify(out), model: `scripted-${req.task}`, stopReason: 'end_turn', usage: { ...this.usage } };
  }
}

/** Shorthand for an interviewer turn in a script. */
export function turn(say: string, extra: Record<string, unknown> = {}) {
  return { say, stage: '', move: 'question', note: '', answer_quality: 'none', end: false, end_reason: 'none', ...extra };
}
