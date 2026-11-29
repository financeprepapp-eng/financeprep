import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import type { NumberInput } from '@/content';
import { isNumberCorrect, parseNumber } from '@/lib/grading';
import { colors, spacing } from '@/theme';

import { tileBase, tileState, tileText } from './tile';

import type { ExerciseProps } from './types';

export function NumberInputView({ exercise, locked, onChange }: ExerciseProps<NumberInput>) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const n = parseNumber(text);
  const verdict = locked ? (n !== null && isNumberCorrect(exercise, n) ? 'right' : 'wrong') : focused ? 'selected' : 'idle';

  return (
    <View style={styles.row}>
      {exercise.unit === '$' && <Text variant="h2">$</Text>}
      <TextInput
        style={[styles.input, tileState[verdict], { color: tileText[verdict] }]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus
        editable={!locked}
        value={text}
        keyboardType="numbers-and-punctuation"
        placeholder="Your answer"
        placeholderTextColor={colors.textMuted}
        onChangeText={(t) => {
          setText(t);
          const v = parseNumber(t);
          onChange({ canCheck: v !== null, correct: v !== null && isNumberCorrect(exercise, v) });
        }}
      />
      {exercise.unit && exercise.unit !== '$' && <Text variant="h2">{exercise.unit}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    ...tileBase,
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    paddingVertical: spacing.md,
    fontSize: 24,
    fontWeight: '700',
  },
});
