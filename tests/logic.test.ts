/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { finishesUnit, firstLesson, getLesson, isUnlocked, nextLesson, pathProgress, sectionsFor } from '../src/content';
import { daysBetween } from '../src/lib/date';
import { isNumberCorrect, isTypedCorrect, parseNumber } from '../src/lib/grading';
import {
  applyFreezes,
  dailyGoalXp,
  flameTier,
  lessonXpAfter,
  MAX_LESSON_XP,
  mergeProgress,
  nextStreak,
  ownedByOther,
  placementSkips,
  progressRows,
  streakAtRisk,
  streakWeek,
  visibleStreak,
  xpFor,
  type LocalProgress,
} from '../src/store/logic';

describe('dates', () => {
  it('counts days across month ends', () => {
    assert.equal(daysBetween('2026-11-30', '2026-12-01'), 1);
    assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1);
    assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  });
});

describe('streaks', () => {
  const empty = { current: 0, longest: 0, lastDay: null };
  it('starts at 1', () => assert.deepEqual(nextStreak(empty, '2026-11-28'), { current: 1, longest: 1, lastDay: '2026-11-28', freezes: 1 }));
  it('does not double count the same day', () => {
    const s = nextStreak(empty, '2026-11-28');
    assert.equal(nextStreak(s, '2026-11-28'), s);
  });
  it('grows on consecutive days', () => {
    const s = nextStreak({ current: 4, longest: 4, lastDay: '2026-11-27' }, '2026-11-28');
    assert.deepEqual(s, { current: 5, longest: 5, lastDay: '2026-11-28', freezes: 1 });
  });
  it('resets after a missed day but keeps the longest', () => {
    const s = nextStreak({ current: 4, longest: 9, lastDay: '2026-11-25' }, '2026-11-28');
    assert.deepEqual(s, { current: 1, longest: 9, lastDay: '2026-11-28', freezes: 1 });
  });
  it('shows 0 when broken', () => {
    assert.equal(visibleStreak({ current: 3, longest: 3, lastDay: '2026-11-27' }, '2026-11-28'), 3);
    assert.equal(visibleStreak({ current: 3, longest: 3, lastDay: '2026-11-26', freezes: 0 }, '2026-11-28'), 0);
    assert.equal(visibleStreak({ current: 3, longest: 3, lastDay: '2026-11-25', freezes: 1 }, '2026-11-28'), 0);
  });
  it('a freeze covers a missed day without counting it', () => {
    const s = { current: 4, longest: 4, lastDay: '2026-11-26', freezes: 1 };
    assert.equal(visibleStreak(s, '2026-11-28'), 4);
    const saved = applyFreezes(s, '2026-11-28');
    assert.deepEqual(saved, { current: 4, longest: 4, lastDay: '2026-11-27', freezes: 0, frozenDays: ['2026-11-27'] });
    assert.equal(applyFreezes(saved, '2026-11-28'), saved);
    assert.equal(nextStreak(saved, '2026-11-28').current, 5);
    assert.deepEqual(nextStreak(s, '2026-11-28'), nextStreak(saved, '2026-11-28'));
  });
  it('keeps freezes when they cannot save the streak', () => {
    const s = { current: 4, longest: 4, lastDay: '2026-11-20', freezes: 2 };
    assert.equal(applyFreezes(s, '2026-11-28'), s);
    assert.deepEqual(nextStreak(s, '2026-11-28'), { current: 1, longest: 4, lastDay: '2026-11-28', freezes: 2 });
  });
  it('earns a freeze every 7 days, up to 2', () => {
    assert.equal(nextStreak({ current: 6, longest: 6, lastDay: '2026-11-27', freezes: 0 }, '2026-11-28').freezes, 1);
    assert.equal(nextStreak({ current: 13, longest: 13, lastDay: '2026-11-27', freezes: 2 }, '2026-11-28').freezes, 2);
  });
  it('is at risk only in the evening of an unfinished day', () => {
    const s = { current: 3, longest: 3, lastDay: '2026-11-27' };
    assert.equal(streakAtRisk(s, '2026-11-28', 18), false);
    assert.equal(streakAtRisk(s, '2026-11-28', 19), true);
    assert.equal(streakAtRisk({ ...s, lastDay: '2026-11-28' }, '2026-11-28', 21), false);
    assert.equal(streakAtRisk(empty, '2026-11-28', 21), false);
  });
  it('changes the flame at 30 and 100 days', () => {
    assert.deepEqual([1, 29, 30, 99, 100].map(flameTier), ['fire', 'fire', 'blue', 'blue', 'violet']);
  });
  it('lists the week from Monday with done and frozen days', () => {
    // 2026-11-28 is a Saturday.
    const w = streakWeek({ ...empty, frozenDays: ['2026-11-27'] }, { '2026-11-26': 1, '2026-11-28': 2 }, '2026-11-28');
    assert.equal(w[0].day, '2026-11-23');
    assert.deepEqual(w.map((d) => d.state), ['open', 'open', 'open', 'done', 'frozen', 'done', 'open']);
    assert.equal(streakWeek(empty, {}, '2026-11-29')[0].day, '2026-11-23');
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
    assert.equal(parseNumber('1,5'), 1.5);
    assert.equal(parseNumber('0.167', true), 0.167);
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

  it('opens the path core right away when placement skips foundations', () => {
    const { trunk } = sectionsFor('ib', 'en', { skipFoundations: true });
    assert.equal(isUnlocked(trunk[1], 'ib1-l1', doneSet([])), true);
    assert.equal(isUnlocked(trunk[0], 'f1-l1', doneSet([])), true);
    assert.equal(nextLesson('ib', doneSet([]), { skipFoundations: true }), 'ib1-l1');
    assert.equal(firstLesson('quant', { skipFoundations: true }), 'q1-l1');
    assert.equal(firstLesson('pe'), 'f1-l1');
  });

  it('finds lessons by id', () => {
    assert.equal(getLesson('q1-l1')?.unit.id, 'q1');
    assert.equal(getLesson('nope'), undefined);
  });
});

describe('onboarding plan', () => {
  it('skips foundations only above beginner with 2 of 3 right', () => {
    assert.equal(placementSkips('beginner', 3), false);
    assert.equal(placementSkips('basics', 1), false);
    assert.equal(placementSkips('basics', 2), true);
    assert.equal(placementSkips('advanced', 3), true);
    assert.equal(placementSkips(null, 3), false);
  });

  it('derives the daily XP goal from lessons per day', () => {
    assert.equal(dailyGoalXp(1), 15);
    assert.equal(dailyGoalXp(3), 45);
    assert.equal(dailyGoalXp(null), 30);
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

it('finishesUnit is true only for the last open lesson of a unit, once', () => {
  const ids = getLesson('f1-l1')!.unit.lessons.map((l) => l.id);
  const last = ids[ids.length - 1];
  const done = new Set(ids.slice(0, -1));
  assert.equal(finishesUnit(last, (id) => done.has(id)), true);
  assert.equal(finishesUnit(ids[0], () => false), false);
  assert.equal(finishesUnit(last, () => true), false); // a replay
  assert.equal(finishesUnit('nope', () => true), false);
});

// Security test 2026-12-26 (H3): a replayed lesson pushed its XP over what the server accepts,
// and the server then rejected the whole batch.
describe('lesson XP the server accepts', () => {
  it('caps the XP stored on a lesson, however often it is replayed', () => {
    let xp = lessonXpAfter(undefined, xpFor(1, false));
    assert.equal(xp, 15);
    for (let i = 0; i < 5; i++) xp = lessonXpAfter(xp, xpFor(1, true));
    assert.equal(xp, MAX_LESSON_XP);
    assert.equal(lessonXpAfter(10, xpFor(0.4, true)), 15);
    assert.equal(lessonXpAfter(undefined, 12), 12);
  });

  it('turns stored results into rows inside the server limits', () => {
    const now = new Date('2026-12-26T12:00:00Z');
    const rows = progressRows(
      {
        'f1-l1': { score: 1, xp: 23, completedAt: '2026-12-20T10:00:00.000Z' },
        'f1-l2': { score: 1.4, xp: -3, completedAt: '2031-01-01T00:00:00.000Z' },
        'f1-l3': { score: Number.NaN, xp: 7.6, completedAt: 'yesterday' },
        'Bad Id!': { score: 1, xp: 10, completedAt: '2026-12-20T10:00:00.000Z' },
      },
      'user-1',
      now
    );
    assert.deepEqual(rows, [
      { user_id: 'user-1', lesson_id: 'f1-l1', score: 1, xp: 15, completed_at: '2026-12-20T10:00:00.000Z' },
      { user_id: 'user-1', lesson_id: 'f1-l2', score: 1, xp: 0, completed_at: now.toISOString() },
      { user_id: 'user-1', lesson_id: 'f1-l3', score: 0, xp: 8, completed_at: now.toISOString() },
    ]);
    for (const r of rows) assert.ok(r.xp >= 0 && r.xp <= 15 && r.score >= 0 && r.score <= 1 && /^[a-z0-9-]{1,40}$/.test(r.lesson_id));
  });

  it('does not bring an oversized value back when merging with the server', () => {
    const local: LocalProgress = {
      paths: ['ib'],
      activePath: 'ib',
      onboarded: true,
      completed: { 'f1-l1': { score: 1, xp: 23, completedAt: '2026-12-20T10:00:00.000Z' } },
      xp: 23,
      streak: { current: 1, longest: 1, lastDay: '2026-12-20' },
    };
    const merged = mergeProgress(local, { completed: { 'f1-l1': { score: 0.8, xp: 15, completedAt: '2026-12-19T10:00:00.000Z' } }, xp: 15 });
    assert.equal(merged.completed['f1-l1'].xp, 15);
    assert.equal(merged.xp, 23, 'total XP keeps the replay XP');
  });
});

// Security test 2026-12-26 (M5): progress left on a device must not end up in another account.
describe('whose progress is on the device', () => {
  it('guest progress is adopted, the same account continues, another account starts clean', () => {
    assert.equal(ownedByOther(null, 'user-a'), false);
    assert.equal(ownedByOther(undefined, 'user-a'), false);
    assert.equal(ownedByOther('user-a', 'user-a'), false);
    assert.equal(ownedByOther('user-a', 'user-b'), true);
  });
});

describe('bug fixes 2026-12-29', () => {
  it('accepts a decimal typed in either style', () => {
    const sixth = { answer: 0.1667, tolerance: 0.005 };
    assert.equal(isTypedCorrect(sixth, '0.167', true), true);
    assert.equal(isTypedCorrect(sixth, '0,167', true), true);
    assert.equal(isTypedCorrect(sixth, '0,167', false), true);
    assert.equal(isTypedCorrect({ answer: 1.9167, tolerance: 0.005 }, '1.917', true), true);
    assert.equal(isTypedCorrect({ answer: 1100 }, '1.100', true), true);
    assert.equal(isTypedCorrect({ answer: 1100 }, '1,100', false), true);
    assert.equal(isTypedCorrect({ answer: 1.5 }, '1,5', false), true);
    assert.equal(isTypedCorrect({ answer: 1100 }, '1.2', true), false);
    assert.equal(isTypedCorrect({ answer: 5 }, 'abc', true), false);
  });

  it('keeps the streak when the local date goes back', () => {
    const s = { current: 50, longest: 50, lastDay: '2026-12-29', freezes: 1 };
    assert.equal(nextStreak(s, '2026-12-28'), s);
  });

  it('follows the chosen quant role after the core', () => {
    const all = new Set<string>();
    let id: string | null;
    // Finish everything the default order offers before the first branch lesson.
    while ((id = nextLesson('quant', (x) => all.has(x), { branch: 'quant-researcher' })) && /^(f|q)\d/.test(id)) all.add(id);
    const trader = nextLesson('quant', (x) => all.has(x));
    assert.ok(id && trader && id !== trader, `${id} vs ${trader}`);
  });

  it('joins guest progress to an existing account without losing its streak, paths or XP', () => {
    const local = {
      paths: ['pe' as const],
      activePath: 'pe' as const,
      onboarded: true,
      completed: { 'f1-l1': { score: 1, xp: 15, completedAt: '2026-12-29T10:00:00Z' } },
      xp: 15,
      streak: { current: 1, longest: 1, lastDay: '2026-12-29', freezes: 1 },
    };
    const remote = { paths: ['ib' as const, 'quant' as const], xp: 300, streak: { current: 9, longest: 9, lastDay: '2026-12-28' }, completed: {} };
    const m = mergeProgress(local, remote, true);
    assert.equal(m.streak.current, 10);
    assert.equal(m.streak.longest, 10);
    assert.deepEqual(m.paths, ['ib', 'quant', 'pe']);
    assert.equal(m.xp, 315);
    // Without adoption (normal sync) the local side still wins, as before.
    assert.deepEqual(mergeProgress(local, remote).paths, ['pe']);
    // A broken streak is not glued together.
    const old = { ...remote, streak: { current: 9, longest: 9, lastDay: '2026-12-20' } };
    assert.equal(mergeProgress(local, old, true).streak.current, 1);
  });
});
