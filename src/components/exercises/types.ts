import type { Exercise } from '@/content';

export type AnswerState = { canCheck: boolean; correct: boolean };

export type ExerciseProps<E extends Exercise> = {
  exercise: E;
  /** True after the answer was checked. Inputs are frozen. */
  locked: boolean;
  onChange: (s: AnswerState) => void;
  /** Where the right answer sits (top and bottom inside this view), once it is revealed after a miss. */
  onReveal?: (top: number, bottom: number) => void;
};
