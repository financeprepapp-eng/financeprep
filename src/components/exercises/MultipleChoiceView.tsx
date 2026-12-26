import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text, tap, usePop } from '@/components/ui';
import type { MultipleChoice } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { colors, spacing, themed } from '@/theme';

import { pressedTile, tileBase, tileState, tileText, type TileState } from './tile';
import type { ExerciseProps } from './types';

const LETTERS = 'ABCDEFGH';

export function MultipleChoiceView({ exercise, locked, onChange }: ExerciseProps<MultipleChoice>) {
  const [picked, setPicked] = useState<number | null>(null);
  // Show the options in a fresh random order each time, so the right answer is not always in the same place.
  // `picked` and `answer` stay indices into exercise.options; only the display order changes.
  const order = useMemo(() => shuffle(exercise.options.map((_, i) => i)), [exercise]);

  return (
    <View style={styles.list}>
      {order.map((i, pos) => {
        const opt = exercise.options[i];
        const selected = picked === i;
        const state: TileState =
          locked && i === exercise.answer ? 'right' : locked && selected ? 'wrong' : selected ? 'selected' : 'idle';
        const badgeColor =
          state === 'idle' ? colors.textMuted : state === 'selected' ? colors.primary : state === 'right' ? colors.success : colors.danger;
        return (
          <AnimatedTile key={i} index={pos} state={state}>
          <Pressable
            disabled={locked}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => {
              tap();
              setPicked(i);
              onChange({ canCheck: true, correct: i === exercise.answer });
            }}
            style={({ pressed }) => [styles.option, tileState[state], pressed && pressedTile]}>
            <View style={[styles.badge, { borderColor: state === 'idle' ? colors.border : badgeColor, backgroundColor: state === 'idle' ? colors.surface : badgeColor }]}>
              {state === 'right' || state === 'wrong' ? (
                <Ionicons name={state === 'right' ? 'checkmark' : 'close'} size={16} color={colors.white} />
              ) : (
                <Text variant="caption" color={state === 'idle' ? colors.textMuted : colors.white}>
                  {LETTERS[pos]}
                </Text>
              )}
            </View>
            <Text style={styles.text} color={tileText[state]}>
              {opt}
            </Text>
          </Pressable>
          </AnimatedTile>
        );
      })}
    </View>
  );
}

/** Cascades tiles in on mount and pops a tile when it gets selected or revealed as right. */
export function AnimatedTile({ index, state, children }: { index: number; state: TileState; children: ReactNode }) {
  const { style: popStyle, pop } = usePop();
  useEffect(() => {
    if (state === 'right' || state === 'selected') pop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <Animated.View
      entering={FadeInDown.delay(60 + index * 55).springify().damping(16)}
      style={popStyle}>
      {children}
    </Animated.View>
  );
}

const styles = themed(() => StyleSheet.create({
  list: { gap: spacing.md },
  option: { ...tileBase, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
}));
