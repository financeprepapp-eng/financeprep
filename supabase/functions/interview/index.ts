// AI recruiter v2: role-specific mock interviews (IB, five quant roles, four PE formats).
// The conversation logic lives in ../_shared/interview; this file only wires it to HTTP,
// Supabase and the Claude API.
//
// Switched off by default. To turn it on for the project:
//   npx supabase functions deploy interview
//   npx supabase secrets set ANTHROPIC_API_KEY=... INTERVIEW_V2_ENABLED=true
// Optional secrets: INTERVIEW_MODEL_<TASK>, INTERVIEW_EFFORT_<TASK> (TASK = INTERVIEWER, GRADER,
// SCREEN), INTERVIEW_SCREEN=false, INTERVIEW_ALLOWED_ORIGIN, INTERVIEW_BETA_USERS (comma-separated
// user ids that may use the function while INTERVIEW_V2_ENABLED is not "true").
// The API key never leaves this function. SUPABASE_* variables are provided by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { createEngine, InterviewError } from '../_shared/interview/engine.ts';
import { createAnthropicLlm } from '../_shared/interview/llm.ts';
import { resolveTasks } from '../_shared/interview/models.ts';
import { TRACK_IDS, TRACKS, turnBudget } from '../_shared/interview/tracks.ts';
import { createSupabaseStore } from './supabaseStore.ts';

const env = (name: string) => Deno.env.get(name);
const enabled = env('INTERVIEW_V2_ENABLED') === 'true';
const betaUsers = new Set((env('INTERVIEW_BETA_USERS') ?? '').split(',').map((s) => s.trim()).filter(Boolean));

// A typo in a model secret fails here, at start-up, not in the middle of an interview.
const tasks = resolveTasks(env);
const anthropic = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY'), maxRetries: 2, timeout: 60_000 });
const admin = createClient(env('SUPABASE_URL')!, env('SUPABASE_SERVICE_ROLE_KEY')!);
const engine = createEngine({
  // deno-lint-ignore no-explicit-any
  llm: createAnthropicLlm(anthropic as any, tasks),
  store: createSupabaseStore(admin),
  screen: env('INTERVIEW_SCREEN') !== 'false',
  voiceEnabled: false,
});

const cors = {
  'Access-Control-Allow-Origin': env('INTERVIEW_ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_BODY_BYTES = 16_000;

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra } });
}

/** Track list for the picker. No prompts, references or rubric anchors leave the server. */
function catalog() {
  return TRACK_IDS.map((id) => {
    const t = TRACKS[id];
    return {
      id,
      path: t.path,
      title: t.title,
      subtitle: t.subtitle,
      stages: t.stages.map((s) => s.title),
      rubric: t.rubric.map((c) => ({ key: c.key, label: c.label, weight: c.weight })),
      turns: { short: turnBudget(t, 'short'), full: turnBudget(t, 'full') },
    };
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Identify the caller from their Supabase JWT. Anonymous sessions are not accounts.
  const userClient = createClient(env('SUPABASE_URL')!, env('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: auth } = await userClient.auth.getUser();
  const user = auth.user;
  if (!user || user.is_anonymous) return json({ error: 'Sign in to use the AI recruiter.', code: 'auth' }, 401);

  if (!enabled && !betaUsers.has(user.id)) return json({ error: 'Coming soon.', code: 'coming_soon' }, 503);

  const text = await req.text();
  if (text.length > MAX_BODY_BYTES) return json({ error: 'Request too large', code: 'bad_request' }, 413);
  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Invalid JSON', code: 'bad_request' }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: 'Invalid request', code: 'bad_request' }, 400);

  try {
    switch (body.action) {
      case 'tracks':
        return json({ tracks: catalog() });
      case 'start':
        return json(
          await engine.start({
            userId: user.id,
            track: body.track,
            language: body.language,
            length: body.length,
            mode: body.mode,
            ageConfirmed: body.ageConfirmed,
          })
        );
      case 'reply':
        return json(await engine.reply({ userId: user.id, sessionId: body.sessionId, message: body.message }));
      case 'finish':
        return json(await engine.finish({ userId: user.id, sessionId: body.sessionId }));
      case 'voice_reply':
        // Phase 2. The pipeline exists (_shared/interview/voice.ts); no speech provider is configured yet.
        return json({ error: 'Voice interviews are coming soon.', code: 'coming_soon' }, 501);
      default:
        return json({ error: 'Unknown action', code: 'bad_request' }, 400);
    }
  } catch (e) {
    if (e instanceof InterviewError) {
      const retry = typeof e.extra.retryAfterSec === 'number' ? { 'Retry-After': String(e.extra.retryAfterSec) } : undefined;
      return json({ error: e.message, code: e.code, ...e.extra }, e.status, retry);
    }
    // Details stay in the function log, never in the response.
    console.error(e);
    return json({ error: 'Server error', code: 'server' }, 500);
  }
});
