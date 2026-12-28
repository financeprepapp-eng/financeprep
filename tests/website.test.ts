/// <reference types="node" />
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import { buildIndex, waitlistApi, WEBSITE } from '../scripts/lib/website';

const page = readFileSync(join(WEBSITE, 'src/index.html'), 'utf8');
const texts: Record<string, Record<string, string>> = JSON.parse(readFileSync(join(WEBSITE, 'src/translations.json'), 'utf8'));

describe('website', () => {
  it('has every text in every language', () => {
    const keys = [...new Set([...page.matchAll(/data-i="([^"]+)"/g)].map((m) => m[1])), ...Object.keys(texts.en_extra)];
    const options = [...page.matchAll(/<option value="(\w+)"/g)].map((m) => m[1]).sort();
    assert.deepEqual(['en', ...Object.keys(texts).filter((l) => l !== 'en_extra')].sort(), options);
    for (const [lang, t] of Object.entries(texts)) {
      if (lang === 'en_extra') continue;
      assert.deepEqual(keys.filter((k) => !t[k]), [], lang);
      assert.match(t['wl.consent'], /16.*href="privacy\.html"/, lang);
    }
  });

  it('offers only languages the database accepts', () => {
    const sql = readFileSync(join(WEBSITE, '../supabase/migrations/20261227000000_waitlist.sql'), 'utf8');
    for (const [, l] of page.matchAll(/<option value="(\w+)"/g)) assert.ok(sql.includes(`'${l}'`), l);
  });

  it('asks for consent with an empty checkbox', () => {
    const box = page.match(/<input id="ok"[^>]*>/)?.[0] ?? '';
    assert.match(box, /type="checkbox"/);
    assert.doesNotMatch(box, /checked/);
  });

  it('stays a preview without a key and refuses secret keys', () => {
    assert.equal(waitlistApi('https://x.supabase.co', ''), null);
    assert.match(buildIndex(null), /const API=null/);
    const jwt = (role: string) => `eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.x`;
    assert.throws(() => waitlistApi('https://x.supabase.co', 'sb_' + 'secret_abc'));
    assert.throws(() => waitlistApi('https://x.supabase.co', jwt('service_role')));
    assert.ok(waitlistApi('https://x.supabase.co', jwt('anon')));
    assert.match(buildIndex(waitlistApi('https://x.supabase.co/', 'sb_publishable_abc')), /const API=\{"url":"https:\/\/x\.supabase\.co","key":"sb_publishable_abc"\}/);
  });
});
