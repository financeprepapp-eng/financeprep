import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import type { MultipleChoice } from '@/content';
import { colors, radius, spacing } from '@/theme';

import type { ExerciseProps } from './types';

export function MultipleChoiceView({ exercise, locked, onChange }: ExerciseProps<MultipleChoice>) {
  const [picked, setPicked] = useState<number | null>(null);

  return (
    <View style={styles.list}>
      {exercise.options.map((opt, i) => {
        const selected = picked === i;
        const showRight = locked && i === exercise.answer;
        const showWrong = locked && selected && i !== exercise.answer;
        return (
          <Pressable
            key={i}
            disabled={locked}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              tap();
              setPicked(i);
              onChange({ canCheck: true, correct: i === exercise.answer });
            }}
            style={[
              styles.option,
              selected && styles.selected,
              showRight && styles.right,
              showWrong && styles.wrong,
            ]}>
            <Text>{opt}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  option: {
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  right: { borderColor: colors.success, backgroundColor: colors.successSoft },
  wrong: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
});
