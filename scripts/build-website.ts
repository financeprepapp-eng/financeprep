// Builds the website into website/dist: landing page, legal pages, images and fonts.
// Usage: npm run build:website (reads EXPO_PUBLIC_SUPABASE_* from .env). Publishes nothing.
import { execFileSync } from 'node:child_process';
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildIndex, waitlistApi, WEBSITE } from './lib/website';

const out = join(WEBSITE, 'dist');
const api = waitlistApi(process.env.EXPO_PUBLIC_SUPABASE_URL, process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
rmSync(out, { recursive: true, force: true });
cpSync(join(WEBSITE, 'static'), out, { recursive: true });
writeFileSync(join(out, 'index.html'), buildIndex(api));
execFileSync(process.execPath, ['--import', 'tsx', join(__dirname, 'build-legal-html.ts'), out], { stdio: 'inherit' });
console.log(api ? `Waitlist connected to ${api.url}` : 'Waitlist is a PREVIEW: EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set');
