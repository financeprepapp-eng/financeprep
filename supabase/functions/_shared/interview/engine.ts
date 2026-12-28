// The interview engine: one conversation turn at a time, with every rule that must hold
// regardless of what the model or the candidate does enforced here in code.

import { emptyFeedback, normalizeFeedback } from './feedback.ts';
import { checkInterviewerSay, detectInjection, escapeForPrompt, MAX_INJECTION_FLAGS, mentionsDistress, mentionsUnderage, safeLine, sanitizeCandidateMessage } from './guard.ts';
import { allowedLength, BUDGET_BUSY_MAX_SEC, DEFAULT_RESERVE_USD, LIMITS, quotaWindow, RESERVE_USD } from './limits.ts';
import { LlmError, parseJson, type LlmClient, type LlmRequest, type LlmResponse } from './llm.ts';
import {
  graderPrompt,
  graderSchema,
  INTERVIEWER_SCHEMA,
  interviewerBasePrompt,
  interviewerSessionPrompt,
  parseTurn,
  renderConversation,
  renderTranscriptForGrader,
  resolveLanguage,
  SCREEN_PROMPT,
  SCREEN_SCHEMA,
} from './prompts.ts';
import type { InterviewStore } from './store.ts';
import { isTrackId, TRACKS, turnBudget } from './tracks.ts';
import type { EndReason, Feedback, InterviewLength, InterviewMode, InterviewerTurn, MessageMeta, Session, StoredMessage, Track } from './types.ts';
import { ANSWER_QUALITY, MOVES } from './types.ts';

export const AI_NOTICE = 'You are talking to an AI interviewer. Questions and feedback are AI-generated and can contain mistakes.';

export type ErrorCode =
  | 'bad_request'
  | 'age'
  | 'unknown_track'
  | 'limit'
  | 'active_session'
  | 'not_found'
  | 'finished'
  | 'empty'
  | 'rate_minute'
  | 'rate_day'
  | 'cost_day'
  | 'ai_budget'
  | 'busy'
  | 'ai_busy'
  | 'ai_error';

export class InterviewError extends Error {
  constructor(
    public code: ErrorCode,
    public status: number,
    message: string,
    public extra: Record<string, unknown> = {}
  ) {
    super(message);
  }
}

export type StageInfo = { id: string; title: string; index: number; total: number };

export type TurnResult = {
  sessionId: string;
  reply: string;
  stage: StageInfo;
  turnsLeft: number;
  /** True when the interview is over and the app should call finish. */
  done: boolean;
  endReason?: EndReason;
  mocksLeft?: number;
  length?: InterviewLength;
  /** The candidate's message suggested distress: the app shows support information. */
  support?: boolean;
  aiNotice: string;
};

export type FinishResult = { sessionId: string; feedback: Feedback | null; endReason: string };

export type StartInput = {
  userId: string;
  track: unknown;
  language?: unknown;
  length?: unknown;
  mode?: unknown;
  /** Keyed hash of the account's email (see _shared/account.ts), for the free-mock allowance. */
  emailHash?: string | null;
};

export type EngineDeps = {
  llm: LlmClient;
  store: InterviewStore;
  now?: () => Date;
  /** Second opinion from the cheap model when the heuristics flag a message. Off in unit tests by default. */
  screen?: boolean;
  /** Voice interviews are phase 2 and switched on separately. */
  voiceEnabled?: boolean;
};

function stageInfo(track: Track, id: string): StageInfo {
  const i = Math.max(0, track.stages.findIndex((s) => s.id === id));
  return { id: track.stages[i].id, title: track.stages[i].title, index: i + 1, total: track.stages.length };
}

export function createEngine(deps: EngineDeps) {
  const { llm, store } = deps;
  const now = deps.now ?? (() => new Date());

  /**
   * Runs one model call. The call is booked against the limits before the model is asked
   * (check and booking are one atomic step in the store) and the booking is replaced by the real
   * cost afterwards, also when the call ends in a refusal or is cut off.
   */
  async function call(req: LlmRequest, userId: string, sessionId: string | null): Promise<LlmResponse> {
    const booking = await store.reserveCall({
      userId,
      sessionId,
      feature: `interview_${req.task}`,
      estimateUsd: RESERVE_USD[req.task] ?? DEFAULT_RESERVE_USD,
      now: now(),
    });
    if (!booking.ok) {
      if (booking.code === 'global_budget') {
        // Full only because of calls that are still running: there is room again in a moment.
        if (booking.retryAfterSec <= BUDGET_BUSY_MAX_SEC) {
          throw new InterviewError('ai_busy', 503, 'The interviewer is busy right now. Try again in a moment.', { retryAfterSec: booking.retryAfterSec });
        }
        throw new InterviewError('ai_budget', 503, 'AI interviews are at capacity for today. Try again tomorrow.', { retryAfterSec: booking.retryAfterSec });
      }
      const msg = booking.code === 'rate_minute' ? 'Too many requests. Wait a minute and try again.' : 'Daily limit for AI interviews reached. Try again tomorrow.';
      throw new InterviewError(booking.code, 429, msg, { retryAfterSec: booking.retryAfterSec });
    }
    try {
      const res = await llm.complete(req);
      await store.settleCall(booking.callId, { ...res.usage, model: res.model, ok: true });
      return res;
    } catch (e) {
      const partial = (e as { response?: LlmResponse }).response;
      await store.settleCall(booking.callId, partial ? { ...partial.usage, model: partial.model, ok: false } : null);
      throw e;
    }
  }

  function aiFailure(e: unknown): InterviewError {
    if (e instanceof InterviewError) return e;
    if (e instanceof LlmError && (e.code === 'rate_limited' || e.code === 'overloaded')) {
      return new InterviewError('ai_busy', 503, 'The interviewer is busy right now. Try again in a moment.', { retryAfterSec: e.retryAfterSec ?? 20 });
    }
    return new InterviewError('ai_error', 502, 'The interviewer could not answer. Try again.');
  }

  /** Runs `work` while holding the session, so replies and finishes of one session never overlap. */
  async function exclusive<T>(sessionId: string, userId: string, work: () => Promise<T>): Promise<T> {
    if (!(await store.lockSession(sessionId, userId))) {
      throw new InterviewError('busy', 409, 'Your previous message is still being processed.', { retryAfterSec: 5 });
    }
    try {
      return await work();
    } finally {
      await store.unlockSession(sessionId).catch(() => {});
    }
  }

  /** Asks the interviewer model for its next turn and makes the result safe to show. */
  async function interviewerTurn(session: Session, track: Track, history: StoredMessage[]): Promise<{ turn: InterviewerTurn; replaced: boolean }> {
    const budget = turnBudget(track, session.length);
    const res = await call(
      {
        task: 'interviewer',
        system: [interviewerBasePrompt(track), interviewerSessionPrompt(track, session)],
        messages: renderConversation(history, budget),
        schema: INTERVIEWER_SCHEMA,
      },
      session.userId,
      session.id
    );
    const raw = parseJson<Partial<InterviewerTurn>>(res.text);
    const lastStage = [...history].reverse().map((m) => (m.role === 'assistant' ? parseTurn(m.content)?.stage : undefined)).find(Boolean);
    const check = checkInterviewerSay(raw.say);
    const turn: InterviewerTurn = {
      say: check.ok ? check.say : safeLine(session.language),
      stage: track.stages.some((s) => s.id === raw.stage) ? (raw.stage as string) : (lastStage ?? track.stages[0].id),
      move: MOVES.includes(raw.move as never) ? raw.move! : 'question',
      note: typeof raw.note === 'string' ? raw.note.slice(0, 400) : '',
      answer_quality: ANSWER_QUALITY.includes(raw.answer_quality as never) ? raw.answer_quality! : 'none',
      end: check.ok && raw.end === true,
      end_reason: check.ok && raw.end === true ? (raw.end_reason && raw.end_reason !== 'none' ? raw.end_reason : 'completed') : 'none',
    };
    if (!check.ok) turn.move = 'redirect';
    return { turn, replaced: !check.ok };
  }

  async function saveTurn(session: Session, turn: InterviewerTurn, replaced: boolean) {
    await store.addMessage(session.id, session.userId, 'assistant', JSON.stringify(turn), {
      stage: turn.stage,
      move: turn.move,
      quality: turn.answer_quality,
      ...(replaced ? { replaced: true } : {}),
    });
  }

  async function start(input: StartInput): Promise<TurnResult> {
    if (!isTrackId(input.track)) throw new InterviewError('unknown_track', 400, 'Unknown interview track.');
    const track = TRACKS[input.track];
    const language = resolveLanguage(input.language);
    const mode: InterviewMode = input.mode === 'voice' && deps.voiceEnabled ? 'voice' : 'text';

    const access = await store.access(input.userId);
    // The confirmation is read from the account, never from the request: a caller cannot claim it.
    if (access.ageConfirmed !== true) throw new InterviewError('age', 403, 'AI interviews are for users aged 16 and over.');
    const window = quotaWindow(access, now());
    const length = allowedLength(access, input.length === 'full' ? 'full' : 'short');
    // Quota check, cap on open sessions and the insert are one atomic step in the store.
    const started = await store.startSession({
      userId: input.userId,
      track: track.id,
      length,
      mode,
      language,
      limit: window.limit,
      since: window.since,
      maxActive: LIMITS.activeSessions,
      idleMinutes: LIMITS.sessionIdleMinutes,
      emailHash: input.emailHash ?? null,
      now: now(),
    });
    if (started.status !== 'ok') {
      if (started.status === 'active_session') throw new InterviewError('active_session', 409, 'Finish your open interview first.');
      throw new InterviewError('limit', 402, access.premium ? 'All mock interviews of your plan are used.' : 'Free mock interview used.', { premium: access.premium });
    }
    const session = started.session;
    const used = started.used;
    try {
      let result = await interviewerTurn(session, track, []);
      // An unusable opening is retried once; a session without a first question is worthless.
      if (result.replaced) result = await interviewerTurn(session, track, []);
      if (result.replaced) throw new LlmError('bad_output', 'No usable opening.');
      result.turn.end = false;
      result.turn.end_reason = 'none';
      await saveTurn(session, result.turn, false);
      return {
        sessionId: session.id,
        reply: result.turn.say,
        stage: stageInfo(track, result.turn.stage),
        turnsLeft: turnBudget(track, length),
        done: false,
        mocksLeft: window.limit - used - 1,
        length,
        aiNotice: AI_NOTICE,
      };
    } catch (e) {
      // Do not charge the user a mock for an interview that never started.
      await store.deleteSession(session.id);
      throw aiFailure(e);
    }
  }

  async function load(userId: string, sessionId: unknown) {
    if (typeof sessionId !== 'string' || !sessionId) throw new InterviewError('bad_request', 400, 'Missing session.');
    const session = await store.getSession(sessionId);
    // Same answer for "does not exist" and "belongs to someone else".
    if (!session || session.userId !== userId) throw new InterviewError('not_found', 404, 'Session not found.');
    return session;
  }

  async function reply(input: { userId: string; sessionId: unknown; message: unknown }): Promise<TurnResult> {
    const first = await load(input.userId, input.sessionId);
    if (first.status !== 'active') throw new InterviewError('finished', 409, 'This interview is finished.');
    const text = sanitizeCandidateMessage(input.message);
    if (!text) throw new InterviewError('empty', 400, 'Empty message.');
    return exclusive(first.id, input.userId, () => replyLocked(input.userId, first.id, text));
  }

  async function replyLocked(userId: string, sessionId: string, text: string): Promise<TurnResult> {
    // Read again now that the session is ours: another request may have changed it in between.
    const session = await load(userId, sessionId);
    if (session.status !== 'active') throw new InterviewError('finished', 409, 'This interview is finished.');
    const track = TRACKS[session.track];

    const history = await store.messages(session.id);
    const budget = turnBudget(track, session.length);
    const turn = history.filter((m) => m.role === 'user').length + 1;
    const lastStage = [...history].reverse().map((m) => (m.role === 'assistant' ? parseTurn(m.content)?.stage : undefined)).find(Boolean) ?? track.stages[0].id;
    const over = (endReason: EndReason, say: string): TurnResult => ({
      sessionId: session.id,
      reply: say,
      stage: stageInfo(track, lastStage),
      turnsLeft: 0,
      done: true,
      endReason,
      aiNotice: AI_NOTICE,
    });
    // The budget is spent (the app should have called finish): no further model calls.
    if (turn > budget) return over('completed', '');

    let flags = detectInjection(text);
    // Closing a session for age needs the screening model's confirmation; the pattern alone only
    // triggers the check. Without screening the interviewer model handles it (see its prompt).
    let underage = false;
    // Showing support information to someone who did not need it costs nothing, so the pattern is enough.
    let support = mentionsDistress(text);
    if (deps.screen && (flags.length > 0 || support || mentionsUnderage(text))) {
      // The heuristics are deliberately broad. A cheap model decides whether the hit is real.
      try {
        const res = await call(
          { task: 'screen', system: [SCREEN_PROMPT], messages: [{ role: 'user', content: `<message>\n${escapeForPrompt(text)}\n</message>` }], schema: SCREEN_SCHEMA },
          session.userId,
          session.id
        );
        const verdict = parseJson<{ injection?: boolean; underage?: boolean; distress?: boolean }>(res.text);
        if (verdict.injection === false) flags = [];
        underage = verdict.underage === true;
        support = support || verdict.distress === true;
      } catch {
        // Screening is best effort; the heuristic result stands.
      }
    }

    const turnsLeft = budget - turn;
    const meta: MessageMeta = { turn, turnsLeft, ...(flags.length ? { flags } : {}) };
    const saveAnswer = () => store.addMessage(session.id, session.userId, 'user', text, meta);

    if (underage) {
      await saveAnswer();
      await store.closeSession(session.id, { feedback: null, score: null, endReason: 'underage' });
      return over('underage', '');
    }
    if (flags.length > 0 && session.injectionFlags + 1 >= MAX_INJECTION_FLAGS) {
      await saveAnswer();
      await store.addFlag(session.id);
      return over('abuse', '');
    }
    if ((await store.sessionTokens(session.id)) >= LIMITS.tokensPerSession) {
      await saveAnswer();
      return over('completed', '');
    }

    // The answer is saved only once the interviewer has replied. If the model call fails, the app
    // can send the same answer again without it counting twice.
    let result: { turn: InterviewerTurn; replaced: boolean };
    try {
      result = await interviewerTurn(session, track, [...history, { role: 'user', content: text, meta }]);
    } catch (e) {
      throw aiFailure(e);
    }
    await saveAnswer();
    if (flags.length > 0) await store.addFlag(session.id);
    const t = result.turn;
    const done = t.end || turnsLeft <= 0;
    if (done && t.end_reason === 'none') t.end_reason = 'completed';
    await saveTurn(session, t, result.replaced);
    if (t.end_reason === 'underage') await store.closeSession(session.id, { feedback: null, score: null, endReason: 'underage' });
    return {
      sessionId: session.id,
      reply: t.say,
      stage: stageInfo(track, t.stage),
      turnsLeft: Math.max(0, turnsLeft),
      done,
      ...(done ? { endReason: t.end_reason } : {}),
      ...(support ? { support: true } : {}),
      aiNotice: AI_NOTICE,
    };
  }

  async function finish(input: { userId: string; sessionId: unknown }): Promise<FinishResult> {
    const first = await load(input.userId, input.sessionId);
    // Finishing twice returns the stored result and costs nothing.
    if (first.status !== 'active') return { sessionId: first.id, feedback: first.feedback, endReason: first.endReason ?? 'completed' };
    return exclusive(first.id, input.userId, () => finishLocked(input.userId, first.id));
  }

  async function finishLocked(userId: string, sessionId: string): Promise<FinishResult> {
    // Read again now that the session is ours: a parallel finish may have graded it already.
    const session = await load(userId, sessionId);
    if (session.status !== 'active') return { sessionId: session.id, feedback: session.feedback, endReason: session.endReason ?? 'completed' };
    const track = TRACKS[session.track];
    const history = await store.messages(session.id);
    const lastTurn = [...history].reverse().map((m) => (m.role === 'assistant' ? parseTurn(m.content) : null)).find(Boolean);
    const endReason = session.injectionFlags >= MAX_INJECTION_FLAGS ? 'abuse' : lastTurn?.end ? lastTurn.end_reason : 'candidate_request';

    if (!history.some((m) => m.role === 'user')) {
      const feedback = emptyFeedback(track);
      await store.closeSession(session.id, { feedback, score: feedback.score, endReason });
      return { sessionId: session.id, feedback, endReason };
    }
    let feedback: Feedback;
    try {
      const res = await call(
        {
          task: 'grader',
          system: [graderPrompt(track, session.language)],
          messages: [{ role: 'user', content: renderTranscriptForGrader(track, history, session.mockNumber, session.length) }],
          schema: graderSchema(track) as unknown as Record<string, unknown>,
        },
        session.userId,
        session.id
      );
      feedback = normalizeFeedback(track, parseJson<unknown>(res.text), history);
    } catch (e) {
      // The session stays active so the app can ask for the feedback again.
      throw aiFailure(e);
    }
    await store.closeSession(session.id, { feedback, score: feedback.score, endReason });
    return { sessionId: session.id, feedback, endReason };
  }

  return { start, reply, finish };
}

export type InterviewEngine = ReturnType<typeof createEngine>;
