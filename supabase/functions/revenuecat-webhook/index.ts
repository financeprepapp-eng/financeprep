// RevenueCat webhook: keeps profiles.is_premium in sync with subscriptions.
// Deploy: npx supabase functions deploy revenuecat-webhook --no-verify-jwt
// Secret: npx supabase secrets set REVENUECAT_WEBHOOK_AUTH=<long random string>
// In RevenueCat, set the webhook URL to this function and the Authorization header to the same string.
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const ENTITLEMENT = 'premium';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Events that mean the user has (or keeps) access until expiration_at_ms.
const ACTIVE = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE', 'CANCELLATION', 'BILLING_ISSUE', 'SUBSCRIPTION_EXTENDED', 'TEMPORARY_ENTITLEMENT_GRANT']);
const ENDED = new Set(['EXPIRATION']);

/** Constant-time compare, so the secret can't be guessed via response timing. */
function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

type RcEvent = {
  type: string;
  app_user_id?: string;
  original_app_user_id?: string;
  aliases?: string[];
  entitlement_ids?: string[] | null;
  expiration_at_ms?: number | null;
};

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

  // The app sets the Supabase user id as the RevenueCat app user id.
  const userId = [event.app_user_id, event.original_app_user_id, ...(event.aliases ?? [])].find((id) => id && UUID.test(id));
  if (!userId) return new Response('ok (no Supabase user id)');

  if (event.entitlement_ids && !event.entitlement_ids.includes(ENTITLEMENT)) return new Response('ok (other entitlement)');

  let update: { is_premium: boolean; premium_until: string | null } | null = null;
  if (ACTIVE.has(event.type)) {
    const until = event.expiration_at_ms ? new Date(event.expiration_at_ms).toISOString() : null;
    update = { is_premium: true, premium_until: until };
  } else if (ENDED.has(event.type)) {
    update = { is_premium: false, premium_until: null };
  }
  if (!update) return new Response('ok (ignored)');

  const { error } = await admin.from('profiles').update(update).eq('id', userId);
  if (error) {
    console.error(error);
    return new Response('Database error', { status: 500 });
  }
  return new Response('ok');
});
