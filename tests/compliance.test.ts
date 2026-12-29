/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LEGAL_DOCS, LEGAL_LANGS, LEGAL_WEB_ORDER, legalLang } from '../src/content/legal';
import { ageFromYear, rangeBelow } from '../src/lib/age';
import { contrast, ink } from '../src/theme/contrast';

describe('age check', () => {
  const now = new Date('2026-12-05');
  it('computes the age reached this year', () => {
    assert.equal(ageFromYear('2010', now), 16);
    assert.equal(ageFromYear('2011', now), 15);
  });
  it('ignores incomplete or implausible years', () => {
    assert.equal(ageFromYear('201', now), null);
    assert.equal(ageFromYear('2030', now), null);
    assert.equal(ageFromYear('1800', now), null);
  });
});

describe('store age range', () => {
  const below = (lowerBound: number | null, upperBound: number | null) => rangeBelow({ lowerBound, upperBound }, 16);
  it('blocks ranges below the minimum age', () => {
    for (const [lo, up] of [[0, 12], [null, 12], [13, 15], [13, 16]] as const) assert.equal(below(lo, up), true, `${lo}-${up}`);
  });
  it('lets everyone else through, also when nothing is shared', () => {
    for (const [lo, up] of [[16, 17], [16, 16], [18, null], [null, null], [13, 17]] as const) assert.equal(below(lo, up), false, `${lo}-${up}`);
  });
});

describe('contrast', () => {
  it('matches known WCAG ratios', () => {
    assert.equal(contrast('#000000', '#FFFFFF').toFixed(0), '21');
    assert.equal(contrast('#FFFFFF', '#FFFFFF'), 1);
  });
  it('ink() reaches AA on its background', () => {
    for (const c of ['#FF7A1A', '#F2B705', '#16A34A', '#0EA5A4', '#E8590C']) {
      assert.ok(contrast(ink(c), '#FFFFFF') >= 4.5, c);
    }
  });
});

describe('legal texts', () => {
  it('every doc is listed and has content in every language', () => {
    assert.deepEqual([...LEGAL_WEB_ORDER].sort(), Object.keys(LEGAL_DOCS).sort());
    for (const id of LEGAL_WEB_ORDER) for (const l of LEGAL_LANGS) assert.ok(LEGAL_DOCS[id][l].sections.length > 0 && LEGAL_DOCS[id][l].title, `${id} ${l}`);
  });
  it('German and English have the same sections, paragraphs and bullets', () => {
    const shape = (l: 'en' | 'de', id: (typeof LEGAL_WEB_ORDER)[number]) => LEGAL_DOCS[id][l].sections.map((s) => s.body.map((p) => (p.startsWith('- ') ? '-' : 'p')).join(''));
    for (const id of LEGAL_WEB_ORDER) assert.deepEqual(shape('de', id), shape('en', id), id);
  });
  it('German uses Swiss spelling', () => {
    for (const id of LEGAL_WEB_ORDER) assert.doesNotMatch(JSON.stringify(LEGAL_DOCS[id].de), /ß/, id);
  });
  it('shows German to German users and English to everyone else', () => {
    assert.deepEqual(['de', 'en', 'fr', 'zh'].map(legalLang), ['de', 'en', 'en', 'en']);
  });
});
