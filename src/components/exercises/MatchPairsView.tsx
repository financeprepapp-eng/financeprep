import { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import type { MatchPairs } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { spacing, themed } from '@/theme';

import { pressedTile, tileBase, tileState, tileText, type TileState } from './tile';

import type { ExerciseProps } from './types';

export function MatchPairsView({ exercise, locked, onChange }: ExerciseProps<MatchPairs>) {
  const left = useMemo(() => shuffle(exercise.pairs.map((_, i) => i)), [exercise]);
  const right = useMemo(() => shuffle(exercise.pairs.map((_, i) => i)), [exercise]);
  const [selLeft, setSelLeft] = useState<number | null>(null);
  const [selRight, setSelRight] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrong, setWrong] = useState<[number, number] | null>(null);
  const mistakes = useRef(0);

  const tryMatch = (l: number | null, r: number | null) => {
    if (l === null || r === null) return;
    if (l === r) {
      const next = [...matched, l];
      setMatched(next);
      if (next.length === exercise.pairs.length) {
        onChange({ canCheck: true, correct: mistakes.current === 0 });
      }
    } else {
      mistakes.current += 1;
      setWrong([l, r]);
      setTimeout(() => setWrong(null), 600);
    }
    setSelLeft(null);
    setSelRight(null);
  };

  const cell = (side: 'l' | 'r', idx: number) => {
    const done = matched.includes(idx);
    const sel = side === 'l' ? selLeft === idx : selRight === idx;
    const isWrong = wrong && (side === 'l' ? wrong[0] === idx : wrong[1] === idx);
    const state: TileState = isWrong ? 'wrong' : done ? 'done' : sel ? 'selected' : 'idle';
    return (
      <Pressable
        accessibilityRole="button"
        key={`${side}${idx}`}
        accessibilityState={{ selected: sel, disabled: locked || done }}
        disabled={locked || done}
        onPress={() => {
          tap();
          if (side === 'l') {
            setSelLeft(idx);
            tryMatch(idx, selRight);
          } else {
            setSelRight(idx);
            tryMatch(selLeft, idx);
          }
        }}
        style={({ pressed }) => [styles.cell, tileState[state], pressed && pressedTile]}>
        <Text variant="small" color={tileText[state]} style={styles.cellText}>
          {exercise.pairs[idx][side === 'l' ? 0 : 1]}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.cols}>
      <View style={styles.col}>{left.map((i) => cell('l', i))}</View>
      <View style={styles.col}>{right.map((i) => cell('r', i))}</View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  cols: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1, gap: spacing.md },
  cell: { ...tileBase, minHeight: 68, justifyContent: 'center', padding: spacing.md },
  cellText: { textAlign: 'center', fontWeight: '600' },
}));
