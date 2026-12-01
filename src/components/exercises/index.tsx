import type { Exercise } from '@/content';
import type { MessageKey } from '@/i18n';

import { MatchPairsView } from './MatchPairsView';
import { MultipleChoiceView } from './MultipleChoiceView';
import { NumberInputView } from './NumberInputView';
import { OrderStepsView } from './OrderStepsView';
import type { AnswerState } from './types';

export type { AnswerState };

export const exerciseHint: Record<Exercise['type'], MessageKey> = {
  mc: 'lesson.hint.mc',
  number: 'lesson.hint.number',
  match: 'lesson.hint.match',
  order: 'lesson.hint.order',
};

export function ExerciseView({
  exercise,
  locked,
  onChange,
}: {
  exercise: Exercise;
  locked: boolean;
  onChange: (s: AnswerState) => void;
}) {
  switch (exercise.type) {
    case 'mc':
      return <MultipleChoiceView exercise={exercise} locked={locked} onChange={onChange} />;
    case 'number':
      return <NumberInputView exercise={exercise} locked={locked} onChange={onChange} />;
    case 'match':
      return <MatchPairsView exercise={exercise} locked={locked} onChange={onChange} />;
    case 'order':
      return <OrderStepsView exercise={exercise} locked={locked} onChange={onChange} />;
  }
}
