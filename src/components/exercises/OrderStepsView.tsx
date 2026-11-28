import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import type { OrderSteps } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { colors, radius, spacing } from '@/theme';

import type { ExerciseProps } from './types';

export function OrderStepsView({ exercise, locked, onChange }: ExerciseProps<OrderSteps>) {
  const bank = useMemo(() => shuffle(exercise.steps.map((_, i) => i)), [exercise]);
  const [placed, setPlaced] = useState<number[]>([]);

  const update = (next: number[]) => {
    setPlaced(next);
    onChange({
      canCheck: next.length === exercise.steps.length,
      correct: next.every((v, i) => v === i),
    });
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.answer}>
        {placed.length === 0 && (
          <Text variant="small" color={colors.textMuted}>
            Tap the steps in the right order
          </Text>
        )}
        {placed.map((idx, pos) => {
          const right = locked && idx === pos;
          const wrong = locked && idx !== pos;
          return (
            <Pressable
              key={idx}
              disabled={locked}
              onPress={() => {
                tap();
                update(placed.filter((x) => x !== idx));
              }}
              style={[styles.step, right && styles.right, wrong && styles.wrong]}>
              <Text variant="caption" color={colors.textMuted}>
                {pos + 1}
              </Text>
              <Text variant="small" style={styles.stepText}>
                {exercise.steps[idx]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.bank}>
        {bank
          .filter((i) => !placed.includes(i))
          .map((idx) => (
            <Pressable
              key={idx}
              disabled={locked}
              onPress={() => {
                tap();
                update([...placed, idx]);
              }}
              style={styles.step}>
              <Text variant="small" style={styles.stepText}>
                {exercise.steps[idx]}
              </Text>
            </Pressable>
          ))}
      </View>
      {locked && !placed.every((v, i) => v === i) && (
        <View style={styles.solution}>
          <Text variant="caption" color={colors.textMuted}>
            Correct order
          </Text>
          {exercise.steps.map((s, i) => (
            <Text key={i} variant="small">
              {i + 1}. {s}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.xl },
  answer: {
    minHeight: 120,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  bank: { gap: spacing.sm },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  stepText: { flex: 1 },
  right: { borderColor: colors.success, backgroundColor: colors.successSoft },
  wrong: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  solution: { gap: 4 },
});
