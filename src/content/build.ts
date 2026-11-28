import type { Exercise, Lesson, MatchPairs, MultipleChoice, NumberInput, OrderSteps } from './types';

// Small builders so content files read like a worksheet. Exercise ids are assigned per lesson.
type NoId<T> = Omit<T, 'id' | 'type'>;

export const mc = (prompt: string, options: string[], answer: number, explanation: string): NoId<MultipleChoice> & { type: 'mc' } => ({
  type: 'mc',
  prompt,
  options,
  answer,
  explanation,
});

export const num = (
  prompt: string,
  answer: number,
  explanation: string,
  opts: { tolerance?: number; unit?: string } = {}
): NoId<NumberInput> & { type: 'number' } => ({ type: 'number', prompt, answer, explanation, ...opts });

export const match = (prompt: string, pairs: [string, string][], explanation: string): NoId<MatchPairs> & { type: 'match' } => ({
  type: 'match',
  prompt,
  pairs,
  explanation,
});

export const order = (prompt: string, steps: string[], explanation: string): NoId<OrderSteps> & { type: 'order' } => ({
  type: 'order',
  prompt,
  steps,
  explanation,
});

type Draft = ReturnType<typeof mc> | ReturnType<typeof num> | ReturnType<typeof match> | ReturnType<typeof order>;

export function lesson(id: string, title: string, exercises: Draft[]): Lesson {
  return {
    id,
    title,
    exercises: exercises.map((e, i) => ({ ...e, id: `${id}-e${i + 1}` }) as Exercise),
  };
}
