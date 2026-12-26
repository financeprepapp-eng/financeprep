import { sectionsFor } from '@/content';
import { useProgress } from '@/store/progress';

/** Floor number of a lesson in the learner's tower, counted like `planTower`. Null when it is not in there. */
export function floorOf(lessonId: string): number | null {
  const { activePath, paths, plan } = useProgress.getState();
  const path = activePath ?? paths[0];
  if (!path) return null;
  const { trunk, branches } = sectionsFor(path, 'en', { skipFoundations: plan.skipFoundations });
  const ids = (list: typeof trunk) => list.flatMap((s) => s.units.flatMap((u) => u.lessons.map((l) => l.id)));
  const lower = ids(trunk);
  const at = lower.indexOf(lessonId);
  if (at >= 0) return at + 1;
  for (const b of branches) {
    const i = ids([b]).indexOf(lessonId);
    if (i >= 0) return lower.length + i + 1;
  }
  return null;
}
