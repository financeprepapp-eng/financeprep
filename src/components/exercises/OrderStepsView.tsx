import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import type { OrderSteps } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { colors, radius, spacing, themed } from '@/theme';

import { pressedTile, tileBase, tileState, tileText } from './tile';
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
          <Text variant="small" color={colors.textMuted} style={styles.empty}>
            Tap the steps in the right order
          </Text>
        )}
        {placed.map((idx, pos) => {
          const right = locked && idx === pos;
          const wrong = locked && idx !== pos;
          return (
            <Pressable
              key={idx}
              accessibilityRole="button"
              accessibilityState={{ disabled: locked }}
              disabled={locked}
              onPress={() => {
                tap();
                update(placed.filter((x) => x !== idx));
              }}
              style={({ pressed }) => [styles.step, tileState[right ? 'right' : wrong ? 'wrong' : 'selected'], pressed && pressedTile]}>
              <View style={[styles.num, { backgroundColor: right ? colors.success : wrong ? colors.danger : colors.primary }]}>
                <Text variant="caption" color={colors.white}>
                  {pos + 1}
                </Text>
              </View>
              <Text variant="small" style={styles.stepText} color={tileText[right ? 'right' : wrong ? 'wrong' : 'selected']}>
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
              accessibilityRole="button"
              accessibilityState={{ disabled: locked }}
              disabled={locked}
              onPress={() => {
                tap();
                update([...placed, idx]);
              }}
              style={({ pressed }) => [styles.step, pressed && pressedTile]}>
              <Ionicons name="add-circle-outline" size={20} color={colors.textSubtle} />
              <Text variant="small" style={styles.stepText}>
                {exercise.steps[idx]}
              </Text>
            </Pressable>
          ))}
      </View>
      {locked && !placed.every((v, i) => v === i) && (
        <View style={styles.solution}>
          <Text variant="overline" color={colors.successDark}>
            CORRECT ORDER
          </Text>
          {exercise.steps.map((s, i) => (
            <Text key={i} variant="small" color={colors.successDark}>
              {i + 1}. {s}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { gap: spacing.xl },
  answer: {
    minHeight: 120,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
  },
  empty: { textAlign: 'center' },
  bank: { gap: spacing.sm },
  step: { ...tileBase, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, fontWeight: '600' },
  solution: { gap: 4, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.successSoft },
}));
