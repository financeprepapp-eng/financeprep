// AI recruiter: text mock interviews. Deploy: npx supabase functions deploy recruiter
// Secrets: npx supabase secrets set ANTHROPIC_API_KEY=...
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { FEEDBACK_INSTRUCTIONS, FEEDBACK_SCHEMA, PERSONAS, type PathId } from './personas.ts';

// Model choice per the project plan: Sonnet for the recruiter.
const MODEL = 'claude-sonnet-5-5';
// USD per million tokens (Sonnet 5.5). Cache writes ~1.25x input, reads $0.10.
const PRICE = { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 };

// Limits. Tune with real usage data.
const MAX_USER_TURNS = 8;
const MAX_MESSAGE_CHARS = 2000;
const SESSIONS_PER_MONTH = { free: 1, premium: 20 };
// Rate limit: model calls per user per minute (stops scripted abuse and cost spikes).
const CALLS_PER_MINUTE = 6;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const anthropic = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'no-store',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
};

/** Errors safe to show the user. Anything else becomes a generic message (no internals leak). */
class UserError extends Error {}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, ...securityHeaders, 'Content-Type': 'application/json' } });
}

type Body =
  | { action: 'start'; path: PathId }
  | { action: 'reply'; sessionId: string; message: string }
  | { action: 'finish'; sessionId: string };

type Usage = Anthropic.Beta.BetaUsage;

async function logUsage(userId: string, feature: string, usage: Usage) {
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cw = usage.cache_creation_input_tokens ?? 0;
  const cr = usage.cache_read_input_tokens ?? 0;
  const cost = (input * PRICE.input + output * PRICE.output + cw * PRICE.cacheWrite + cr * PRICE.cacheRead) / 1_000_000;
  await admin.from('ai_usage').insert({
    user_id: userId,
    feature,
    model: MODEL,
    input_tokens: input + cw + cr,
    output_tokens: output,
    cost_usd: cost,
  });
}

async function callModel(
  userId: string,
  feature: string,
  path: PathId,
  messages: Anthropic.Beta.BetaMessageParam[],
  extra: Partial<Anthropic.Beta.MessageCreateParamsNonStreaming> = {}
) {
  const response = await anthropic.beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    // Caches the persona and the growing transcript between turns.
    cache_control: { type: 'ephemeral' },
    system: PERSONAS[path].prompt,
    messages,
    output_config: { effort: 'low' },
    ...extra,
  });
  await logUsage(userId, feature, response.usage);
  if (response.stop_reason === 'refusal') throw new UserError('The interviewer could not answer that. Try rephrasing.');
  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
  return text;
}

async function history(sessionId: string): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const { data, error } = await admin
    .from('interview_messages')
    .select('role, content')
    .eq('session_id', sessionId)
    .order('id');
  if (error) throw error;
  // The API needs the first message to be from the user.
  return [
    { role: 'user', content: 'Hi, I am ready for the interview.' },
    ...(data ?? []).map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ];
}

async function isPremium(userId: string) {
  const { data } = await admin.from('profiles').select('is_premium, premium_until').eq('id', userId).maybeSingle();
  return !!data?.is_premium && (!data.premium_until || new Date(data.premium_until) > new Date());
}

async function finish(userId: string, session: { id: string; path: PathId }) {
  const messages = await history(session.id);
  messages.push({ role: 'user', content: FEEDBACK_INSTRUCTIONS });
  const text = await callModel(userId, 'recruiter_feedback', session.path, messages, {
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: FEEDBACK_SCHEMA } },
  });
  const feedback = JSON.parse(text);
  const score = Math.max(0, Math.min(100, Math.round(feedback.score)));
  await admin
    .from('interview_sessions')
    .update({ status: 'finished', score, feedback, ended_at: new Date().toISOString() })
    .eq('id', session.id);
  return { ...feedback, score };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Identify the caller from their Supabase JWT.
  const authHeader = req.headers.get('Authorization') ?? '';
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth } = await userClient.auth.getUser();
  const user = auth.user;
  if (!user) return json({ error: 'Sign in to use the AI recruiter.' }, 401);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  if (!body || typeof body !== 'object' || typeof body.action !== 'string') return json({ error: 'Invalid request' }, 400);
  if (body.action !== 'start' && (typeof body.sessionId !== 'string' || !UUID.test(body.sessionId))) {
    return json({ error: 'Session not found' }, 404);
  }

  try {
    const { count: recent } = await admin
      .from('ai_usage')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', new Date(Date.now() - 60_000).toISOString());
    if ((recent ?? 0) >= CALLS_PER_MINUTE) return json({ error: 'Too many requests. Wait a minute.', code: 'rate_limit' }, 429);

    if (body.action === 'start') {
      if (typeof body.path !== 'string' || !Object.hasOwn(PERSONAS, body.path)) return json({ error: 'Unknown path' }, 400);
      const premium = await isPremium(user.id);
      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);
      const { count } = await admin
        .from('interview_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', monthStart.toISOString());
      const limit = premium ? SESSIONS_PER_MONTH.premium : SESSIONS_PER_MONTH.free;
      if ((count ?? 0) >= limit) {
        return json({ error: premium ? 'Monthly interview limit reached.' : 'Free interview used this month.', code: 'limit', premium }, 402);
      }
      const { data: session, error } = await admin
        .from('interview_sessions')
        .insert({ user_id: user.id, path: body.path })
        .select('id, path')
        .single();
      if (error) throw error;
      const reply = await callModel(user.id, 'recruiter', body.path, await history(session.id));
      await admin.from('interview_messages').insert({ session_id: session.id, user_id: user.id, role: 'assistant', content: reply });
      return json({ sessionId: session.id, reply, turnsLeft: MAX_USER_TURNS });
    }

    const { data: session } = await admin
      .from('interview_sessions')
      .select('id, path, status, user_id')
      .eq('id', body.sessionId)
      .maybeSingle();
    if (!session || session.user_id !== user.id) return json({ error: 'Session not found' }, 404);
    if (session.status !== 'active') return json({ error: 'This interview is finished.' }, 409);

    if (body.action === 'finish') {
      return json({ feedback: await finish(user.id, session) });
    }

    if (body.action === 'reply') {
      const message = (typeof body.message === 'string' ? body.message : '').trim().slice(0, MAX_MESSAGE_CHARS);
      if (!message) return json({ error: 'Empty message' }, 400);
      await admin.from('interview_messages').insert({ session_id: session.id, user_id: user.id, role: 'user', content: message });
      const { count } = await admin
        .from('interview_messages')
        .select('id', { count: 'exact', head: true })
        .eq('session_id', session.id)
        .eq('role', 'user');
      const turns = count ?? 0;
      if (turns >= MAX_USER_TURNS) {
        return json({ feedback: await finish(user.id, session) });
      }
      const reply = await callModel(user.id, 'recruiter', session.path, await history(session.id));
      await admin.from('interview_messages').insert({ session_id: session.id, user_id: user.id, role: 'assistant', content: reply });
      return json({ reply, turnsLeft: MAX_USER_TURNS - turns });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof UserError ? e.message : 'Something went wrong. Try again.' }, 500);
  }
});
