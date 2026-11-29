import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ExerciseView, exerciseHint, type AnswerState } from '@/components/exercises';
import { Button, Chip, FadeIn, PopIn, ProgressBar, Screen, Text, nativeDriver, type IconName } from '@/components/ui';
import { getLesson, type Exercise } from '@/content';
import { useProgress, type Streak } from '@/store/progress';
import { colors, radius, shade, shadow, spacing } from '@/theme';

const HINT_ICON: Record<Exercise['type'], IconName> = {
  mc: 'list',
  number: 'calculator',
  match: 'swap-horizontal',
  order: 'reorder-four',
};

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
  const [combo, setCombo] = useState(0);
  const shake = useRef(new Animated.Value(0)).current;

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
    if (answer.correct) {
      doneCount.current += 1;
      setCombo((c) => c + 1);
    } else {
      firstTryWrong.current.add(exercise.id);
      setQueue((q) => [...q, exercise]);
      setCombo(0);
      shake.setValue(0);
      Animated.sequence(
        [10, -10, 7, -7, 0].map((x) =>
          Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: nativeDriver })
        )
      ).start();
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
        <Pressable accessibilityLabel="Close lesson" onPress={() => router.back()} hitSlop={12} style={styles.close}>
          <Ionicons name="close" size={24} color={colors.textMuted} />
        </Pressable>
        <View style={styles.bar}>
          <ProgressBar value={doneCount.current / total} height={16} />
        </View>
        {combo >= 2 && (
          <PopIn key={combo}>
            <View style={styles.combo}>
              <Ionicons name="flame" size={16} color={colors.streak} />
              <Text variant="caption" color={colors.streak}>
                {combo}
              </Text>
            </View>
          </PopIn>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <FadeIn key={`${exercise.id}-${pos}-head`} style={styles.head}>
          <View style={styles.hintRow}>
            <Chip
              label={exerciseHint[exercise.type]}
              icon={HINT_ICON[exercise.type]}
              color={colors.primary}
            />
            {firstTryWrong.current.has(exercise.id) && !checked && (
              <Chip label="Try again" icon="refresh" color={colors.streak} />
            )}
          </View>
          <Text variant="h2">{exercise.prompt}</Text>
        </FadeIn>
        {/* key resets local state when the same exercise comes back */}
        <Animated.View style={{ transform: [{ translateX: shake }] }}>
          <FadeIn key={`${exercise.id}-${pos}`} delay={80}>
            <ExerciseView exercise={exercise} locked={checked} onChange={setAnswer} />
          </FadeIn>
        </Animated.View>
      </ScrollView>

      {checked ? (
        <Feedback correct={answer.correct} explanation={exercise.explanation} onNext={next} />
      ) : (
        <View style={styles.footer}>
          <Button title="Check" disabled={!answer.canCheck} onPress={check} />
        </View>
      )}
    </Screen>
  );
}

const PRAISE = ['Correct!', 'Nicely done!', 'Great work!', 'Spot on!', 'Exactly right!'];

function Feedback({ correct, explanation, onNext }: { correct: boolean; explanation: string; onNext: () => void }) {
  const slide = useRef(new Animated.Value(0)).current;
  const title = useMemo(() => (correct ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'Not quite'), [correct]);
  useEffect(() => {
    Animated.spring(slide, { toValue: 1, friction: 8, tension: 70, useNativeDriver: nativeDriver }).start();
  }, [slide]);
  const fg = correct ? colors.successDark : colors.dangerDark;
  return (
    <Animated.View
      style={[
        styles.feedback,
        {
          backgroundColor: correct ? colors.successSoft : colors.dangerSoft,
          transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [240, 0] }) }],
        },
      ]}>
      <View style={styles.feedbackTitle}>
        <PopIn delay={120}>
          <View style={[styles.feedbackIcon, { backgroundColor: correct ? colors.success : colors.danger }]}>
            <Ionicons name={correct ? 'checkmark' : 'close'} size={22} color={colors.white} />
          </View>
        </PopIn>
        <Text variant="h2" color={fg}>
          {title}
        </Text>
      </View>
      <Text variant="small" color={fg}>
        {explanation}
      </Text>
      <Button title="Continue" kind={correct ? 'success' : 'danger'} onPress={onNext} />
    </Animated.View>
  );
}

function Complete({ result, title }: { result: Result; title: string }) {
  const perfect = result.score >= 1;
  return (
    <Screen style={styles.complete}>
      <View style={styles.completeBody}>
        <PopIn>
          <View style={styles.trophyHalo}>
            <View style={styles.trophy}>
              <Ionicons name={perfect ? 'ribbon' : 'trophy'} size={60} color={colors.white} />
            </View>
          </View>
        </PopIn>
        <FadeIn delay={200} style={styles.completeText}>
          <Text variant="display" style={styles.centerText}>
            {perfect ? 'Perfect lesson!' : 'Lesson complete!'}
          </Text>
          <Text color={colors.textMuted} style={styles.centerText}>
            {title}
          </Text>
        </FadeIn>
        <View style={styles.statsRow}>
          <FadeIn delay={350} style={styles.flex}>
            <Stat icon="flash" color={colors.xp} label="XP EARNED" value={`+${result.xp}`} />
          </FadeIn>
          <FadeIn delay={450} style={styles.flex}>
            <Stat icon="locate" color={colors.success} label="ACCURACY" value={`${Math.round(result.score * 100)}%`} />
          </FadeIn>
          <FadeIn delay={550} style={styles.flex}>
            <Stat icon="flame" color={colors.streak} label="STREAK" value={`${result.streak.current}`} />
          </FadeIn>
        </View>
        {result.firstToday && (
          <FadeIn delay={700}>
            <Chip
              icon="flame"
              color={colors.streak}
              label={result.streak.current === 1 ? 'Streak started!' : `${result.streak.current} days in a row!`}
            />
          </FadeIn>
        )}
      </View>
      <Button title="Continue" onPress={() => router.back()} />
    </Screen>
  );
}

function Stat({ icon, color, label, value }: { icon: keyof typeof Ionicons.glyphMap; color: string; label: string; value: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: color, borderColor: color, borderBottomColor: shade(color) }]}>
      <Text variant="caption" color={colors.white} style={styles.statLabel}>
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
  flex: { flex: 1 },
  centerText: { textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  bar: { flex: 1 },
  combo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: colors.streakSoft,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  body: { padding: spacing.xl, paddingTop: spacing.md, gap: spacing.xl },
  head: { gap: spacing.md },
  hintRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  footer: { padding: spacing.xl, paddingTop: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  feedback: {
    padding: spacing.xl,
    gap: spacing.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow(3),
  },
  feedbackTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  feedbackIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  complete: { padding: spacing.xl, justifyContent: 'space-between' },
  completeBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  completeText: { alignItems: 'center', gap: spacing.xs },
  trophyHalo: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trophy: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.gold,
    borderBottomWidth: 8,
    borderBottomColor: shade(colors.gold, 0.25),
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' },
  stat: { borderRadius: radius.lg, borderWidth: 2, borderBottomWidth: 5, overflow: 'hidden' },
  statLabel: { textAlign: 'center', paddingVertical: 4 },
  statValue: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomLeftRadius: radius.lg - 2,
    borderBottomRightRadius: radius.lg - 2,
  },
});
