import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import type { NumberInput } from '@/content';
import { isNumberCorrect, parseNumber } from '@/lib/grading';
import { colors, radius, spacing } from '@/theme';

import type { ExerciseProps } from './types';

export function NumberInputView({ exercise, locked, onChange }: ExerciseProps<NumberInput>) {
  const [text, setText] = useState('');

  return (
    <View style={styles.row}>
      {exercise.unit === '$' && <Text variant="h2">$</Text>}
      <TextInput
        style={styles.input}
        editable={!locked}
        value={text}
        keyboardType="numbers-and-punctuation"
        placeholder="Your answer"
        placeholderTextColor={colors.textMuted}
        onChangeText={(t) => {
          setText(t);
          const n = parseNumber(t);
          onChange({ canCheck: n !== null, correct: n !== null && isNumberCorrect(exercise, n) });
        }}
      />
      {exercise.unit && exercise.unit !== '$' && <Text variant="h2">{exercise.unit}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 60,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: 22,
    fontWeight: '600',
    color: colors.text,
  },
});
