// AI recruiter v2: role-specific mock interviews (IB, five quant roles, four PE formats).
// The conversation logic lives in ../_shared/interview; this file only wires it to HTTP,
// Supabase and the Claude API.
//
// Switched off by default. To turn it on for the project:
//   npx supabase functions deploy interview
//   npx supabase secrets set ANTHROPIC_API_KEY=... INTERVIEW_V2_ENABLED=true
// Optional secrets: INTERVIEW_MODEL_<TASK>, INTERVIEW_EFFORT_<TASK> (TASK = INTERVIEWER, GRADER,
// SCREEN), INTERVIEW_SCREEN=false, ALLOWED_ORIGINS (web origins that may call the function), INTERVIEW_BETA_USERS (comma-separated
// user ids that may use the function while INTERVIEW_V2_ENABLED is not "true"),
// ACCOUNT_HASH_SECRET (long random string, the same for all functions),
// AI_GLOBAL_COST_PER_DAY_USD and AI_GLOBAL_CALLS_PER_DAY (app-wide daily budget, shared with the
// recruiter function; defaults in _shared/interview/limits.ts).
// The API key never leaves this function. SUPABASE_* variables are provided by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.14.0';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { emailHash, isVerifiedAccount } from '../_shared/account.ts';
import { allowedOrigins, withCors } from '../_shared/cors.ts';
import { BodyError, readJson } from '../_shared/http.ts';
import { createEngine, InterviewError } from '../_shared/interview/engine.ts';
import { globalLimits } from '../_shared/interview/limits.ts';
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
  store: createSupabaseStore(admin, globalLimits(env)),
  screen: env('INTERVIEW_SCREEN') !== 'false',
  voiceEnabled: false,
});

// Browser origins that may call this function (secret ALLOWED_ORIGINS). Default: none.
const ORIGINS = allowedOrigins(env('ALLOWED_ORIGINS') ?? env('INTERVIEW_ALLOWED_ORIGIN'));

const MAX_BODY_BYTES = 16_000;

function json(body: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra } });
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

Deno.serve((req) => withCors(req, ORIGINS, handle));

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Identify the caller from their Supabase JWT. Anonymous sessions are not accounts.
  const userClient = createClient(env('SUPABASE_URL')!, env('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: auth } = await userClient.auth.getUser();
  const user = auth.user;
  if (!user || user.is_anonymous) return json({ error: 'Sign in to use the AI recruiter.', code: 'auth' }, 401);
  if (!isVerifiedAccount(user)) return json({ error: 'Confirm your email address to use the AI recruiter.', code: 'email_unconfirmed' }, 403);

  if (!enabled && !betaUsers.has(user.id)) return json({ error: 'Coming soon.', code: 'coming_soon' }, 503);

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await readJson(req, MAX_BODY_BYTES);
  } catch (e) {
    if (e instanceof BodyError) return json({ error: e.message, code: 'bad_request' }, e.status);
    throw e;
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
            emailHash: await emailHash(user.email, env('ACCOUNT_HASH_SECRET')),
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
}
