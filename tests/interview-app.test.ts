// App side of the AI recruiter v2: it must stay switched off, and every error code the server
// can send has a translated message.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FLAGS } from '../src/config/flags';
import { DICTIONARIES } from '../src/i18n/ui';
import { errorKey, MAX_ANSWER_CHARS } from '../src/lib/interviewUi';
import { sanitizeCandidateMessage } from '../supabase/functions/_shared/interview/guard';

describe('interview v2 app side', () => {
  it('ships switched off', () => {
    assert.equal(FLAGS.interviewV2, false);
    assert.equal(FLAGS.interviewVoice, false);
  });

  it('translates the error codes a user can run into', () => {
    for (const code of ['limit', 'network', 'rate_minute', 'rate_day', 'cost_day', 'ai_busy', 'ai_error', 'age', 'coming_soon', 'disabled']) {
      const key = errorKey({ code, text: 'server text' });
      assert.ok(key, code);
      for (const [lang, dict] of Object.entries(DICTIONARIES)) assert.ok(dict[key!]?.trim(), `${lang} ${key}`);
    }
    assert.equal(errorKey({ code: 'something_new', text: 'x' }), undefined);
    assert.equal(errorKey({ text: 'x' }), undefined);
  });

  it('has a label for every band the server can return', () => {
    for (const band of ['strong_hire', 'likely_pass', 'borderline', 'not_ready'] as const)
      for (const [lang, dict] of Object.entries(DICTIONARIES)) assert.ok(dict[`band.${band}`]?.trim(), `${lang} ${band}`);
  });

  it('keeps placeholders in the translated stage line', () => {
    for (const [lang, dict] of Object.entries(DICTIONARIES))
      for (const p of ['{i}', '{n}', '{title}']) assert.ok(dict['chat.stage'].includes(p), `${lang} ${p}`);
  });

  it('uses the same answer length limit as the server', () => {
    assert.equal(sanitizeCandidateMessage('x'.repeat(MAX_ANSWER_CHARS + 50)).length, MAX_ANSWER_CHARS);
  });

  it('keeps the v2 screen behind the flag', () => {
    const screen = readFileSync(new URL('../src/app/interview/v2/[track].tsx', import.meta.url), 'utf8');
    assert.match(screen, /if \(!FLAGS\.interviewV2 \|\| !track\) return <Redirect/);
  });
});
