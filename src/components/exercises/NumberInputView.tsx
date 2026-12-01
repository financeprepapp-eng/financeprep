import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import type { NumberInput } from '@/content';
import { useLocale, useT } from '@/i18n';
import { isNumberCorrect, parseNumber } from '@/lib/grading';
import { colors, spacing, themed } from '@/theme';

import { tileBase, tileState, tileText } from './tile';

import type { ExerciseProps } from './types';

// Languages where people type 1,5 for one and a half.
const COMMA_LOCALES = new Set(['de', 'fr', 'it', 'es', 'pt', 'ru']);

export function NumberInputView({ exercise, locked, onChange }: ExerciseProps<NumberInput>) {
  const tr = useT();
  const comma = COMMA_LOCALES.has(useLocale());
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const n = parseNumber(text, comma);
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
        placeholder={tr('common.yourAnswer')}
        placeholderTextColor={colors.textMuted}
        onChangeText={(t) => {
          setText(t);
          const v = parseNumber(t, comma);
          onChange({ canCheck: v !== null, correct: v !== null && isNumberCorrect(exercise, v) });
        }}
      />
      {exercise.unit && exercise.unit !== '$' && <Text variant="h2">{exercise.unit}</Text>}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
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
}));
