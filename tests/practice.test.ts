/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getLesson } from '../src/content';
import { DIAGNOSTIC_LESSONS, diagnosticFor, foundationLessonIds } from '../src/content/diagnostic';
import { addDays } from '../src/lib/date';
import { entitlementActive } from '../src/lib/sprint';
import {
  buildPlan,
  diagnosticSkips,
  dueMistakes,
  lessonOf,
  lessonsToday,
  pathOrder,
  planDay,
  recordHit,
  recordMiss,
} from '../src/store/practice';

describe('diagnostic', () => {
  it('has one multiple-choice question per covered lesson', () => {
    for (const path of ['ib', 'pe', 'quant'] as const) {
      const items = diagnosticFor(path);
      assert.ok(items.length >= 5, `${path} has ${items.length} questions`);
      for (const it of items) {
        assert.ok(getLesson(it.lessonId), `${it.lessonId} exists`);
        assert.equal(it.exercise.type, 'mc');
        assert.equal(lessonOf(it.exercise.id), it.lessonId);
      }
    }
  });
  it('covers the IB track with 8 topics', () => assert.equal(diagnosticFor('ib').length, DIAGNOSTIC_LESSONS.ib.length));
  it('skips foundations only for non-beginners who missed no foundations topic', () => {
    const f = foundationLessonIds('ib');
    assert.equal(diagnosticSkips('basics', ['ib1-l2'], f, 7, 8), true);
    assert.equal(diagnosticSkips('basics', ['f2-l3'], f, 7, 8), false);
    assert.equal(diagnosticSkips('beginner', [], f, 8, 8), false);
    assert.equal(diagnosticSkips('advanced', ['ib1-l1', 'ib1-l2', 'ib1-l3', 'ib2-l1', 'ib2-l2'], f, 3, 8), false);
  });
});

describe('mistake queue', () => {
  const today = '2026-12-01';
  it('brings a miss back tomorrow, then after 3 and 7 days, then drops it', () => {
    let m = recordMiss({}, 'ib1-l1-e1', 'ib1-l1', today);
    assert.deepEqual(dueMistakes(m, today), []);
    assert.deepEqual(dueMistakes(m, addDays(today, 1)), ['ib1-l1-e1']);
    m = recordHit(m, 'ib1-l1-e1', addDays(today, 1));
    assert.equal(m['ib1-l1-e1'].due, addDays(today, 4));
    m = recordHit(m, 'ib1-l1-e1', addDays(today, 4));
    assert.equal(m['ib1-l1-e1'].due, addDays(today, 11));
    m = recordHit(m, 'ib1-l1-e1', addDays(today, 11));
    assert.equal(m['ib1-l1-e1'], undefined);
  });
  it('resets on a new miss and ignores hits on unknown exercises', () => {
    let m = recordHit(recordMiss({}, 'a-e1', 'a', today), 'a-e1', today);
    m = recordMiss(m, 'a-e1', 'a', today);
    assert.equal(m['a-e1'].box, 0);
    assert.equal(recordHit(m, 'other', today), m);
  });
  it('lists due items oldest first, with a limit', () => {
    const m = { b: { lessonId: 'x', box: 0, due: '2026-11-30' }, a: { lessonId: 'x', box: 0, due: '2026-11-29' }, c: { lessonId: 'x', box: 0, due: '2026-12-05' } };
    assert.deepEqual(dueMistakes(m, today), ['a', 'b']);
    assert.deepEqual(dueMistakes(m, today, 1), ['a']);
  });
});

describe('lesson goal', () => {
  it('counts finished lessons today, also from before the counter existed', () => {
    const completed = { x: { completedAt: '2026-12-01T09:00:00Z' }, y: { completedAt: '2026-12-01T10:00:00Z' }, z: { completedAt: '2026-11-30T10:00:00Z' } };
    assert.equal(lessonsToday({}, completed, '2026-12-01'), 2);
    assert.equal(lessonsToday({ '2026-12-01': 3 }, completed, '2026-12-01'), 3);
  });
});

describe('14-day plan', () => {
  it('puts weak topics first and fills 14 days at the chosen pace', () => {
    const plan = buildPlan({ path: 'ib', weak: ['ib2-l2', 'ib1-l3'], dailyLessons: 2, skipFoundations: true });
    assert.equal(plan.length, 14);
    assert.deepEqual(plan[0].lessons, ['ib1-l3', 'ib2-l2']);
    assert.equal(plan[0].review, false);
    assert.equal(plan[1].review, true);
    assert.deepEqual(plan.filter((d) => d.mock).map((d) => d.day), [7, 14]);
    const all = plan.flatMap((d) => d.lessons);
    assert.equal(new Set(all).size, all.length, 'no lesson twice');
  });
  it('starts with foundations unless skipped', () => {
    assert.equal(pathOrder('ib')[0], 'f1-l1');
    assert.equal(pathOrder('ib', { skipFoundations: true })[0], 'ib1-l1');
  });
  it('only uses the chosen quant branch', () => {
    const order = pathOrder('quant', { branch: 'quant-trader' });
    assert.ok(order.some((id) => id.startsWith('qt')));
    assert.ok(!order.some((id) => id.startsWith('qr')));
  });
  it('knows the plan day', () => {
    assert.equal(planDay('2026-12-01', '2026-12-01'), 1);
    assert.equal(planDay('2026-12-01', '2026-12-14'), 14);
    assert.equal(planDay('2026-12-01', '2026-12-15'), null);
    assert.equal(planDay(null, '2026-12-01'), null);
  });
});

describe('sprint access', () => {
  const now = Date.parse('2026-12-20T00:00:00Z');
  const sprint = (purchased: string) => ({ productIdentifier: 'financeprep_ib_sprint_4w', latestPurchaseDate: purchased, expirationDate: null });
  it('lasts 28 days after purchase', () => {
    assert.equal(entitlementActive(sprint('2026-12-01T00:00:00Z'), now), true);
    assert.equal(entitlementActive(sprint('2026-11-21T00:00:00Z'), now), false);
  });
  it('uses the store expiry for subscriptions', () => {
    const sub = { productIdentifier: 'financeprep_pro_monthly', latestPurchaseDate: '2026-12-01T00:00:00Z', expirationDate: '2026-12-31T00:00:00Z' };
    assert.equal(entitlementActive(sub, now), true);
    assert.equal(entitlementActive({ ...sub, expirationDate: '2026-12-10T00:00:00Z' }, now), false);
    assert.equal(entitlementActive(undefined, now), false);
  });
});
