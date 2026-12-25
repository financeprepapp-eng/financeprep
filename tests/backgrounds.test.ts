/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getLesson, isUnlocked, nextLesson, pathProgress, sectionsFor, type PathId } from '../src/content';
import { BACKGROUNDS, adaptLesson, knownLessons, lessonMode, needsFullLesson } from '../src/content/backgrounds';
import { UNITS } from '../src/content/units';
import { buildPlan } from '../src/store/practice';

const doneSet = (ids: string[]) => (id: string) => ids.includes(id);
const lesson = (id: string) => getLesson(id)!.lesson;

describe('career backgrounds', () => {
  it('only names units that exist, and never in both lists', () => {
    const units = new Set(UNITS.map((u) => u.id));
    for (const b of BACKGROUNDS) {
      const all = [...b.known, ...b.review];
      for (const id of all) assert.ok(units.has(id), `${b.id}: ${id}`);
      assert.equal(new Set(all).size, all.length, `${b.id} lists a unit twice`);
    }
  });

  it('banker moving to PE starts at the PE material, not at the foundations', () => {
    const known = knownLessons('ib');
    assert.equal(nextLesson('pe', doneSet([]), { known }), 'pe1-l1');
    assert.equal(lessonMode('pe2-l1', 'ib'), 'known');
    assert.equal(lessonMode('pe6-l1', 'ib'), 'review');
    assert.equal(lessonMode('pe1-l1', 'ib'), 'full');
    // pe2 is known, so finishing pe1 leads to pe3.
    assert.equal(nextLesson('pe', doneSet(['pe1-l1', 'pe1-l2', 'pe1-l3']), { known }), 'pe3-l1');
  });

  it('quant moving to banking gets every topic with at most a few calculations', () => {
    for (const id of ['ib5-l1', 'ib7-l1', 'ib10-l1']) {
      const a = adaptLesson(lesson(id), 'quant');
      assert.equal(a.kind, 'light-math');
      assert.ok(a.exercises.filter((e) => e.type === 'number').length <= 3, id);
      assert.ok(a.exercises.length >= 5, id);
      const concepts = lesson(id).exercises.filter((e) => e.type !== 'number');
      assert.ok(concepts.every((e) => a.exercises.includes(e)), `${id} keeps every concept question`);
    }
    // Accounting is new for a quant, so it still blocks the banking path.
    assert.equal(nextLesson('ib', doneSet([]), { known: knownLessons('quant') }), 'f2-l1');
  });

  it('keeps all maths inside the quant path', () => {
    assert.equal(adaptLesson(lesson('qt4-l1'), 'quant').kind, 'full');
  });

  it('teaches a topic missed in the diagnostic in full', () => {
    const known = knownLessons('ib', ['pe2-l1']);
    assert.equal(known.has('pe2-l1'), false);
    assert.equal(known.has('pe2-l2'), true);
    assert.equal(adaptLesson(lesson('pe2-l1'), 'ib', ['pe2-l1']).exercises.length, 10);
    assert.equal(nextLesson('pe', doneSet(['pe1-l1', 'pe1-l2', 'pe1-l3']), { known }), 'pe2-l1');
  });

  it('brings the full lesson back after two misses in a quick check', () => {
    const a = adaptLesson(lesson('pe6-l1'), 'ib');
    assert.equal(a.kind, 'review');
    assert.equal(a.exercises.length, 4);
    assert.equal(a.exercises.length + a.rest.length, 10);
    assert.equal(needsFullLesson(a, new Set([a.exercises[0].id])), false);
    assert.equal(needsFullLesson(a, new Set([a.exercises[0].id, a.exercises[1].id])), true);
  });

  it('changes nothing without a background', () => {
    for (const bg of [null, undefined, 'none'] as const) {
      assert.equal(knownLessons(bg).size, 0);
      assert.equal(adaptLesson(lesson('ib1-l1'), bg).exercises.length, 10);
    }
  });

  it('leaves every background and path completable', () => {
    for (const b of BACKGROUNDS) {
      for (const path of ['ib', 'pe', 'quant'] as PathId[]) {
        const known = knownLessons(b.id);
        const { trunk, branches } = sectionsFor(path);
        const total = [...trunk, ...branches].flatMap((s) => s.units.flatMap((u) => u.lessons)).length;
        const done: string[] = [];
        for (let id = nextLesson(path, doneSet(done), { known }); id; id = nextLesson(path, doneSet(done), { known })) {
          if (known.has(id)) assert.equal(done.length >= total - known.size, true, 'known lessons come last');
          done.push(id);
          if (done.length > total) break;
        }
        assert.equal(done.length, total, `${b.id} -> ${path}`);
      }
    }
  });

  it('leaves known lessons out of progress, section locks and the start of the plan', () => {
    const known = knownLessons('ib');
    assert.equal(pathProgress('pe', doneSet([]), { known }).total, pathProgress('pe', doneSet([])).total - 12);
    assert.equal(isUnlocked(sectionsFor('pe').trunk[1], 'pe1-l1', doneSet([]), known), true);
    const plan = buildPlan({ path: 'pe', weak: [], dailyLessons: 1, known });
    assert.ok(plan.flatMap((d) => d.lessons).every((id) => !known.has(id)));
  });
});
