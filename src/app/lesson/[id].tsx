import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExerciseView, exerciseHint, type AnswerState } from '@/components/exercises';
import { Button, ProgressBar, Screen, Text } from '@/components/ui';
import { getLesson, type Exercise } from '@/content';
import { useProgress, type Streak } from '@/store/progress';
import { colors, radius, spacing } from '@/theme';

type Result = { xp: number; score: number; streak: Streak; firstToday: boolean };

function buzz(ok: boolean) {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
}

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const found = getLesson(id);
  const completeLesson = useProgress((s) => s.completeLesson);

  // Wrong answers go back into the queue until answered right, like Duolingo.
  const [queue, setQueue] = useState<Exercise[]>(() => found?.lesson.exercises ?? []);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<AnswerState>({ canCheck: false, correct: false });
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const firstTryWrong = useRef(new Set<string>());
  const doneCount = useRef(0);

  if (!found) {
    return (
      <Screen style={styles.center}>
        <Text>Lesson not found.</Text>
        <Button title="Back" onPress={() => router.back()} />
      </Screen>
    );
  }

  const total = found.lesson.exercises.length;
  const exercise = queue[pos];

  if (result) return <Complete result={result} title={found.lesson.title} />;

  const check = () => {
    setChecked(true);
    buzz(answer.correct);
    if (answer.correct) doneCount.current += 1;
    else {
      firstTryWrong.current.add(exercise.id);
      setQueue((q) => [...q, exercise]);
    }
  };

  const next = () => {
    if (pos + 1 >= queue.length) {
      const score = (total - firstTryWrong.current.size) / total;
      const r = completeLesson(found.lesson.id, score);
      setResult({ ...r, score });
      return;
    }
    setPos(pos + 1);
    setChecked(false);
    setAnswer({ canCheck: false, correct: false });
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable accessibilityLabel="Close lesson" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <View style={styles.bar}>
          <ProgressBar value={doneCount.current / total} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Text variant="caption" color={colors.textMuted}>
          {exerciseHint[exercise.type].toUpperCase()}
          {firstTryWrong.current.has(exercise.id) && !checked ? ' · TRY AGAIN' : ''}
        </Text>
        <Text variant="h2">{exercise.prompt}</Text>
        {/* key resets local state when the same exercise comes back */}
        <ExerciseView key={`${exercise.id}-${pos}`} exercise={exercise} locked={checked} onChange={setAnswer} />
      </ScrollView>

      {checked ? (
        <View style={[styles.feedback, { backgroundColor: answer.correct ? colors.successSoft : colors.dangerSoft }]}>
          <View style={styles.feedbackTitle}>
            <Ionicons
              name={answer.correct ? 'checkmark-circle' : 'close-circle'}
              size={26}
              color={answer.correct ? colors.success : colors.danger}
            />
            <Text variant="h3" color={answer.correct ? colors.success : colors.danger}>
              {answer.correct ? 'Correct!' : 'Not quite'}
            </Text>
          </View>
          <Text variant="small">{exercise.explanation}</Text>
          <Button title="Continue" kind={answer.correct ? 'success' : 'danger'} onPress={next} />
        </View>
      ) : (
        <View style={styles.footer}>
          <Button title="Check" disabled={!answer.canCheck} onPress={check} />
        </View>
      )}
    </Screen>
  );
}

function Complete({ result, title }: { result: Result; title: string }) {
  return (
    <Screen style={styles.complete}>
      <View style={styles.completeBody}>
        <Ionicons name="trophy" size={72} color={colors.warning} />
        <Text variant="title">Lesson complete</Text>
        <Text color={colors.textMuted}>{title}</Text>
        <View style={styles.statsRow}>
          <Stat icon="flash" color={colors.xp} label="XP" value={`+${result.xp}`} />
          <Stat icon="locate" color={colors.success} label="Accuracy" value={`${Math.round(result.score * 100)}%`} />
          <Stat icon="flame" color={colors.streak} label="Streak" value={`${result.streak.current}`} />
        </View>
        {result.firstToday && (
          <Text variant="bodyBold" color={colors.streak}>
            {result.streak.current === 1 ? 'Streak started!' : `${result.streak.current} days in a row!`}
          </Text>
        )}
      </View>
      <Button title="Continue" onPress={() => router.back()} />
    </Screen>
  );
}

function Stat({ icon, color, label, value }: { icon: keyof typeof Ionicons.glyphMap; color: string; label: string; value: string }) {
  return (
    <View style={[styles.stat, { borderColor: color }]}>
      <Text variant="caption" color={color}>
        {label}
      </Text>
      <View style={styles.statValue}>
        <Ionicons name={icon} size={18} color={color} />
        <Text variant="h3" color={color}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.lg },
  bar: { flex: 1 },
  body: { padding: spacing.xl, gap: spacing.lg },
  footer: { padding: spacing.xl, borderTopWidth: 1, borderTopColor: colors.border },
  feedback: { padding: spacing.xl, gap: spacing.md },
  feedbackTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  complete: { padding: spacing.xl, justifyContent: 'space-between' },
  completeBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  stat: { minWidth: 92, alignItems: 'center', gap: 4, padding: spacing.md, borderRadius: radius.md, borderWidth: 2 },
  statValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
