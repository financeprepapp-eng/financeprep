import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { contrast, onColor } from '../src/theme/contrast';
import { AREAS, PALETTE_IDS, PALETTES } from '../src/theme/palettes';
import { DISPLAY_BG, DISPLAY_INK, LAMP, LAMP_INK, LAMP_ROOM, SKY, WALLS, crewFor, skyPhase, toyFor } from '../src/theme/tower';

// Body text colors of the base light/dark palettes (src/theme/index.ts).
const TEXT = { light: '#0E1726', dark: '#E6EAF0' } as const;

describe('color themes (WCAG AA)', () => {
  for (const id of PALETTE_IDS) {
    const p = PALETTES[id];
    for (const s of ['light', 'dark'] as const) {
      const b = p[s];
      it(`${id} ${s}: button labels on primary`, () => {
        assert.ok(contrast(onColor(b.primary), b.primary) >= 4.5);
        if (s === 'light') assert.equal(onColor(b.primary), '#FFFFFF');
      });
      it(`${id} ${s}: primary as text on surfaces`, () => {
        assert.ok(contrast(b.primary, b.surface) >= 4.5);
        if (s === 'dark') assert.ok(contrast(b.primary, b.bg) >= 4.5);
      });
      it(`${id} ${s}: muted text on bg and surfaces`, () => {
        for (const bg of [b.bg, b.surface, b.surfaceAlt]) {
          assert.ok(contrast(b.textMuted, bg) >= 4.5, `${b.textMuted} on ${bg}`);
          assert.ok(contrast(b.textSubtle, bg) >= 4.5, `${b.textSubtle} on ${bg}`);
        }
      });
      it(`${id} ${s}: accent text on soft fill`, () => {
        assert.ok(contrast(b.primaryDark, b.primarySoft) >= 4.5);
      });
      it(`${id} ${s}: text on every area background`, () => {
        for (const a of AREAS) {
          for (const stop of p.areas[a][s]) {
            assert.ok(contrast(TEXT[s], stop) >= 7, `${a} ${stop}`);
            assert.ok(contrast(b.textMuted, stop) >= 4.5, `${a} muted on ${stop}`);
          }
        }
      });
    }
    it(`${id}: white text on the main button and on metal`, () => {
      for (const c of [p.light.cta, p.dark.cta, p.skin.steel, p.skin.steelSoft]) assert.ok(contrast('#FFFFFF', c) >= 4.5, c);
    });
    it(`${id}: white text on path colors`, () => {
      for (const [k, c] of Object.entries(p.paths)) assert.ok(contrast('#FFFFFF', c) >= 4.5, `${k} ${c}`);
    });
  }
});

describe('tower look', () => {
  it('dark ink on every room wall and on lamp light', () => {
    for (const c of [...WALLS, LAMP, LAMP_ROOM]) assert.ok(contrast(LAMP_INK, c) >= 7, c);
  });
  it('elevator display', () => assert.ok(contrast(DISPLAY_INK, DISPLAY_BG) >= 7));
  it('sky ink on the top of every sky', () => {
    for (const s of Object.values(SKY)) assert.ok(contrast(s.ink, s.stops[0]) >= 4.5, s.stops[0]);
  });
  it('sky follows the clock, dark mode is night', () => {
    assert.deepEqual([3, 6, 12, 17, 20, 21].map((h) => skyPhase(h)), ['night', 'day', 'day', 'evening', 'evening', 'night']);
    assert.equal(skyPhase(12, true), 'night');
  });
  it('the same unit always gets the same toy and floors get a crew member', () => {
    assert.deepEqual(toyFor('ib-u1'), toyFor('ib-u1'));
    assert.equal(crewFor(0), 'bix');
    assert.equal(crewFor(6), 'bix');
  });
});
