// AI recruiter: text mock interviews. Deploy: npx supabase functions deploy recruiter
// Secrets: npx supabase secrets set ANTHROPIC_API_KEY=... ACCOUNT_HASH_SECRET=<long random string>
// Optional: AI_GLOBAL_COST_PER_DAY_USD, AI_GLOBAL_CALLS_PER_DAY (app-wide daily budget).
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { emailHash, isVerifiedAccount } from '../_shared/account.ts';
import { allowedOrigins, withCors } from '../_shared/cors.ts';
import { BodyError, readJson } from '../_shared/http.ts';
import { detectInjection, sanitizeCandidateMessage } from '../_shared/interview/guard.ts';
import { BUDGET_BUSY_MAX_SEC, DEFAULT_RESERVE_USD, globalLimits, LIMITS, premiumActive, RESERVE_USD } from '../_shared/interview/limits.ts';
import { asAnswer, FEEDBACK_GUARD, GUARD_NOTE, safeReply } from './guard.ts';
import { FEEDBACK_INSTRUCTIONS, FEEDBACK_SCHEMA, mockNote, PERSONAS, RUBRIC, type PathId } from './personas.ts';

// Model choice per the project plan: Sonnet for the recruiter.
const MODEL = 'claude-sonnet-5-5';
// USD per million tokens (Sonnet 5.5). Cache writes ~1.25x input, reads $0.10.
const PRICE = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };

// Limits. Tune with real usage data.
const MAX_USER_TURNS = 8;
// Offer (keep in sync with src/config/offer.ts). Sprint: one-time purchase with 5 mocks.
// Free users get FREE_MOCKS in total. Subscriptions (tiers, switched off) get a monthly cap.
const OFFER_MODE: 'sprint' | 'tiers' = 'sprint';
const SPRINT_MOCKS = 5;
const FREE_MOCKS = 1;
const SESSIONS_PER_MONTH = { free: 1, premium: 20 };
// Rate, cost and app-wide budget limits are shared with the v2 engine (_shared/interview/limits.ts)
// and enforced in the database (ai_reserve_call), so parallel requests cannot slip past them.
const GLOBAL = globalLimits((name) => Deno.env.get(name));
const MAX_BODY_BYTES = 16_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Bounded like v2: a hanging call must end before the session lock expires.
const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY'), maxRetries: 2, timeout: 60_000 });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

// Browser origins that may call this function (secret ALLOWED_ORIGINS). Default: none.
const ORIGINS = allowedOrigins(Deno.env.get('ALLOWED_ORIGINS'));
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

/** Errors safe to show the user. Anything else becomes a generic message (no internals leak). */
class UserError extends Error {
  constructor(
    message: string,
    public status = 500,
    public code?: string,
    public retryAfterSec?: number
  ) {
    super(message);
  }
}

/** Result of a database call, or an exception. No limit check may pass because a query failed. */
function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
const first = <T>(rows: T | T[] | null): T | undefined => (Array.isArray(rows) ? rows[0] : (rows ?? undefined));

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...securityHeaders, 'Content-Type': 'application/json' } });
}

type Body = (
  | { action: 'start'; path: PathId }
  | { action: 'reply'; sessionId: string; message: string }
  | { action: 'finish'; sessionId: string }
) & { language?: string };

// App languages the recruiter may speak. Anything else falls back to English.
const LANGUAGES = new Set(['English', 'German', 'French', 'Italian', 'Spanish', 'Portuguese', 'Russian', 'Simplified Chinese']);

function languageNote(language: string) {
  return `Conduct the whole interview in ${language}, including all feedback text. Keep standard finance terms (EBITDA, LBO, DCF, IRR) in their usual form.`;
}

type Usage = Anthropic.Beta.BetaUsage;

function price(usage: Usage) {
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cw = usage.cache_creation_input_tokens ?? 0;
  const cr = usage.cache_read_input_tokens ?? 0;
  const cost = (input * PRICE.input + output * PRICE.output + cw * PRICE.cacheWrite + cr * PRICE.cacheRead) / 1_000_000;
  return { input: input + cw + cr, output, cost };
}

/**
 * Books one model call before it runs. The database checks the per-user limits and the app-wide
 * daily budget and writes the ledger row in one locked step (ai_reserve_call).
 */
async function reserve(userId: string, feature: string, sessionId: string): Promise<number> {
  const r = first(
    must(
      await admin.rpc('ai_reserve_call', {
        p_user: userId,
        p_session: sessionId,
        p_feature: feature,
        p_reserve_usd: RESERVE_USD[feature === 'recruiter_feedback' ? 'grader' : 'interviewer'] ?? DEFAULT_RESERVE_USD,
        p_per_minute: LIMITS.callsPerMinute,
        p_per_day: LIMITS.callsPerDay,
        p_user_cost_day: LIMITS.costPerDayUsd,
        p_global_cost_day: GLOBAL.costPerDayUsd,
        p_global_calls_day: GLOBAL.callsPerDay,
        p_global_free_cost_day: GLOBAL.freeCostPerDayUsd,
      })
    ) as { status: string; call_id: number | null; retry_after: number | null }[]
  );
  if (r?.status === 'ok' && r.call_id != null) return Number(r.call_id);
  const retry = r?.retry_after ?? 60;
  // Same codes as the v2 engine, so the app shows the same translated messages.
  if (r?.status === 'rate_minute') throw new UserError('Too many requests. Wait a minute.', 429, 'rate_minute', retry);
  if (r?.status === 'rate_day' || r?.status === 'cost_day') throw new UserError('Daily limit for AI interviews reached. Try again tomorrow.', 429, r.status, retry);
  if (r?.status === 'global_budget' && retry <= BUDGET_BUSY_MAX_SEC) throw new UserError('The interviewer is busy right now. Try again in a moment.', 503, 'ai_busy', retry);
  if (r?.status === 'global_budget') throw new UserError('AI interviews are at capacity for today. Try again tomorrow.', 503, 'ai_budget', retry);
  throw new Error(`ai_reserve_call: ${r?.status}`);
}

/** Replaces the booking with the real usage. Never throws: an unsettled row keeps its higher estimate. */
async function settle(callId: number, usage: Usage | null, ok: boolean) {
  const p = usage ? price(usage) : { input: 0, output: 0, cost: 0 };
  const { error } = await admin.rpc('ai_settle_call', {
    p_call: callId,
    p_model: MODEL,
    p_input_tokens: p.input,
    p_output_tokens: p.output,
    p_cost_usd: p.cost,
    p_ok: ok,
  });
  if (error) console.error('ai_settle_call failed', error.message);
}

async function callModel(
  userId: string,
  feature: string,
  session: { id: string; path: PathId; mock_number: number | null },
  language: string,
  messages: Anthropic.Beta.BetaMessageParam[],
  extra: Partial<Anthropic.Beta.MessageCreateParamsNonStreaming> = {}
) {
  const callId = await reserve(userId, feature, session.id);
  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Caches the persona and the growing transcript between turns.
    cache_control: { type: 'ephemeral' },
    // Persona first so its cache prefix is shared across mocks and languages.
    system: [
      { type: 'text' as const, text: `${PERSONAS[session.path].prompt}\n\n${GUARD_NOTE}` },
      ...[mockNote(session.path, session.mock_number ?? 1), language === 'English' ? null : languageNote(language)]
        .filter((x): x is string => !!x)
        .map((text) => ({ type: 'text' as const, text })),
    ],
    messages,
    output_config: { effort: 'low' },
    ...extra,
    });
  } catch (e) {
    await settle(callId, null, false);
    throw e;
  }
  await settle(callId, response.usage, response.stop_reason !== 'refusal');
  if (response.stop_reason === 'refusal') throw new UserError('The interviewer could not answer that. Try rephrasing.');
  return response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
}

async function history(sessionId: string): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const { data, error } = await admin
    .from('interview_messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('id');
  if (error) throw new Error(error.message);
  // The API needs the first message to be from the user.
  return [
    { role: 'user', content: 'Hi, I am ready for the interview.' },
    ...(data ?? []).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.role === 'user' ? asAnswer(m.content) : m.content })),
  ];
}

/** The plan's mock allowance and the date from which sessions count (null: ever). */
async function quota(userId: string) {
  // A failed read stops the request: it must not turn into "free user" or "no limit".
  const data = must(await admin.from('profiles').select('is_premium, premium_until, plan, sprint_started_at, age_confirmed_at').eq('id', userId).maybeSingle()) as {
    is_premium: boolean | null;
    premium_until: string | null;
    plan: string | null;
    sprint_started_at: string | null;
    age_confirmed_at: string | null;
  } | null;
  if (!data) throw new Error('profile missing');
  // Stored on the account (profiles.age_confirmed_at), never taken from the request.
  if (!data.age_confirmed_at) throw new UserError('AI interviews are for users aged 16 and over.', 403, 'age');
  const premium = premiumActive(data, new Date());
  if (OFFER_MODE === 'sprint' && premium && data.plan === 'sprint') {
    return { premium, limit: SPRINT_MOCKS, since: data.sprint_started_at as string | null };
  }
  if (OFFER_MODE === 'sprint' && !premium) return { premium, limit: FREE_MOCKS, since: null }; // lifetime
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  return { premium, limit: premium ? SESSIONS_PER_MONTH.premium : SESSIONS_PER_MONTH.free, since: monthStart };
}

type Session = { id: string; path: PathId; mock_number: number | null };

async function finish(userId: string, session: Session, language: string) {
  const messages = await history(session.id);
  messages.push({ role: 'user', content: `${FEEDBACK_INSTRUCTIONS}\n\n${FEEDBACK_GUARD}` });
  const text = await callModel(userId, 'recruiter_feedback', session, language, messages, {
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: FEEDBACK_SCHEMA } },
  });
  const feedback = JSON.parse(text);
  const score = Math.max(0, Math.min(100, Math.round(feedback.score)));
  const rubric = Object.fromEntries(RUBRIC.map((k) => [k, Math.max(1, Math.min(5, Math.round(feedback.rubric?.[k] ?? 1)))]));
  feedback.rubric = rubric;
  must(
    await admin
      .from('interview_sessions')
      .update({ status: 'finished', score, feedback, ended_at: new Date().toISOString() })
      .eq('id', session.id)
      .eq('status', 'active')
      .select('id')
  );
  return { ...feedback, score };
}

async function loadSession(sessionId: string, userId: string) {
  const session = must(
    await admin.from('interview_sessions').select('id, path, status, user_id, mock_number, feedback, score').eq('id', sessionId).eq('engine', 'v1').maybeSingle()
  ) as (Session & { user_id: string; status: string; feedback: Record<string, unknown> | null; score: number | null }) | null;
  // Same answer for "does not exist" and "belongs to someone else".
  if (!session || session.user_id !== userId) throw new UserError('Session not found', 404);
  return session;
}

async function userTurns(sessionId: string) {
  const { count, error } = await admin
    .from('interview_messages')
    .select('id', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .eq('role', 'user');
  if (error || count === null) throw new Error(error?.message ?? 'count failed');
  return count;
}

async function saveMessage(session: Session, userId: string, role: 'user' | 'assistant', content: string) {
  must(await admin.from('interview_messages').insert({ session_id: session.id, user_id: userId, role, content }).select('id'));
}

/**
 * The user's open interview on this path, if any. A mock is counted when it starts, and the app
 * only knows the session while its screen is open: without this, closing the screen (or a lost
 * start response) used up the mock and left no way back to it.
 */
async function openSession(userId: string, path: PathId) {
  const session = must(
    await admin
      .from('interview_sessions')
      .select('id, path, mock_number')
      .eq('user_id', userId)
      .eq('engine', 'v1')
      .eq('path', path)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
  ) as Session | null;
  if (!session) return null;
  const messages = (must(
    await admin.from('interview_messages').select('role, content').eq('session_id', session.id).order('id')
  ) ?? []) as { role: 'user' | 'assistant'; content: string }[];
  // A session without its first question is being started by a parallel request, or is about to be discarded.
  if (!messages.some((m) => m.role === 'assistant')) return null;
  return { session, messages };
}

async function start(userId: string, hash: string | null, path: PathId, language: string) {
  const q = await quota(userId);
  const open = await openSession(userId, path);
  if (open) {
    const answered = open.messages.filter((m) => m.role === 'user').length;
    return json({ sessionId: open.session.id, resumed: true, messages: open.messages, turnsLeft: Math.max(0, MAX_USER_TURNS - answered) });
  }
  // Quota check and insert are one locked step in the database: parallel starts cannot all pass.
  const r = first(
    must(
      await admin.rpc('interview_start_session', {
        p_user: userId,
        p_engine: 'v1',
        p_path: path,
        p_track: null,
        p_length: null,
        p_mode: 'text',
        p_language: language,
        p_limit: q.limit,
        p_since: q.since,
        p_max_active: null,
        p_idle_minutes: null,
        // Mocks used by a deleted account with the same email count against the free allowance.
        p_email_hash: hash,
      })
    ) as { status: string; session_id: string | null; mock_number: number | null; used: number }[]
  );
  if (r?.status === 'limit') {
    return json({ error: q.premium ? 'All mock interviews of your plan are used.' : 'Free mock interview used.', code: 'limit', premium: q.premium }, 402);
  }
  if (r?.status !== 'ok' || !r.session_id) throw new Error(`interview_start_session: ${r?.status}`);
  const session: Session = { id: r.session_id, path, mock_number: r.mock_number };
  try {
    const reply = safeReply(await callModel(userId, 'recruiter', session, language, await history(session.id)), language);
    await saveMessage(session, userId, 'assistant', reply);
    return json({ sessionId: session.id, reply, turnsLeft: MAX_USER_TURNS, mocksLeft: q.limit - r.used - 1 });
  } catch (e) {
    // Do not charge the user a mock for an interview that never started.
    // Also gives the mock back to the purchase it was booked on.
    const { error } = await admin.rpc('interview_discard_session', { p_session: session.id });
    if (error) console.error('interview_discard_session failed', error.message);
    throw e;
  }
}

/** One reply or finish per session at a time. The lock expires by itself after a crash. */
async function exclusive(sessionId: string, userId: string, work: () => Promise<Response>): Promise<Response> {
  const locked = must(await admin.rpc('interview_lock_session', { p_session: sessionId, p_user: userId, p_seconds: LIMITS.sessionLockSeconds }));
  if (locked !== true) throw new UserError('Your previous message is still being processed.', 409, 'busy', 5);
  try {
    return await work();
  } finally {
    const { error } = await admin.rpc('interview_unlock_session', { p_session: sessionId });
    if (error) console.error('unlock failed', error.message);
  }
}

async function reply(userId: string, sessionId: string, message: string, language: string) {
  // Read again now that the session is ours: a parallel request may have finished it.
  const session = await loadSession(sessionId, userId);
  if (session.status !== 'active') return json({ error: 'This interview is finished.', code: 'finished' }, 409);
  const before = await userTurns(session.id);
  // All answers are in (an earlier feedback call failed): no further answer, grade what is there.
  if (before >= MAX_USER_TURNS) return json({ feedback: await finish(userId, session, language) });
  if (before + 1 >= MAX_USER_TURNS) {
    await saveMessage(session, userId, 'user', message);
    return json({ feedback: await finish(userId, session, language) });
  }
  // The answer is saved only once the interviewer has replied, so a failed or refused call
  // (rate limit, model error) can be retried without the answer counting twice.
  const messages = await history(session.id);
  messages.push({ role: 'user', content: asAnswer(message) });
  const text = safeReply(await callModel(userId, 'recruiter', session, language, messages), language);
  await saveMessage(session, userId, 'user', message);
  // Counted for the cost and quality review (interview_sessions.injection_flags).
  if (detectInjection(message).length > 0) await admin.rpc('interview_add_flag', { p_session: session.id });
  await saveMessage(session, userId, 'assistant', text);
  return json({ reply: text, turnsLeft: MAX_USER_TURNS - (before + 1) });
}

Deno.serve((req) => withCors(req, ORIGINS, handle));

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Identify the caller from their Supabase JWT. Anonymous sessions are not accounts.
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth } = await userClient.auth.getUser();
  const user = auth.user;
  if (!user || user.is_anonymous) return json({ error: 'Sign in to use the AI recruiter.' }, 401);
  if (!isVerifiedAccount(user)) return json({ error: 'Confirm your email address to use the AI recruiter.', code: 'email_unconfirmed' }, 403);

  let body: Body;
  try {
    body = (await readJson(req, MAX_BODY_BYTES)) as Body;
  } catch (e) {
    if (e instanceof BodyError) return json({ error: e.message }, e.status);
    return json({ error: 'Invalid request' }, 400);
  }

  if (!body || typeof body !== 'object' || typeof body.action !== 'string') return json({ error: 'Invalid request' }, 400);
  if (body.action !== 'start' && (typeof body.sessionId !== 'string' || !UUID.test(body.sessionId))) {
    return json({ error: 'Session not found' }, 404);
  }
  const language = typeof body.language === 'string' && LANGUAGES.has(body.language) ? body.language : 'English';

  try {
    if (body.action === 'start') {
      if (typeof body.path !== 'string' || !Object.hasOwn(PERSONAS, body.path)) return json({ error: 'Unknown path' }, 400);
      return await start(user.id, await emailHash(user.email, Deno.env.get('ACCOUNT_HASH_SECRET')), body.path, language);
    }

    if (body.action === 'finish') {
      const sessionId = body.sessionId;
      const seen = await loadSession(sessionId, user.id);
      // Finishing twice returns the stored result and costs nothing.
      if (seen.status !== 'active') return json({ feedback: { ...(seen.feedback ?? {}), score: seen.score } });
      return await exclusive(sessionId, user.id, async () => {
        const session = await loadSession(sessionId, user.id);
        if (session.status !== 'active') return json({ feedback: { ...(session.feedback ?? {}), score: session.score } });
        return json({ feedback: await finish(user.id, session, language) });
      });
    }

    if (body.action === 'reply') {
      const sessionId = body.sessionId;
      // Control and invisible characters are removed, length is capped (same rules as v2).
      const message = sanitizeCandidateMessage(body.message);
      if (!message) return json({ error: 'Empty message' }, 400);
      const seen = await loadSession(sessionId, user.id);
      if (seen.status !== 'active') return json({ error: 'This interview is finished.', code: 'finished' }, 409);
      return await exclusive(sessionId, user.id, () => reply(user.id, sessionId, message, language));
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    if (e instanceof UserError) {
      return json({ error: e.message, ...(e.code ? { code: e.code } : {}), ...(e.retryAfterSec ? { retryAfterSec: e.retryAfterSec } : {}) }, e.status);
    }
    // Details stay in the function log, never in the response.
    console.error(e);
    return json({ error: 'Something went wrong. Try again.' }, 500);
  }
}
