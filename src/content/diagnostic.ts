// Short diagnostic per path: one multiple-choice question per topic, taken from the
// lessons themselves, so it is translated and reviewed with the lesson content.
// A missed question marks its lesson as a weak topic for the practice plan.
import { getLesson, sectionsFor } from './index';
import type { Locale } from '../i18n/locales';
import type { MultipleChoice, PathId } from './types';

/** Lessons the diagnostic covers, in order. IB is the first paid track, so it gets the most. */
export const DIAGNOSTIC_LESSONS: Record<PathId, string[]> = {
  ib: ['f1-l1', 'f2-l3', 'ib1-l1', 'ib1-l2', 'ib1-l3', 'ib2-l1', 'ib2-l2', 'ib3-l2'],
  pe: ['f1-l3', 'f2-l3', 'pe1-l1', 'pe1-l2', 'pe2-l1', 'pe2-l2'],
  quant: ['f1-l1', 'f3-l3', 'q1-l1', 'q1-l2', 'q2-l1', 'q3-l1'],
};

export type DiagnosticItem = { lessonId: string; exercise: MultipleChoice };

/** First multiple-choice exercise of each covered lesson. Unknown lesson ids are skipped. */
export function diagnosticFor(path: PathId, locale: Locale = 'en'): DiagnosticItem[] {
  const items: DiagnosticItem[] = [];
  for (const lessonId of DIAGNOSTIC_LESSONS[path]) {
    const ex = getLesson(lessonId, locale)?.lesson.exercises.find((e): e is MultipleChoice => e.type === 'mc');
    if (ex) items.push({ lessonId, exercise: ex });
  }
  return items;
}

/** Foundation lessons of a path, used to decide whether the foundations can be skipped. */
export function foundationLessonIds(path: PathId): Set<string> {
  const { trunk } = sectionsFor(path, 'en');
  return new Set(trunk[0].units.flatMap((u) => u.lessons.map((l) => l.id)));
}
