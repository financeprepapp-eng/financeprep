/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { LEGAL_DOCS, LEGAL_ORDER } from '../src/content/legal';
import { ageFromYear } from '../src/lib/age';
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
  it('every doc is listed and has content', () => {
    assert.deepEqual([...LEGAL_ORDER].sort(), Object.keys(LEGAL_DOCS).sort());
    for (const d of Object.values(LEGAL_DOCS)) assert.ok(d.sections.length > 0 && d.title, d.id);
  });
});
