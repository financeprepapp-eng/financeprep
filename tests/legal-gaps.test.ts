/// <reference types="node" />
// Checks for the legal gaps closed on 2026-12-28: AI reports, the "real interviews" claim,
// the "not advice" notice and the license list.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { lockedPackages } from '../scripts/build-licenses';
import { LICENSE_ASSETS, LICENSE_PACKAGES, LICENSE_TEXTS } from '../src/content/licenses';
import { DICTIONARIES } from '../src/i18n/ui';
import { answerNumber, reportKey } from '../src/lib/aiReportKeys';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('report AI answers', () => {
  it('counts only the interviewer’s answers, like the server', () => {
    const chat = [{ role: 'assistant' }, { role: 'user' }, { role: 'assistant' }, { role: 'user' }, { role: 'assistant' }] as const;
    assert.equal(answerNumber(chat, 0), 0);
    assert.equal(answerNumber(chat, 2), 1);
    assert.equal(answerNumber(chat, 4), 2);
  });
  it('keeps answers and the feedback of a session apart', () => {
    assert.notEqual(reportKey({ sessionId: 's', answer: 0 }), reportKey({ sessionId: 's', answer: null }));
    assert.notEqual(reportKey({ sessionId: 's', answer: 1 }), reportKey({ sessionId: 't', answer: 1 }));
  });
  it('both interview screens offer the flag on answers and on the feedback', () => {
    for (const screen of ['src/app/interview/[path].tsx', 'src/app/interview/v2/[track].tsx']) {
      const code = read(screen);
      assert.equal(code.match(/<ReportFlag /g)?.length, 2, screen);
      assert.equal(code.match(/\{reports\.sheet\}/g)?.length, 2, screen);
    }
  });
  it('the form says what is stored, in every language', () => {
    for (const [locale, d] of Object.entries(DICTIONARIES)) assert.ok(d['aiReport.privacy'].length > 40, locale);
  });
});

describe('claims', () => {
  it('no language says the questions come from real interviews', () => {
    const claim = /real interview|echte[nr]? interview|entrevistas? real|preguntas reales|perguntas reais|entretiens? réel|vrai(e|es)? (entretien|question)|colloqui reali|vero colloquio|domande reali|реальн|настоящ|真实/i;
    for (const [locale, d] of Object.entries(DICTIONARIES)) {
      for (const key of ['interview.subtitle', 'onb.goal.interviewSub', 'onb.plan.recruiterSub'] as const) {
        assert.ok(!claim.test(d[key]), `${locale} ${key}: ${d[key]}`);
      }
    }
  });
  it('every language has the "not advice" notice, and Profile shows it', () => {
    for (const [locale, d] of Object.entries(DICTIONARIES)) assert.ok(d['legal.notAdvice'].length > 20, locale);
    assert.match(read('src/app/(tabs)/profile.tsx'), /legal\.notAdvice/);
  });
});

describe('license list', () => {
  // Version bumps alone do not fail this (so dependency updates stay green); the list is
  // rebuilt with "npm run build:licenses" before a release.
  it('lists every package the app depends on directly', () => {
    const direct = Object.keys(JSON.parse(read('package.json')).dependencies);
    const listed = new Set(LICENSE_PACKAGES.map((p) => p.name));
    assert.deepEqual(direct.filter((name) => !listed.has(name)), []);
  });
  it('knows every license id in package-lock.json (run "npm run build:licenses" if not)', () => {
    const known = new Set(LICENSE_PACKAGES.map((p) => p.license));
    assert.deepEqual([...new Set(lockedPackages().map((p) => p.license))].filter((l) => !known.has(l)), []);
  });
  it('has the text of nearly every license in use, and of the font', () => {
    const without = LICENSE_PACKAGES.filter((p) => !LICENSE_TEXTS[p.license]);
    assert.ok(without.length <= 3, without.map((p) => p.name).join(', '));
    for (const a of LICENSE_ASSETS) assert.ok(LICENSE_TEXTS[a.license], a.name);
    assert.match(LICENSE_TEXTS['OFL-1.1'], /SIL OPEN FONT LICENSE/i);
  });
  it('Profile links to the list on every platform', () => {
    assert.match(read('src/app/(tabs)/profile.tsx'), /\/licenses/);
    assert.match(read('src/components/NativeSettings.ios.tsx'), /\/licenses/);
  });
});
