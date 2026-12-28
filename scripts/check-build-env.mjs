import { readFileSync } from 'node:fs';

// Runs on EAS before every build (npm hook "eas-build-pre-install"). Without these values the
// app crashes at launch (src/lib/supabase.ts), so stop here instead of shipping a broken build.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** Old-style Supabase keys are JWTs that carry their role. */
function jwtRole(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role;
  } catch {
    return undefined;
  }
}

const problems = [];
if (!url.startsWith('https://')) problems.push('EXPO_PUBLIC_SUPABASE_URL is missing or not https. Set it with "eas env:set", see docs/TestFlight.md.');
if (!key) problems.push('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Set it with "eas env:set", see docs/TestFlight.md.');
if (key.startsWith('sb_secret_') || jwtRole(key) === 'service_role') {
  problems.push('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY holds a secret key. Use the publishable key and rotate the secret one.');
}

// Store builds must not show unfinished legal texts. TestFlight and development builds may.
if (process.env.EAS_BUILD_PROFILE === 'production') {
  const legal = readFileSync(new URL('../src/config/legal.ts', import.meta.url), 'utf8');
  const open = [...legal.matchAll(/^\s*(\w+): '\[PLACEHOLDER/gm)].map((m) => m[1]);
  if (open.length) problems.push(`src/config/legal.ts still has placeholders: ${open.join(', ')}.`);
  if (/LEGAL_DRAFT = true/.test(legal)) problems.push('LEGAL_DRAFT in src/config/legal.ts is still true. Set it to false after the legal review.');
}

// A store build without a working store key locks the lessons and sells nothing. Only `production`
// builds go to the stores; test builds may run without RevenueCat.
if (process.env.EAS_BUILD_PROFILE === 'production') {
  const [name, prefix] = process.env.EAS_BUILD_PLATFORM === 'android' ? ['EXPO_PUBLIC_REVENUECAT_ANDROID_KEY', 'goog_'] : ['EXPO_PUBLIC_REVENUECAT_IOS_KEY', 'appl_'];
  if (!(process.env[name] ?? '').startsWith(prefix)) problems.push(`${name} is missing or not a "${prefix}..." key. Nobody could buy the sprint. See docs/Payments.md.`);
  if (process.env.EXPO_PUBLIC_TEST_BUILD === '1') problems.push('EXPO_PUBLIC_TEST_BUILD=1 must not be set for a production build.');
}
for (const name of ['EXPO_PUBLIC_REVENUECAT_IOS_KEY', 'EXPO_PUBLIC_REVENUECAT_ANDROID_KEY']) {
  if ((process.env[name] ?? '').startsWith('sk_')) problems.push(`${name} holds a secret key. Use the public SDK key and revoke the secret one.`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('Build environment OK.');
