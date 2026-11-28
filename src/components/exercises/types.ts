import type { Exercise } from '@/content';

export type AnswerState = { canCheck: boolean; correct: boolean };

export type ExerciseProps<E extends Exercise> = {
  exercise: E;
  /** True after the answer was checked. Inputs are frozen. */
  locked: boolean;
  onChange: (s: AnswerState) => void;
};
