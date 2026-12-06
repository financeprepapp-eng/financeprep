// In-memory store and scripted model for unit tests, the offline eval and local demos.
// Not used by the Edge Function.

import type { Access, RateState } from './limits.ts';
import type { LlmClient, LlmRequest, LlmResponse } from './llm.ts';
import type { InterviewStore, NewSession, UsageLog } from './store.ts';
import { TRACKS } from './tracks.ts';
import type { Feedback, MessageMeta, Session, StoredMessage } from './types.ts';

type Row = Session & { feedback: Feedback | null; endReason: string | null; createdAt: Date; engine: 'v1' | 'v2' };

export class MemoryStore implements InterviewStore {
  sessions = new Map<string, Row>();
  msgs = new Map<string, (StoredMessage & { at: Date })[]>();
  usage: (UsageLog & { at: Date })[] = [];
  profile: Access = { premium: true, plan: 'subscription', sprintStartedAt: null };
  now: () => Date = () => new Date();
  private seq = 0;

  async access() {
    return this.profile;
  }
  async rateState(userId: string, now: Date): Promise<RateState> {
    const mine = this.usage.filter((u) => u.userId === userId);
    const within = (ms: number) => mine.filter((u) => now.getTime() - u.at.getTime() < ms);
    return {
      callsLastMinute: within(60_000).length,
      callsLastDay: within(86_400_000).length,
      costLastDayUsd: within(86_400_000).reduce((s, u) => s + u.costUsd, 0),
    };
  }
  async countSessions(userId: string, since: string | null) {
    return [...this.sessions.values()].filter((s) => s.userId === userId && (!since || s.createdAt >= new Date(since))).length;
  }
  async countTrackSessions(userId: string, track: string) {
    return [...this.sessions.values()].filter((s) => s.userId === userId && s.track === track).length;
  }
  async activeSessions(userId: string) {
    return [...this.sessions.values()]
      .filter((s) => s.userId === userId && s.status === 'active')
      .map((s) => ({ id: s.id, lastActivity: (this.msgs.get(s.id)?.at(-1)?.at ?? s.createdAt).toISOString() }));
  }
  async createSession(s: NewSession) {
    const id = `session-${++this.seq}`;
    const row: Row = {
      id,
      userId: s.userId,
      track: s.track,
      path: TRACKS[s.track].path,
      status: 'active',
      mockNumber: s.mockNumber,
      length: s.length,
      mode: s.mode,
      language: s.language,
      injectionFlags: 0,
      feedback: null,
      endReason: null,
      createdAt: this.now(),
      engine: 'v2',
    };
    this.sessions.set(id, row);
    this.msgs.set(id, []);
    return row;
  }
  async getSession(id: string) {
    return this.sessions.get(id) ?? null;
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
  async logUsage(row: UsageLog) {
    this.usage.push({ ...row, at: this.now() });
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
