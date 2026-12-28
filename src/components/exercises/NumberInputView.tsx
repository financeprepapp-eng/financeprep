import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui';
import type { NumberInput } from '@/content';
import { useLocale, useT } from '@/i18n';
import { isTypedCorrect, parseNumber } from '@/lib/grading';
import { LAMP_INK, colors, spacing, themed } from '@/theme';

import { tileBase, tileState, tileText } from './tile';

import type { ExerciseProps } from './types';

// Languages where people type 1,5 for one and a half.
const COMMA_LOCALES = new Set(['de', 'fr', 'it', 'es', 'pt', 'ru']);

export function NumberInputView({ exercise, locked, onChange }: ExerciseProps<NumberInput>) {
  const tr = useT();
  const comma = COMMA_LOCALES.has(useLocale());
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const verdict = locked ? (isTypedCorrect(exercise, text, comma) ? 'right' : 'wrong') : focused ? 'selected' : 'idle';

  return (
    <View style={styles.row}>
      {exercise.unit === '$' && <Text variant="h2">$</Text>}
      <View style={styles.field}>
      <TextInput
        style={[styles.input, tileState[verdict], { color: tileText[verdict] }]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus
        editable={!locked}
        value={text}
        // "numbers-and-punctuation" is iOS only; Android would show the letter keyboard.
        keyboardType={Platform.OS === 'android' ? 'numeric' : 'numbers-and-punctuation'}
        placeholder={tr('common.yourAnswer')}
        placeholderTextColor={verdict === 'selected' ? LAMP_INK : colors.textMuted}
        onChangeText={(t) => {
          setText(t);
          const v = parseNumber(t, comma);
          onChange({ canCheck: v !== null, correct: isTypedCorrect(exercise, t, comma) });
        }}
      />
      {locked && (
        <View pointerEvents="none" style={styles.mark}>
          <Ionicons name={verdict === 'right' ? 'checkmark-circle' : 'close-circle'} size={30} color={tileText[verdict]} />
        </View>
      )}
      </View>
      {exercise.unit && exercise.unit !== '$' && <Text variant="h2">{exercise.unit}</Text>}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  field: { flex: 1, minWidth: 0 },
  mark: { position: 'absolute', right: spacing.lg, top: 0, bottom: 0, justifyContent: 'center' },
  input: {
    ...tileBase,
    width: '100%',
    outlineWidth: 0,
    outlineColor: 'transparent', // the lit key already shows the focus
    minHeight: 72,
    borderRadius: 36,
    paddingHorizontal: spacing.xl,
    fontSize: 24,
    fontWeight: '700',
  },
}));
