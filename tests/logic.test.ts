/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getLesson, isUnlocked, nextLesson, pathProgress, sectionsFor } from '../src/content';
import { daysBetween } from '../src/lib/date';
import { isNumberCorrect, parseNumber } from '../src/lib/grading';
import { mergeProgress, nextStreak, visibleStreak, xpFor, type LocalProgress } from '../src/store/logic';

describe('dates', () => {
  it('counts days across month ends', () => {
    assert.equal(daysBetween('2026-11-30', '2026-12-01'), 1);
    assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
    assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  });
});

describe('streaks', () => {
  const empty = { current: 0, longest: 0, lastDay: null };
  it('starts at 1', () => assert.deepEqual(nextStreak(empty, '2026-11-28'), { current: 1, longest: 1, lastDay: '2026-11-28' }));
  it('does not double count the same day', () => {
    const s = nextStreak(empty, '2026-11-28');
    assert.equal(nextStreak(s, '2026-11-28'), s);
  });
  it('grows on consecutive days', () => {
    const s = nextStreak({ current: 4, longest: 4, lastDay: '2026-11-27' }, '2026-11-28');
    assert.deepEqual(s, { current: 5, longest: 5, lastDay: '2026-11-28' });
  });
  it('resets after a missed day but keeps the longest', () => {
    const s = nextStreak({ current: 4, longest: 9, lastDay: '2026-11-25' }, '2026-11-28');
    assert.deepEqual(s, { current: 1, longest: 9, lastDay: '2026-11-28' });
  });
  it('shows 0 when broken', () => {
    assert.equal(visibleStreak({ current: 3, longest: 3, lastDay: '2026-11-27' }, '2026-11-28'), 3);
    assert.equal(visibleStreak({ current: 3, longest: 3, lastDay: '2026-11-26' }, '2026-11-28'), 0);
  });
});

describe('xp', () => {
  it('gives 10 to 15 for a first run and half for replays', () => {
    assert.equal(xpFor(0, false), 10);
    assert.equal(xpFor(1, false), 15);
    assert.equal(xpFor(1, true), 8);
  });
});

describe('number grading', () => {
  it('parses common formats', () => {
    assert.equal(parseNumber('1,100'), 1100);
    assert.equal(parseNumber(' $1 100 '), 1100);
    assert.equal(parseNumber('12.5%'), 12.5);
    assert.equal(parseNumber('-0.5'), -0.5);
    assert.equal(parseNumber('.07'), 0.07);
    assert.equal(parseNumber('abc'), null);
    assert.equal(parseNumber(''), null);
  });

  it('parses comma decimals for languages that use them', () => {
    assert.equal(parseNumber('1,5', true), 1.5);
    assert.equal(parseNumber('12,68 %', true), 12.68);
    assert.equal(parseNumber('1.100', true), 1100);
    assert.equal(parseNumber('1.100,5', true), 1100.5);
    assert.equal(parseNumber('1,100.5', true), 1100.5);
    assert.equal(parseNumber('1.5', true), 1.5);
    assert.equal(parseNumber('1 210', true), 1210);
    assert.equal(parseNumber("1'210", true), 1210);
    assert.equal(parseNumber('1,5'), 15);
  });
  it('respects tolerance', () => {
    assert.equal(isNumberCorrect({ answer: 0.1667, tolerance: 0.005 }, 0.167), true);
    assert.equal(isNumberCorrect({ answer: 0.1667, tolerance: 0.005 }, 0.2), false);
    assert.equal(isNumberCorrect({ answer: 0.1 }, 0.1), true);
  });
});

describe('path unlocking', () => {
  const doneSet = (ids: string[]) => (id: string) => ids.includes(id);

  it('starts with the first foundations lesson', () => {
    assert.equal(nextLesson('ib', doneSet([])), 'f1-l1');
  });

  it('locks the path core until foundations are done', () => {
    const { trunk } = sectionsFor('ib');
    const core = trunk[1];
    assert.equal(isUnlocked(core, 'ib1-l1', doneSet(['f1-l1'])), false);
    const foundations = trunk[0].units.flatMap((u) => u.lessons.map((l) => l.id));
    assert.equal(isUnlocked(core, 'ib1-l1', doneSet(foundations)), true);
    assert.equal(isUnlocked(core, 'ib1-l2', doneSet(foundations)), false);
  });

  it('opens both quant branches after the core', () => {
    const { trunk, branches } = sectionsFor('quant');
    assert.deepEqual(branches.map((b) => b.key), ['quant-trader', 'quant-researcher']);
    const trunkIds = trunk.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.id)));
    for (const b of branches) {
      const first = b.units[0].lessons[0].id;
      assert.equal(isUnlocked(b, first, doneSet(trunkIds.slice(0, -1))), false);
      assert.equal(isUnlocked(b, first, doneSet(trunkIds)), true);
    }
  });

  it('counts progress over the whole path', () => {
    const p = pathProgress('pe', doneSet(['f1-l1']));
    assert.equal(p.done, 1);
    assert.ok(p.total >= 18);
  });

  it('finds lessons by id', () => {
    assert.equal(getLesson('q1-l1')?.unit.id, 'q1');
    assert.equal(getLesson('nope'), undefined);
  });
});

describe('sync merge', () => {
  const local: LocalProgress = {
    paths: ['ib'],
    activePath: 'ib',
    onboarded: true,
    completed: { a: { score: 0.5, xp: 12, completedAt: 't1' } },
    xp: 12,
    streak: { current: 2, longest: 2, lastDay: '2026-11-27' },
  };

  it('keeps the best score and adds remote lessons', () => {
    const m = mergeProgress(local, {
      completed: { a: { score: 1, xp: 10, completedAt: 't0' }, b: { score: 1, xp: 15, completedAt: 't2' } },
      xp: 40,
    });
    assert.deepEqual(m.completed.a, { score: 1, xp: 12, completedAt: 't1' });
    assert.ok(m.completed.b);
    assert.equal(m.xp, 40);
  });

  it('takes the newer streak', () => {
    const m = mergeProgress(local, { streak: { current: 5, longest: 7, lastDay: '2026-11-28' } });
    assert.deepEqual(m.streak, { current: 5, longest: 7, lastDay: '2026-11-28' });
    const n = mergeProgress(local, { streak: { current: 9, longest: 9, lastDay: '2026-11-01' } });
    assert.deepEqual(n.streak, { current: 2, longest: 9, lastDay: '2026-11-27' });
  });

  it('restores paths on a fresh device', () => {
    const fresh: LocalProgress = { ...local, paths: [], activePath: null, onboarded: false };
    const m = mergeProgress(fresh, { paths: ['quant'] });
    assert.deepEqual(m.paths, ['quant']);
    assert.equal(m.activePath, 'quant');
    assert.equal(m.onboarded, true);
  });
});
