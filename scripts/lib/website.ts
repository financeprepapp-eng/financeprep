// Puts the landing page together from website/src. Used by scripts/build-website.ts and the tests.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const WEBSITE = join(__dirname, '../../website');

export type Api = { url: string; key: string } | null;

/** Address and public key for the waitlist form. Without a key the form stays a preview (null). */
export function waitlistApi(url: string | undefined, key: string | undefined): Api {
  const u = (url ?? '').trim().replace(/\/+$/, '');
  const k = (key ?? '').trim();
  if (!k) return null;
  if (!/^https?:\/\/[^\s/]+$/.test(u)) throw new Error('EXPO_PUBLIC_SUPABASE_URL is missing or not an address');
  // Everything in the page is public, so only the publishable (or old "anon") key may go in.
  let role = '';
  if (k.startsWith('eyJ')) role = JSON.parse(Buffer.from(k.split('.')[1] ?? '', 'base64url').toString()).role;
  if (!k.startsWith('sb_publishable_') && role !== 'anon') {
    throw new Error('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not a publishable key. Never use a secret or service_role key here.');
  }
  return { url: u, key: k };
}

export function buildIndex(api: Api): string {
  const page = readFileSync(join(WEBSITE, 'src/index.html'), 'utf8');
  const texts = JSON.parse(readFileSync(join(WEBSITE, 'src/translations.json'), 'utf8'));
  const js = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');
  return page.replace('/*T*/', () => js(texts)).replace('/*API*/null', () => js(api));
}
