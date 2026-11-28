// Checks lesson content for structural mistakes. Run: npm run validate-content
import { FOUNDATION_UNIT_IDS, PATHS } from '../src/content/paths';
import { UNITS } from '../src/content/units';

const errors: string[] = [];
const ids = new Set<string>();
const unitIds = new Set(UNITS.map((u) => u.id));
let exercises = 0;

const unique = (id: string) => {
  if (ids.has(id)) errors.push(`Duplicate id ${id}`);
  ids.add(id);
};

for (const u of UNITS) {
  unique(u.id);
  if (u.lessons.length === 0) errors.push(`${u.id}: no lessons`);
  for (const l of u.lessons) {
    unique(l.id);
    if (l.exercises.length < 3) errors.push(`${l.id}: fewer than 3 exercises`);
    for (const e of l.exercises) {
      exercises++;
      unique(e.id);
      if (!e.prompt.trim() || !e.explanation.trim()) errors.push(`${e.id}: empty prompt or explanation`);
      if (e.type === 'mc') {
        if (e.answer < 0 || e.answer >= e.options.length) errors.push(`${e.id}: answer index out of range`);
        if (new Set(e.options).size !== e.options.length) errors.push(`${e.id}: duplicate options`);
      }
      if (e.type === 'match') {
        const all = e.pairs.flat();
        if (new Set(all).size !== all.length) errors.push(`${e.id}: duplicate match texts`);
        if (e.pairs.length < 2 || e.pairs.length > 5) errors.push(`${e.id}: use 2 to 5 pairs`);
      }
      if (e.type === 'order' && new Set(e.steps).size !== e.steps.length) errors.push(`${e.id}: duplicate steps`);
      if (e.type === 'number' && !Number.isFinite(e.answer)) errors.push(`${e.id}: answer is not a number`);
    }
  }
}

for (const id of FOUNDATION_UNIT_IDS) if (!unitIds.has(id)) errors.push(`Foundations: missing unit ${id}`);
for (const p of PATHS) {
  for (const id of p.unitIds) if (!unitIds.has(id)) errors.push(`${p.id}: missing unit ${id}`);
  for (const b of p.branches ?? []) for (const id of b.unitIds) if (!unitIds.has(id)) errors.push(`${b.id}: missing unit ${id}`);
}

const lessons = UNITS.reduce((n, u) => n + u.lessons.length, 0);
console.log(`${UNITS.length} units, ${lessons} lessons, ${exercises} exercises`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Content OK');
