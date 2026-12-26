// Deletes the calling user's account and all their data (tables cascade from auth.users).
// Required by Apple for apps that let users create accounts.
// Deploy: npx supabase functions deploy delete-account
// Secret: ACCOUNT_HASH_SECRET (long random string, the same as for recruiter and interview).
//
// Two things are kept, neither of which identifies a person on its own (see the privacy policy):
// a keyed hash of the email with the number of mock interviews used, so deleting and signing up
// again does not reset the free mock, and the cost log without the user.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { emailHash } from '../_shared/account.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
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
  return json({ ok: true });
});
