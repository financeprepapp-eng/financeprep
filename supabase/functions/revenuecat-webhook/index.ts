// RevenueCat webhook: keeps profiles.is_premium in sync with purchases.
// The rules (sprint, refund, transfer) live in ../_shared/revenuecat.ts.
// Deploy: npx supabase functions deploy revenuecat-webhook --no-verify-jwt
// Secret: npx supabase secrets set REVENUECAT_WEBHOOK_AUTH=<long random string>
// In RevenueCat, set the webhook URL to this function and the Authorization header to the same string.
// Sandbox (test) purchases are ignored unless REVENUECAT_SANDBOX_USERS lists the user id
// (comma-separated) or REVENUECAT_ALLOW_SANDBOX=true (TestFlight phase only, remove before launch).
import { createClient } from 'npm:@supabase/supabase-js@2';

import { eventAllowed, eventUserIds, profileUpdates, sandboxPolicy, type ProfileRow, type RcEvent } from '../_shared/revenuecat.ts';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const sandbox = sandboxPolicy((name) => Deno.env.get(name));
/** Constant-time compare, so the secret can't be guessed via response timing. */
function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

Deno.serve(async (req) => {
  const expected = Deno.env.get('REVENUECAT_WEBHOOK_AUTH');
  const got = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!expected || !safeEqual(got, expected)) return new Response('Unauthorized', { status: 401 });

  let event: RcEvent;
  try {
    event = (await req.json()).event;
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (!event?.type) return new Response('Bad request', { status: 400 });
  if (event.type === 'TEST') return new Response('ok');

  const ids = eventUserIds(event);
  if (!ids.length) return new Response('ok (no Supabase user id)');
  // Test purchases cost nothing, so they only unlock access for listed test accounts.
  // Answered with 200 so RevenueCat does not retry.
  if (!eventAllowed(event, sandbox)) return new Response('ok (sandbox purchase ignored)');

  // Any database error answers 500, so RevenueCat retries the event.
  const { data, error } = await admin
    .from('profiles')
    .select('id, is_premium, premium_until, plan, sprint_started_at, rc_event_at')
    .in('id', ids);
  if (error) return dbError(error);

  const updates = profileUpdates(event, data as ProfileRow[], Date.now());
  for (const { id, update } of updates) {
    const { error } = await admin.from('profiles').update(update).eq('id', id);
    if (error) return dbError(error);
  }
  return new Response(updates.length ? 'ok' : 'ok (nothing to change)');
});

function dbError(error: unknown) {
  console.error(error);
  return new Response('Database error', { status: 500 });
}
