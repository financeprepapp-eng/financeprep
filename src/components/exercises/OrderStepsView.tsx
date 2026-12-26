import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { OrderSteps } from '@/content';
import { useT } from '@/i18n';
import { shuffle } from '@/lib/shuffle';
import { LAMP, LAMP_INK, colors, radius, skin, spacing, themed } from '@/theme';

import { Key } from './Key';
import { tileText, type TileState } from './tile';
import type { ExerciseProps } from './types';

export function OrderStepsView({ exercise, locked, onChange, onReveal }: ExerciseProps<OrderSteps>) {
  const t = useT();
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
            {t('lesson.orderEmpty')}
          </Text>
        )}
        {placed.map((idx, pos) => {
          const state: TileState = !locked ? 'selected' : idx === pos ? 'right' : 'wrong';
          return (
            <Key
              key={idx}
              state={state}
              disabled={locked}
              a11yState={{ disabled: locked }}
              onPress={() => update(placed.filter((x) => x !== idx))}
              style={styles.step}>
              <View style={styles.num}>
                <Text variant="caption" color={LAMP} maxFontSizeMultiplier={1.2}>
                  {pos + 1}
                </Text>
              </View>
              <Text variant="small" style={styles.stepText} color={tileText[state]}>
                {exercise.steps[idx]}
              </Text>
              {locked && <Ionicons name={state === 'right' ? 'checkmark-circle' : 'close-circle'} size={20} color={tileText[state]} />}
            </Key>
          );
        })}
      </View>
      <View style={styles.bank}>
        {bank
          .filter((i) => !placed.includes(i))
          .map((idx) => (
            <Key
              key={idx}
              state="idle"
              disabled={locked}
              a11yState={{ disabled: locked }}
              onPress={() => update([...placed, idx])}
              style={styles.step}>
              <Ionicons name="add" size={20} color={colors.textMuted} />
              <Text variant="small" style={styles.stepText}>
                {exercise.steps[idx]}
              </Text>
            </Key>
          ))}
      </View>
      {locked && !placed.every((v, i) => v === i) && (
        <View
          style={styles.solution}
          onLayout={(e) => onReveal?.(e.nativeEvent.layout.y, e.nativeEvent.layout.y + e.nativeEvent.layout.height)}>
          <Text variant="bodyBold" color={colors.successDark}>
            {t('lesson.orderSolution')}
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
  wrap: { gap: spacing.lg },
  // The panel the keys are set into, one after the other.
  answer: {
    minHeight: 84,
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 3,
    borderColor: skin.wood,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
  },
  empty: { textAlign: 'center', paddingHorizontal: spacing.md },
  bank: { gap: spacing.sm },
  step: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  num: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: LAMP_INK },
  stepText: { flex: 1, fontWeight: '600' },
  solution: { gap: 4, padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.success, backgroundColor: colors.successSoft },
}));
