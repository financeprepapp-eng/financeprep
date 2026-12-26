// Checks lesson content for structural mistakes. Run: npm run validate-content
import { FOUNDATION_UNIT_IDS, PATHS } from '../src/content/paths';
import { CONTENT_TRANSLATIONS } from '../src/content/i18n';
import { PLACEMENT } from '../src/content/placement';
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

// Answer positions: the app shuffles options on screen, but the data itself should not lean on one slot either.
// Overall, no slot may hold more than 35% of answers; within a lesson, not every MC answer may share one slot.
const slots: Record<number, number[]> = {};
for (const u of UNITS) {
  for (const l of u.lessons) {
    const mcs = l.exercises.filter((e) => e.type === 'mc');
    if (mcs.length >= 3 && new Set(mcs.map((e) => e.answer)).size === 1) errors.push(`${l.id}: every MC answer is option ${mcs[0].answer + 1}`);
    for (const e of mcs) (slots[e.options.length] ??= Array(e.options.length).fill(0))[e.answer]++;
  }
}
for (const [n, counts] of Object.entries(slots)) {
  const total = counts.reduce((a, b) => a + b, 0);
  counts.forEach((c, i) => {
    if (total >= 20 && c / total > 0.35) errors.push(`MC with ${n} options: ${c}/${total} answers are option ${i + 1} (max 35%)`);
  });
}

for (const id of FOUNDATION_UNIT_IDS) if (!unitIds.has(id)) errors.push(`Foundations: missing unit ${id}`);
for (const p of PATHS) {
  for (const id of p.unitIds) if (!unitIds.has(id)) errors.push(`${p.id}: missing unit ${id}`);
  for (const b of p.branches ?? []) for (const id of b.unitIds) if (!unitIds.has(id)) errors.push(`${b.id}: missing unit ${id}`);
}

// Translations: every English text should have one, and numbers must survive translation.
const texts = new Set<string>();
for (const u of UNITS) {
  [u.title, u.description].forEach((t) => texts.add(t));
  for (const l of u.lessons) {
    texts.add(l.title);
    for (const e of l.exercises) {
      [e.prompt, e.explanation].forEach((t) => texts.add(t));
      if (e.type === 'mc') e.options.forEach((t) => texts.add(t));
      if (e.type === 'match') e.pairs.flat().forEach((t) => texts.add(t));
      if (e.type === 'order') e.steps.forEach((t) => texts.add(t));
      if (e.type === 'number' && e.unit) texts.add(e.unit);
    }
  }
}
for (const e of PLACEMENT) {
  [e.prompt, e.explanation, ...e.options].forEach((t) => texts.add(t));
  if (e.answer < 0 || e.answer >= e.options.length) errors.push(`${e.id}: answer index out of range`);
}
for (const p of PATHS) {
  [p.title, p.subtitle].forEach((t) => texts.add(t));
  for (const b of p.branches ?? []) [b.title, b.subtitle].forEach((t) => texts.add(t));
}
// Decimal and thousands separators differ by language (3.5 vs 3,5), so they are compared as one.
const numbers = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,/g, '.')).sort().join(' ');
const coverage: string[] = [];
for (const [locale, map] of Object.entries(CONTENT_TRANSLATIONS)) {
  // Texts that stay the same in every language (symbols, formulas, acronyms) need no entry.
  const missing = [...texts].filter((t) => !(t in map) && /[a-z]{3}/i.test(t) && !/^[A-Z0-9 /&()+−×=.,-]+$/.test(t));
  const stale = Object.keys(map).filter((k) => !texts.has(k));
  for (const [en, tr] of Object.entries(map)) {
    if (texts.has(en) && numbers(en) !== numbers(tr)) errors.push(`${locale}: numbers differ in "${en}"`);
  }
  coverage.push(`${locale} ${texts.size - missing.length}/${texts.size}${stale.length ? `, ${stale.length} unused` : ''}`);
}
console.log(`Translations: ${coverage.join(' · ')}`);

const lessons = UNITS.reduce((n, u) => n + u.lessons.length, 0);
console.log(`${UNITS.length} units, ${lessons} lessons, ${exercises} exercises`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Content OK');
