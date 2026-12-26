// Arena: weekly quizzes with rankings. The logic lives in ../_shared/arena and in the database
// functions arena_*; this file only wires it to HTTP and Supabase. It never calls an AI model.
//
// Switched off by default. To turn it on for the project:
//   npx supabase functions deploy arena
//   npx supabase secrets set ARENA_ENABLED=true
// Optional secrets: ARENA_BETA_USERS (comma-separated user ids that may play while ARENA_ENABLED
// is not "true"), ALLOWED_ORIGINS (web origins that may call the function).
import { createClient } from 'npm:@supabase/supabase-js@2';

import { isVerifiedAccount } from '../_shared/account.ts';
import { ArenaError, createArena, type ArenaDb } from '../_shared/arena/service.ts';
import { allowedOrigins, withCors } from '../_shared/cors.ts';
import { BodyError, readJson } from '../_shared/http.ts';

const env = (name: string) => Deno.env.get(name);
const enabled = env('ARENA_ENABLED') === 'true';
const betaUsers = new Set((env('ARENA_BETA_USERS') ?? '').split(',').map((s) => s.trim()).filter(Boolean));
const admin = createClient(env('SUPABASE_URL')!, env('SUPABASE_SERVICE_ROLE_KEY')!);
const ORIGINS = allowedOrigins(env('ALLOWED_ORIGINS'));
const MAX_BODY_BYTES = 2_000;
const UNIQUE_VIOLATION = '23505';

const db: ArenaDb = {
  async rpc(fn, args) {
    const { data, error } = await admin.rpc(fn, args);
    if (error) throw error;
    return data;
  },
  async hasPlayer(userId) {
    const { data, error } = await admin.from('arena_players').select('user_id').eq('user_id', userId).maybeSingle();
    if (error) throw error;
    return !!data;
  },
  async savePlayer(userId, player, create) {
    const { error } = create
      ? await admin.from('arena_players').upsert({ user_id: userId, ...player }, { onConflict: 'user_id' })
      : await admin.from('arena_players').update(player).eq('user_id', userId);
    if (error?.code === UNIQUE_VIOLATION) return 'taken';
    if (error) throw error;
    return 'ok';
  },
  async lastTemplates(userId, quiz) {
    const { data, error } = await admin
      .from('arena_attempts')
      .select('templates, arena_rounds!inner(quiz)')
      .eq('user_id', userId)
      .eq('arena_rounds.quiz', quiz)
      .order('started_at', { ascending: false })
      .limit(1);
    if (error) throw error;
    return data[0]?.templates ?? [];
  },
  async quizOf(userId, attemptId) {
    const { data, error } = await admin.from('arena_attempts').select('arena_rounds!inner(quiz)').eq('id', attemptId).eq('user_id', userId).maybeSingle();
    if (error) throw error;
    // deno-lint-ignore no-explicit-any
    return (data?.arena_rounds as any)?.quiz ?? null;
  },
  async markSeen(userId) {
    const { error } = await admin.from('arena_rewards').update({ seen_at: new Date().toISOString() }).eq('user_id', userId).is('seen_at', null);
    if (error) throw error;
  },
};
const arena = createArena(db);

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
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
  if (!user || user.is_anonymous) return json({ error: 'Sign in to play in the Arena.', code: 'auth' }, 401);
  // One confirmed email per account makes it harder to play the same week many times.
  if (!isVerifiedAccount(user)) return json({ error: 'Confirm your email address to play in the Arena.', code: 'email_unconfirmed' }, 403);
  if (!enabled && !betaUsers.has(user.id)) return json({ error: 'Coming soon.', code: 'coming_soon' }, 503);

  try {
    const body = await readJson(req, MAX_BODY_BYTES);
    if (!body || typeof body !== 'object') return json({ error: 'Invalid request', code: 'bad_request' }, 400);
    return json(await arena(user.id, body));
  } catch (e) {
    if (e instanceof BodyError) return json({ error: e.message, code: 'bad_request' }, e.status);
    if (e instanceof ArenaError) return json({ error: e.message, code: e.code }, e.status);
    // Details stay in the function log, never in the response.
    console.error(e);
    return json({ error: 'Server error', code: 'server' }, 500);
  }
}
