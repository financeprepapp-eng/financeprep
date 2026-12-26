// All Arena templates per quiz and the draw of one attempt.
import { GENERAL } from './general.ts';
import { IB } from './ib.ts';
import { secureInt, shuffled, type Difficulty, type QuizId, type RandomInt, type Template } from './lib.ts';
import { PE } from './pe.ts';
import { QUANT } from './quant.ts';

export const TEMPLATES: Record<QuizId, Template[]> = { general: GENERAL, quant: QUANT, ib: IB, pe: PE };

/** Everyone gets the same mix, easy questions first: 3 easy, 4 medium, 3 hard. */
export const MIX: Record<Difficulty, number> = { 1: 3, 2: 4, 3: 3 };
export const QUESTIONS = 10;

/** Picks the templates of one attempt. `avoid` holds those of the previous attempt, so none repeats two weeks in a row. */
export function drawTemplates(quiz: QuizId, avoid: readonly string[] = [], rand: RandomInt = secureInt): string[] {
  return ([1, 2, 3] as const).flatMap((level) => {
    const pool = TEMPLATES[quiz].filter((t) => t.level === level);
    const fresh = pool.filter((t) => !avoid.includes(t.id));
    return shuffled(fresh.length >= MIX[level] ? fresh : pool, rand).slice(0, MIX[level]).map((t) => t.id);
  });
}

export const templateById = (quiz: QuizId, id: string): Template | undefined => TEMPLATES[quiz].find((t) => t.id === id);
