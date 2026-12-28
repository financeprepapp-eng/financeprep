import type { Locale } from '../i18n/locales';

import { translateContent } from './i18n';
import { FOUNDATION_UNIT_IDS, PATHS } from './paths';
import type { Exercise, Lesson, Path, PathId, Unit } from './types';
import { UNITS } from './units';

export * from './types';
export { FOUNDATION_UNIT_IDS, translateContent };

// Content is stored in English. Every accessor takes a locale and returns translated copies.
// Ids, answers and the order of options never change between languages.

function localizeExercise(e: Exercise, tr: (s: string) => string): Exercise {
  const base = { ...e, prompt: tr(e.prompt), explanation: tr(e.explanation) };
  switch (e.type) {
    case 'mc':
      return { ...base, type: 'mc', options: e.options.map(tr), answer: e.answer };
    case 'number':
      return { ...base, type: 'number', answer: e.answer, unit: e.unit && tr(e.unit) };
    case 'match':
      return { ...base, type: 'match', pairs: e.pairs.map(([a, b]) => [tr(a), tr(b)] as [string, string]) };
    case 'order':
      return { ...base, type: 'order', steps: e.steps.map(tr) };
  }
}

function localizeUnit(u: Unit, tr: (s: string) => string): Unit {
  return {
    ...u,
    title: tr(u.title),
    description: tr(u.description),
    lessons: u.lessons.map((l) => ({ ...l, title: tr(l.title), exercises: l.exercises.map((e) => localizeExercise(e, tr)) })),
  };
}

function localizePath(p: Path, tr: (s: string) => string): Path {
  return {
    ...p,
    title: tr(p.title),
    subtitle: tr(p.subtitle),
    branches: p.branches?.map((b) => ({ ...b, title: tr(b.title), subtitle: tr(b.subtitle) })),
  };
}

type Catalog = {
  paths: Path[];
  unitById: Map<string, Unit>;
  lessonIndex: Map<string, { lesson: Lesson; unit: Unit }>;
};

const catalogs = new Map<Locale, Catalog>();

function catalog(locale: Locale): Catalog {
  let c = catalogs.get(locale);
  if (c) return c;
  const tr = (s: string) => translateContent(s, locale);
  const units = UNITS.map((u) => localizeUnit(u, tr));
  const lessonIndex = new Map<string, { lesson: Lesson; unit: Unit }>();
  for (const unit of units) for (const lesson of unit.lessons) lessonIndex.set(lesson.id, { lesson, unit });
  c = { paths: PATHS.map((p) => localizePath(p, tr)), unitById: new Map(units.map((u) => [u.id, u])), lessonIndex };
  catalogs.set(locale, c);
  return c;
}

export function getPaths(locale: Locale = 'en'): Path[] {
  return catalog(locale).paths;
}

export function getPath(id: PathId, locale: Locale = 'en'): Path {
  const p = catalog(locale).paths.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown path ${id}`);
  return p;
}

export function getUnit(id: string, locale: Locale = 'en'): Unit | undefined {
  return catalog(locale).unitById.get(id);
}

export function getLesson(id: string, locale: Locale = 'en') {
  return catalog(locale).lessonIndex.get(id);
}

/** True when this lesson is the last open one in its unit. Check it before marking the lesson done. */
export function finishesUnit(lessonId: string, done: (id: string) => boolean): boolean {
  const unit = getLesson(lessonId)?.unit;
  return !!unit && !done(lessonId) && unit.lessons.every((l) => l.id === lessonId || done(l.id));
}

export type Section = {
  key: string;
  kind: 'foundations' | 'core' | 'path' | 'branch';
  title: string;
  subtitle?: string;
  colorKey: string;
  units: Unit[];
  /** Section opens once all lessons in this section are done. */
  requires: string[];
};

function units(ids: string[], locale: Locale): Unit[] {
  const byId = catalog(locale).unitById;
  return ids.map((id) => byId.get(id)).filter((u): u is Unit => !!u);
}

function lessonIds(us: Unit[]): string[] {
  return us.flatMap((u) => u.lessons.map((l) => l.id));
}

/**
 * The path screen, top to bottom: foundations, path core, then branches side by side.
 * Section titles for foundations and the core are UI text, so the screen sets them (see `kind`).
 */
export type PathOptions = {
  /** Placement passed: the path core does not wait for the foundations. */
  skipFoundations?: boolean;
  /** Lessons the learner knows from an earlier career: optional, and they never block what follows. */
  known?: ReadonlySet<string>;
  /** Role picked in onboarding: its branch comes first once the core is done. */
  branch?: string | null;
};

export function sectionsFor(
  pathId: PathId,
  locale: Locale = 'en',
  opts: PathOptions = {}
): { trunk: Section[]; branches: Section[] } {
  const path = getPath(pathId, locale);
  const foundations: Section = {
    key: 'foundations',
    kind: 'foundations',
    title: 'Foundations',
    subtitle: 'Shared by all paths',
    colorKey: 'foundations',
    units: units(FOUNDATION_UNIT_IDS, locale),
    requires: [],
  };
  const core: Section = {
    key: path.id,
    kind: path.branches ? 'core' : 'path',
    title: path.branches ? `${path.title} core` : path.title,
    subtitle: path.subtitle,
    colorKey: path.id,
    units: units(path.unitIds, locale),
    requires: opts.skipFoundations ? [] : lessonIds(foundations.units),
  };
  const trunkLessons = [...core.requires, ...lessonIds(core.units)];
  const branches: Section[] = (path.branches ?? []).map((b) => ({
    key: b.id,
    kind: 'branch' as const,
    title: b.title,
    subtitle: b.subtitle,
    colorKey: b.id,
    units: units(b.unitIds, locale),
    requires: trunkLessons,
  }));
  return { trunk: [foundations, core], branches };
}

/**
 * A lesson is unlocked when everything its section requires is done and
 * the lesson before it inside the section is done. Known lessons are always open and count as done here.
 */
export function isUnlocked(section: Section, lessonId: string, done: (id: string) => boolean, known?: ReadonlySet<string>): boolean {
  if (known?.has(lessonId)) return true;
  const passed = (id: string) => done(id) || !!known?.has(id);
  if (!section.requires.every(passed)) return false;
  const ids = lessonIds(section.units);
  const i = ids.indexOf(lessonId);
  return i <= 0 || passed(ids[i - 1]);
}

/** Next lesson to do in a path, or null when everything is done. */
export function nextLesson(pathId: PathId, done: (id: string) => boolean, opts: PathOptions = {}): string | null {
  const { trunk, branches: all } = sectionsFor(pathId, 'en', opts);
  const branches = [...all.filter((b) => b.key === opts.branch), ...all.filter((b) => b.key !== opts.branch)];
  // With foundations skipped, start at the path core rather than the first foundations lesson.
  const sections = opts.skipFoundations ? [trunk[1], ...branches, trunk[0]] : [...trunk, ...branches];
  const open = sections.flatMap((s) => lessonIds(s.units).filter((id) => !done(id) && isUnlocked(s, id, done, opts.known)));
  // Known lessons are only suggested once everything else is done.
  return open.find((id) => !opts.known?.has(id)) ?? open[0] ?? null;
}

/** First lesson of a path for a new learner: foundations, or the path core when skipped. */
export function firstLesson(pathId: PathId, opts: PathOptions = {}): string {
  return nextLesson(pathId, () => false, opts) ?? 'f1-l1';
}

export function pathProgress(pathId: PathId, done: (id: string) => boolean, opts: PathOptions = {}) {
  const { trunk, branches } = sectionsFor(pathId, 'en', opts);
  // Known lessons only count once the learner has done them anyway.
  const all = [...trunk, ...branches].flatMap((s) => lessonIds(s.units)).filter((id) => !opts.known?.has(id) || done(id));
  const n = all.filter(done).length;
  return { done: n, total: all.length };
}
