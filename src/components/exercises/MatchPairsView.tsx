import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import type { MatchPairs } from '@/content';
import { shuffle } from '@/lib/shuffle';
import { colors, spacing, themed } from '@/theme';

import { Key } from './Key';
import { tileText, type TileState } from './tile';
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
      <Key
        key={`${side}${idx}`}
        state={state}
        disabled={locked || done}
        a11yState={{ selected: sel, disabled: locked || done }}
        onPress={() => {
          if (side === 'l') {
            setSelLeft(idx);
            tryMatch(idx, selRight);
          } else {
            setSelRight(idx);
            tryMatch(selLeft, idx);
          }
        }}
        style={styles.cell}>
        {(done || isWrong) && (
          <View style={[styles.mark, { backgroundColor: isWrong ? colors.danger : colors.success }]}>
            <Ionicons name={isWrong ? 'close' : 'checkmark'} size={15} color={colors.white} />
          </View>
        )}
        <Text variant="small" color={tileText[state]} style={[styles.cellText, fit(exercise.pairs[idx][side === 'l' ? 0 : 1])]}>
          {exercise.pairs[idx][side === 'l' ? 0 : 1]}
        </Text>
      </Key>
    );
  };

  return (
    <View style={styles.cols}>
      <View style={styles.col}>{left.map((i) => cell('l', i))}</View>
      <View style={styles.col}>{right.map((i) => cell('r', i))}</View>
    </View>
  );
}

/** Long single words (common in German) get smaller, so they stay on the key in one piece. */
function fit(text: string) {
  const longest = Math.max(...text.split(/[\s-]+/).map((w) => w.length));
  return longest > 18 ? { fontSize: Math.max(11.5, (15 * 18) / longest) } : null;
}

const styles = themed(() => StyleSheet.create({
  cols: { flexDirection: 'row', gap: spacing.md },
  col: { flex: 1, gap: spacing.sm + 2 },
  cell: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  // On the corner, so the text does not move when a pair is found.
  mark: { position: 'absolute', top: -7, right: -5, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  cellText: { flexShrink: 1, textAlign: 'center', fontWeight: '600' },
}));
