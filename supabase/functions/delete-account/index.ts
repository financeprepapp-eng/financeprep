// Deletes the calling user's account and all their data (tables cascade from auth.users).
// Required by Apple for apps that let users create accounts.
// Deploy: npx supabase functions deploy delete-account
// Secrets: ACCOUNT_HASH_SECRET (long random string, the same as for recruiter and interview),
// REVENUECAT_SECRET_KEY (RevenueCat secret API key, to delete the customer record there too).
//
// Two things are kept, neither of which identifies a person on its own (see the privacy policy):
// a keyed hash of the email with the number of mock interviews used, so deleting and signing up
// again does not reset the free mock, and the cost log without the user.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { emailHash } from '../_shared/account.ts';
import { allowedOrigins, withCors } from '../_shared/cors.ts';

// Browser origins that may call this function (secret ALLOWED_ORIGINS). Default: none.
const ORIGINS = allowedOrigins(Deno.env.get('ALLOWED_ORIGINS'));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

Deno.serve((req) => withCors(req, ORIGINS, handle));

async function handle(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data } = await userClient.auth.getUser();
  // Only ever the caller's own account: the id comes from the verified token, never from the body.
  const user = data.user;
  if (!user) return json({ error: 'Not signed in' }, 401);

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Remember the used mocks first. If this fails the account stays and the user can try again;
  // deleting without it would hand out a new free mock.
  const hash = await emailHash(user.email, Deno.env.get('ACCOUNT_HASH_SECRET'));
  if (hash) {
    const { error } = await admin.rpc('account_record_deletion', { p_user: user.id, p_email_hash: hash });
    if (error) {
      console.error('account_record_deletion failed', error.message);
      return json({ error: 'Could not delete account' }, 500);
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error(error);
    return json({ error: 'Could not delete account' }, 500);
  }

  // The account is gone. Also remove the customer record at RevenueCat (app user id = Supabase
  // user id). Best effort: a failure is logged and does not undo the deletion. RevenueCat queues
  // the deletion; 404 means there was no customer.
  const rcKey = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (rcKey) {
    try {
      const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(user.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${rcKey}` },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok && res.status !== 404) console.error('RevenueCat customer deletion failed', res.status);
    } catch (e) {
      console.error('RevenueCat customer deletion failed', e instanceof Error ? e.message : e);
    }
  }
  return json({ ok: true });
}
