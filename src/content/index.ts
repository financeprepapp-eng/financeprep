import { FOUNDATION_UNIT_IDS, PATHS } from './paths';
import type { Lesson, Path, PathId, Unit } from './types';
import { UNITS } from './units';

export * from './types';
export { FOUNDATION_UNIT_IDS, PATHS };

const unitById = new Map(UNITS.map((u) => [u.id, u]));
const lessonIndex = new Map<string, { lesson: Lesson; unit: Unit }>();
for (const unit of UNITS) for (const lesson of unit.lessons) lessonIndex.set(lesson.id, { lesson, unit });

export function getPath(id: PathId): Path {
  const p = PATHS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown path ${id}`);
  return p;
}

export function getUnit(id: string): Unit | undefined {
  return unitById.get(id);
}

export function getLesson(id: string) {
  return lessonIndex.get(id);
}

export type Section = {
  key: string;
  title: string;
  subtitle?: string;
  colorKey: string;
  units: Unit[];
  /** Section opens once all lessons in this section are done. */
  requires: string[];
};

function units(ids: string[]): Unit[] {
  return ids.map((id) => unitById.get(id)).filter((u): u is Unit => !!u);
}

function lessonIds(us: Unit[]): string[] {
  return us.flatMap((u) => u.lessons.map((l) => l.id));
}

/** The path screen, top to bottom: foundations, path core, then branches side by side. */
export function sectionsFor(pathId: PathId): { trunk: Section[]; branches: Section[] } {
  const path = getPath(pathId);
  const foundations: Section = {
    key: 'foundations',
    title: 'Foundations',
    subtitle: 'Shared by all paths',
    colorKey: 'foundations',
    units: units(FOUNDATION_UNIT_IDS),
    requires: [],
  };
  const core: Section = {
    key: path.id,
    title: path.branches ? `${path.title} core` : path.title,
    subtitle: path.subtitle,
    colorKey: path.id,
    units: units(path.unitIds),
    requires: lessonIds(foundations.units),
  };
  const trunkLessons = [...core.requires, ...lessonIds(core.units)];
  const branches: Section[] = (path.branches ?? []).map((b) => ({
    key: b.id,
    title: b.title,
    subtitle: b.subtitle,
    colorKey: b.id,
    units: units(b.unitIds),
    requires: trunkLessons,
  }));
  return { trunk: [foundations, core], branches };
}

/**
 * A lesson is unlocked when everything its section requires is done and
 * the lesson before it inside the section is done.
 */
export function isUnlocked(section: Section, lessonId: string, done: (id: string) => boolean): boolean {
  if (!section.requires.every(done)) return false;
  const ids = lessonIds(section.units);
  const i = ids.indexOf(lessonId);
  return i <= 0 || done(ids[i - 1]);
}

/** Next lesson to do in a path, or null when everything is done. */
export function nextLesson(pathId: PathId, done: (id: string) => boolean): string | null {
  const { trunk, branches } = sectionsFor(pathId);
  for (const s of [...trunk, ...branches]) {
    for (const id of lessonIds(s.units)) if (!done(id) && isUnlocked(s, id, done)) return id;
  }
  return null;
}

export function pathProgress(pathId: PathId, done: (id: string) => boolean) {
  const { trunk, branches } = sectionsFor(pathId);
  const all = [...trunk, ...branches].flatMap((s) => lessonIds(s.units));
  const n = all.filter(done).length;
  return { done: n, total: all.length };
}
