// Career backgrounds asked in onboarding, and what each one already knows.
// This is the skip matrix: edit the lists below to change how the path adapts.
//
// Per unit:   known  -> optional, never blocks the path ("skip")
//             review -> a quick check of a few questions instead of the full lesson
//             (not listed) -> full lesson
// Draft: the lists are a first estimate and need an expert review before launch.
import { PATHS } from './paths';
import type { Exercise, Lesson, PathId } from './types';
import { UNITS } from './units';

export type BackgroundId =
  | 'none'
  | 'finance-degree'
  | 'stem'
  | 'ib'
  | 'pe'
  | 'quant'
  | 'markets'
  | 'research'
  | 'credit'
  | 'audit'
  | 'corporate'
  | 'consulting';

export type Background = {
  id: BackgroundId;
  icon: string;
  known: string[];
  review: string[];
  /** Strong in maths: outside the quant path, lessons keep only a few calculations. */
  strongMath?: boolean;
};

export const BACKGROUNDS: Background[] = [
  { id: 'none', icon: 'leaf-outline', known: [], review: [] },
  { id: 'finance-degree', icon: 'school-outline', known: ['f1'], review: ['f2', 'f3', 'ib1', 'q2'] },
  { id: 'stem', icon: 'code-slash-outline', known: [], review: ['f1', 'q1', 'q2', 'qr1'], strongMath: true },
  {
    id: 'ib',
    icon: 'briefcase-outline',
    known: ['f1', 'f2', 'f3', 'ib1', 'ib2', 'ib3', 'pe2'],
    review: ['ib4', 'ib5', 'ib6', 'ib7', 'ib8', 'pe3', 'pe6', 'q5', 'q8'],
  },
  {
    id: 'pe',
    icon: 'trending-up-outline',
    known: ['f1', 'f2', 'f3', 'ib1', 'ib3', 'pe1', 'pe2', 'pe3'],
    review: ['ib2', 'ib4', 'ib5', 'ib6', 'ib8', 'pe4', 'pe5', 'pe6', 'q8'],
  },
  {
    id: 'quant',
    icon: 'calculator-outline',
    known: ['f1', 'f3', 'q1', 'q2', 'q3'],
    review: ['pe5', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'qt1', 'qt2', 'qr1', 'qr2'],
    strongMath: true,
  },
  { id: 'markets', icon: 'pulse-outline', known: ['f1', 'f3'], review: ['f2', 'q3', 'q5', 'q7', 'q8', 'qt1', 'qt2'] },
  { id: 'research', icon: 'search-outline', known: ['f1', 'f2', 'f3', 'ib1'], review: ['ib4', 'ib5', 'ib10', 'pe3', 'pe5', 'q7', 'q8'] },
  { id: 'credit', icon: 'card-outline', known: ['f1', 'f2'], review: ['f3', 'ib3', 'ib8', 'ib9', 'pe2', 'q5'] },
  { id: 'audit', icon: 'document-text-outline', known: ['f2', 'ib4'], review: ['f1', 'f3', 'ib7', 'pe3'] },
  { id: 'corporate', icon: 'business-outline', known: ['f1', 'f2'], review: ['f3', 'ib4', 'ib5'] },
  { id: 'consulting', icon: 'bulb-outline', known: [], review: ['f1', 'f2', 'f3', 'pe3', 'q3'] },
];

const BY_ID = new Map(BACKGROUNDS.map((b) => [b.id, b]));
const UNIT_OF = new Map(UNITS.flatMap((u) => u.lessons.map((l) => [l.id, u.id] as const)));
const LESSONS_OF = new Map(UNITS.map((u) => [u.id, u.lessons.map((l) => l.id)]));
const QUANT_UNITS = new Set(
  PATHS.filter((p) => p.id === ('quant' satisfies PathId)).flatMap((p) => [...p.unitIds, ...(p.branches ?? []).flatMap((b) => b.unitIds)])
);

export type LessonMode = 'full' | 'review' | 'known';

/**
 * How a lesson is taught to someone with this background. A topic missed in the
 * diagnostic is always taught in full: what the learner shows beats what the job suggests.
 */
export function lessonMode(lessonId: string, background: BackgroundId | null | undefined, weak: string[] = []): LessonMode {
  const b = background ? BY_ID.get(background) : undefined;
  const unit = UNIT_OF.get(lessonId);
  if (!b || !unit || weak.includes(lessonId)) return 'full';
  if (b.known.includes(unit)) return 'known';
  return b.review.includes(unit) ? 'review' : 'full';
}

/** Lessons the learner can skip. */
export function knownLessons(background: BackgroundId | null | undefined, weak: string[] = []): Set<string> {
  const b = background ? BY_ID.get(background) : undefined;
  return new Set((b?.known ?? []).flatMap((u) => LESSONS_OF.get(u) ?? []).filter((id) => !weak.includes(id)));
}

/** Questions in a quick check. */
export const REVIEW_QUESTIONS = 4;
/** Calculations left in a lesson for people who are strong in maths. */
export const LIGHT_MATH_CALCULATIONS = 2;
/** A lesson with fewer calculations still has at least this many questions. */
const LIGHT_MATH_MIN = 5;
/** Misses after which a shortened lesson goes back to its full length. */
const MISSES_FOR_FULL = 2;

export type AdaptedLesson = {
  exercises: Exercise[];
  /** Exercises left out, added back when the learner struggles. */
  rest: Exercise[];
  kind: 'full' | 'review' | 'light-math';
};

/** Picks the exercises of a lesson for this learner. Order stays as written (easy to hard). */
export function adaptLesson(lesson: Lesson, background: BackgroundId | null | undefined, weak: string[] = []): AdaptedLesson {
  const all = lesson.exercises;
  const strongMath = !!background && !!BY_ID.get(background)?.strongMath && !QUANT_UNITS.has(UNIT_OF.get(lesson.id) ?? '');
  const mode = lessonMode(lesson.id, background, weak);
  const split = (keep: Set<Exercise>, kind: AdaptedLesson['kind']): AdaptedLesson => {
    const rest = all.filter((e) => !keep.has(e));
    return { exercises: all.filter((e) => keep.has(e)), rest, kind: rest.length ? kind : 'full' };
  };

  if (weak.includes(lesson.id)) return split(new Set(all), 'full');

  const calculations = all.filter((e) => e.type === 'number');
  const concepts = all.filter((e) => e.type !== 'number');
  const light = strongMath
    ? new Set([...concepts, ...spread(calculations, Math.max(LIGHT_MATH_CALCULATIONS, LIGHT_MATH_MIN - concepts.length))])
    : new Set(all);
  if (mode === 'full') return split(light, 'light-math');
  return split(new Set(spread(all.filter((e) => light.has(e)), REVIEW_QUESTIONS)), 'review');
}

/** True once the first-try misses show that a shortened lesson should run in full after all. */
export function needsFullLesson(lesson: AdaptedLesson, missedIds: ReadonlySet<string>): boolean {
  const missed = lesson.exercises.filter((e) => missedIds.has(e.id));
  // With fewer calculations, only missed calculations are a reason to bring the others back.
  const counted = lesson.kind === 'light-math' ? missed.filter((e) => e.type === 'number') : missed;
  return lesson.rest.length > 0 && counted.length >= MISSES_FOR_FULL;
}

/** `n` items spread evenly over the list, first and last included. */
function spread<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items;
  if (n <= 1) return items.slice(-n);
  return Array.from({ length: n }, (_, i) => items[Math.round((i * (items.length - 1)) / (n - 1))]);
}
