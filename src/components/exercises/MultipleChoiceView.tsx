import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Text, usePop } from '@/components/ui';
import type { MultipleChoice } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { LAMP, LAMP_INK, colors, spacing, themed } from '@/theme';

import { Key } from './Key';
import { tileText, type TileState } from './tile';
import type { ExerciseProps } from './types';

const LETTERS = 'ABCDEFGH';

export function MultipleChoiceView({ exercise, locked, onChange, onReveal }: ExerciseProps<MultipleChoice>) {
  const [picked, setPicked] = useState<number | null>(null);
  // Show the options in a fresh random order each time, so the right answer is not always in the same place.
  // `picked` and `answer` stay indices into exercise.options; only the display order changes.
  const order = useMemo(() => shuffle(exercise.options.map((_, i) => i)), [exercise]);

  const answerAt = useRef<[number, number] | null>(null);
  useEffect(() => {
    if (locked && picked !== exercise.answer && answerAt.current) onReveal?.(...answerAt.current);
    // Only when the answer is revealed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locked]);
  const { fontScale } = useWindowDimensions();
  const grid = fontScale <= 1.3 && exercise.options.length % 2 === 0 && exercise.options.every(isShort);

  return (
    <View style={grid ? styles.grid : styles.list}>
      {order.map((i, pos) => {
        const opt = exercise.options[i];
        const selected = picked === i;
        const state: TileState =
          locked && i === exercise.answer ? 'right' : locked && selected ? 'wrong' : selected ? 'selected' : 'idle';
        const mark = state === 'right' ? 'checkmark-circle' : state === 'wrong' ? 'close-circle' : null;
        return (
          <AnimatedTile key={i} index={pos} state={state} style={grid && styles.cell} onLayout={(e) => {
            if (i === exercise.answer) answerAt.current = [e.nativeEvent.layout.y, e.nativeEvent.layout.y + e.nativeEvent.layout.height];
          }}>
            <Key
              state={state}
              disabled={locked}
              role="radio"
              a11yState={{ selected }}
              onPress={() => {
                setPicked(i);
                onChange({ canCheck: true, correct: i === exercise.answer });
              }}
              style={grid ? styles.gridKey : styles.option}>
              {grid ? (
                mark && <Ionicons name={mark} size={22} color={tileText[state]} />
              ) : (
                <View style={[styles.badge, state === 'selected' && styles.badgeOn]}>
                  {mark ? (
                    <Ionicons name={mark} size={28} color={tileText[state]} />
                  ) : (
                    <Text variant="bodyBold" color={state === 'selected' ? LAMP : colors.textMuted} maxFontSizeMultiplier={1.2} style={styles.letter}>
                      {LETTERS[pos]}
                    </Text>
                  )}
                </View>
              )}
              <Text variant={grid ? 'h3' : 'body'} style={grid ? styles.gridText : styles.text} color={tileText[state]}>
                {opt}
              </Text>
            </Key>
          </AnimatedTile>
        );
      })}
    </View>
  );
}

/** Short enough for two keys side by side on a small phone. */
const isShort = (s: string) => s.length <= 16 && s.split(/\s+/).every((w) => w.length <= 10);

/** Cascades tiles in on mount and pops a tile when it gets selected or revealed as right. */
export function AnimatedTile({ index, state, style, onLayout, children }: { index: number; state: TileState; style?: StyleProp<ViewStyle>; onLayout?: (e: LayoutChangeEvent) => void; children: ReactNode }) {
  const { style: popStyle, pop } = usePop();
  useEffect(() => {
    if (state === 'right' || state === 'selected') pop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
  return (
    <Animated.View
      onLayout={onLayout}
      entering={FadeInDown.delay(60 + index * 55).springify().damping(16)}
      style={[style, popStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = themed(() => StyleSheet.create({
  list: { gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: spacing.md },
  cell: { width: '48.2%' },
  gridKey: { flexGrow: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: 38 },
  gridText: { flexShrink: 1, textAlign: 'center' },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.md },
  badge: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  badgeOn: { backgroundColor: LAMP_INK },
  letter: { fontSize: 15, lineHeight: 20 },
  text: { flex: 1 },
}));
