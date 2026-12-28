// Checks the caller's sprint purchase directly at RevenueCat and unlocks it. The webhook is the
// normal way; this covers a webhook that is late, was lost after its retries, or never comes
// (for example a restore). It can only unlock, never take access away.
// Deploy: npx supabase functions deploy sync-purchases
// Secret: REVENUECAT_SECRET_KEY (RevenueCat secret API key, v1). Without it the function answers 503
// and the app relies on the webhook alone.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { allowedOrigins, withCors } from '../_shared/cors.ts';
import { premiumActive } from '../_shared/interview/limits.ts';
import { applyUpdates, PROFILE_COLUMNS } from '../_shared/profileStore.ts';
import { eventAllowed, profileUpdates, sandboxPolicy, subscriberEvent, type ProfileRow } from '../_shared/revenuecat.ts';

const ORIGINS = allowedOrigins(Deno.env.get('ALLOWED_ORIGINS'));
const API = Deno.env.get('REVENUECAT_API_URL') ?? 'https://api.revenuecat.com';
const sandbox = sandboxPolicy((name) => Deno.env.get(name));
/** One account may ask RevenueCat once per this many seconds. */
const COOLDOWN_SECONDS = 10;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

Deno.serve((req) => withCors(req, ORIGINS, handle));

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  // Only ever the caller's own purchases: the id comes from the verified token, never from the body.
  const user = (await userClient.auth.getUser()).data.user;
  if (!user) return json({ error: 'Not signed in' }, 401);

  const key = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!key) return json({ error: 'Not configured' }, 503);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const now = new Date();
  const claim = await admin.rpc('claim_purchase_check', { p_user: user.id, p_cooldown_seconds: COOLDOWN_SECONDS });
  if (claim.error) {
    console.error(claim.error.message);
    return json({ error: 'Database error' }, 500);
  }
  if (claim.data !== true) return json({ error: 'Too many requests', retryAfterSec: COOLDOWN_SECONDS }, 429);
  const { data, error } = await admin.from('profiles').select(PROFILE_COLUMNS).eq('id', user.id).single();
  if (error) {
    console.error(error.message);
    return json({ error: 'Database error' }, 500);
  }
  const row = data as ProfileRow;
  if (premiumActive(row, now)) return json({ active: true });

  let subscriber: unknown;
  try {
    const res = await fetch(`${API}/v1/subscribers/${encodeURIComponent(user.id)}`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    subscriber = (await res.json()).subscriber;
  } catch (e) {
    console.error('RevenueCat request failed', e instanceof Error ? e.message : e);
    return json({ error: 'Store service not reachable' }, 502);
  }

  const event = subscriberEvent(user.id, subscriber);
  if (!event || !eventAllowed(event, sandbox)) return json({ active: false });
  const updates = profileUpdates(event, [row], now.getTime());
  const failed = await applyUpdates(admin, [row], updates);
  if (failed) {
    console.error('sync-purchases update failed', failed);
    return json({ error: 'Database error' }, 500);
  }
  return json({ active: premiumActive({ ...row, ...updates[0]?.update }, now) });
}
