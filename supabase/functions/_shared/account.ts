// Account rules shared by the Edge Functions. No Deno or npm imports, so Node can test them.

/**
 * One spelling per mailbox: case, a "+tag" and (for Gmail) dots do not make a new person.
 * Returns null for anything that is not an email address.
 */
export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const at = email.trim().toLowerCase();
  const i = at.lastIndexOf('@');
  if (i <= 0 || i === at.length - 1) return null;
  let local = at.slice(0, i).split('+')[0];
  let domain = at.slice(i + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') local = local.replaceAll('.', '');
  return local ? `${local}@${domain}` : null;
}

// Used when ACCOUNT_HASH_SECRET is not set, so deleting an account never fails for a missing secret.
const FALLBACK_KEY = 'financeprep-account-hash-v1';

/**
 * Keyed hash (HMAC-SHA256, hex) of the normalized email. Kept after an account is deleted so a
 * new account with the same address does not get the free mock again. The address itself is not
 * stored and cannot be read back from the hash.
 */
export async function emailHash(email: unknown, secret: string | undefined): Promise<string | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(secret?.trim() || FALLBACK_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(normalized)));
  return [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
}

type AuthUser = { is_anonymous?: boolean; email?: string | null; email_confirmed_at?: string | null; confirmed_at?: string | null; phone_confirmed_at?: string | null };

/**
 * AI features cost money per call, so they need an account behind a confirmed mailbox (or phone).
 * Makes throwaway accounts expensive once email confirmation is on in Supabase.
 */
export function isVerifiedAccount(user: AuthUser | null | undefined): boolean {
  if (!user || user.is_anonymous) return false;
  return !!(user.email_confirmed_at || user.phone_confirmed_at || user.confirmed_at);
}
