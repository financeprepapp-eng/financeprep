import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Reanimated, {
  FadeInRight,
  useAnimatedStyle,
  useReducedMotion as useReducedMotionUI,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Glass } from '@/components/Glass';
import { Confetti, CountUp, GlowPulse, SparkleBurst } from '@/components/effects';
import { ExerciseView, exerciseHint, type AnswerState } from '@/components/exercises';
import { Button, Chip, FadeIn, PopIn, ProgressBar, Screen, Text, nativeDriver, type IconName } from '@/components/ui';
import { OFFER, sprintMode, testBuild } from '@/config/offer';
import { finishesUnit, getLesson, type Exercise, type Lesson } from '@/content';
import { adaptLesson, needsFullLesson } from '@/content/backgrounds';
import { useLocale, useT, type Locale, type MessageKey } from '@/i18n';
import { dayKey } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { useReducedMotion } from '@/lib/motion';
import { usePremium } from '@/lib/premium';
import { purchasesAvailable } from '@/lib/purchases';
import { playSound, preloadSounds, useSoundOnMount } from '@/lib/sounds';
import { lessonLocked } from '@/lib/sprint';
import { STREAK_MILESTONES, dueMistakes, lessonOf, useProgress, type Mistakes, type Streak } from '@/store/progress';
import { colors, ink, radius, shade, shadow, spacing, themed } from '@/theme';

const HINT_ICON: Record<Exercise['type'], IconName> = {
  mc: 'list',
  number: 'calculator',
  match: 'swap-horizontal',
  order: 'reorder-four',
};

type Result = { xp: number; score: number; streak: Streak; firstToday: boolean; unitDone: boolean };

/** Id of the daily review session: the missed exercises that are due today. */
const REVIEW = 'review';

function reviewLesson(mistakes: Mistakes, locale: Locale, title: string): Lesson {
  const exercises = dueMistakes(mistakes, dayKey())
    .map((id) => getLesson(lessonOf(id), locale)?.lesson.exercises.find((e) => e.id === id))
    .filter((e): e is Exercise => !!e);
  return { id: REVIEW, title, exercises };
}

/** Result feedback: sound plus the system success/error haptic, used only for its documented meaning. */
function buzz(ok: boolean) {
  playSound(ok ? 'correct' : 'wrong');
  if (ok) haptics.success();
  else haptics.error();
}

export default function LessonScreen() {
  const { id, onboarding } = useLocalSearchParams<{ id: string; onboarding?: string }>();
  const t = useT();
  const locale = useLocale();
  const isReview = id === REVIEW;
  // The review set is fixed when the session opens, so answering does not reshuffle it.
  const [found] = useState(() =>
    isReview ? { lesson: reviewLesson(useProgress.getState().mistakes, locale, t('lesson.reviewTitle')) } : getLesson(id, locale)
  );
  const completeLesson = useProgress((s) => s.completeLesson);
  const completeReview = useProgress((s) => s.completeReview);
  const recordAnswer = useProgress((s) => s.recordAnswer);
  const completedCount = useProgress((s) => Object.keys(s.completed).length);
  const alreadyDone = useProgress((s) => !!s.completed[id]);
  const premium = usePremium();

  // Sprint offer: free users get OFFER.freeLessons lessons. The first lesson in onboarding
  // and the review queue are always free.
  // `onboarding` from the link only changes where the lesson returns to, never what is unlocked.
  const blocked = lessonLocked({
    sprintMode,
    openForTesters: testBuild && !purchasesAvailable,
    isReview,
    alreadyDone,
    premiumLoading: premium.loading,
    premiumActive: premium.active,
    completedCount,
    freeLessons: OFFER.freeLessons,
  });
  useEffect(() => {
    if (blocked) router.replace({ pathname: '/paywall', params: { from: 'limit' } });
  }, [blocked]);
  useEffect(() => preloadSounds('correct', 'wrong', 'lessonComplete'), []);

  // Shorter for people who know the topic from their career. A finished lesson replays in full.
  const [adapted] = useState(() => {
    if (!found) return null;
    const s = useProgress.getState();
    return adaptLesson(found.lesson, isReview || alreadyDone ? null : s.plan.background, s.diagnostic?.weak);
  });
  // Too many misses in a shortened lesson bring the left-out exercises back.
  const [extendedAt, setExtendedAt] = useState<number | null>(null);
  const full = extendedAt !== null;

  // Wrong answers go back into the queue until answered right, like Duolingo.
  const [queue, setQueue] = useState<Exercise[]>(() => adapted?.exercises ?? []);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<AnswerState>({ canCheck: false, correct: false });
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const firstTryWrong = useRef(new Set<string>());
  const doneCount = useRef(0);
  const [combo, setCombo] = useState(0);
  const [flash, setFlash] = useState<{ n: number; ok: boolean }>({ n: 0, ok: true });
  const shake = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();

  if (isReview && found && found.lesson.exercises.length === 0) {
    return (
      <Screen area="lesson" style={styles.center}>
        <Text>{t('lesson.reviewEmpty')}</Text>
        <Button title={t('common.back')} onPress={() => router.back()} />
      </Screen>
    );
  }

  if (!found || !adapted || blocked) {
    return (
      <Screen area="lesson" style={styles.center}>
        <Text>{t('lesson.notFound')}</Text>
        <Button title={t('common.back')} onPress={() => router.back()} />
      </Screen>
    );
  }

  const total = adapted.exercises.length + (full ? adapted.rest.length : 0);
  const exercise = queue[pos];

  if (result) return <Complete result={result} title={found.lesson.title} onboarding={onboarding === '1'} />;

  const check = () => {
    setChecked(true);
    buzz(answer.correct);
    setFlash((f) => ({ n: f.n + 1, ok: answer.correct }));
    // Feed the mistake queue. A right answer only counts if it was right the first time.
    if (!answer.correct) recordAnswer(exercise.id, lessonOf(exercise.id), false);
    else if (!firstTryWrong.current.has(exercise.id)) recordAnswer(exercise.id, lessonOf(exercise.id), true);
    if (answer.correct) {
      doneCount.current += 1;
      setCombo((c) => c + 1);
    } else {
      firstTryWrong.current.add(exercise.id);
      const extend = !full && needsFullLesson(adapted, firstTryWrong.current);
      if (extend) setExtendedAt(pos);
      setQueue((q) => [...q, ...(extend ? adapted.rest : []), exercise]);
      setCombo(0);
      shake.setValue(0);
      if (!reduced) Animated.sequence(
        [10, -10, 7, -7, 0].map((x) =>
          Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: nativeDriver })
        )
      ).start();
    }
  };

  const next = () => {
    if (pos + 1 >= queue.length) {
      const score = (total - firstTryWrong.current.size) / total;
      // Read before saving: only the first time a unit is completed counts.
      const unitDone = !isReview && finishesUnit(found.lesson.id, (l) => !!useProgress.getState().completed[l]);
      const r = isReview ? completeReview(score) : completeLesson(found.lesson.id, score);
      setResult({ ...r, score, unitDone });
      return;
    }
    setPos(pos + 1);
    setChecked(false);
    setAnswer({ canCheck: false, correct: false });
  };

  return (
    <Screen area="lesson">
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('lesson.close')}
          onPress={() => (onboarding === '1' ? router.replace('/learn') : router.back())} hitSlop={12} style={styles.close}>
          <Ionicons name="close" size={24} color={colors.textMuted} />
        </Pressable>
        <View style={styles.bar}>
          <ProgressBar value={doneCount.current / total} height={16} />
        </View>
        {combo >= 2 && (
          <PopIn key={combo}>
            <View style={styles.combo}>
              <Ionicons name="flame" size={16} color={colors.streak} />
              <Text variant="caption" color={ink(colors.streak)}>
                {combo}
              </Text>
            </View>
          </PopIn>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <Reanimated.View key={`${exercise.id}-${pos}-head`} entering={FadeInRight.duration(300)} style={styles.head}>
          <View style={styles.hintRow}>
            <Chip
              label={t(exerciseHint[exercise.type])}
              icon={HINT_ICON[exercise.type]}
              color={colors.primary}
            />
            {adapted.kind === 'review' && !full && <Chip label={t('lesson.quickCheck')} icon="flash" color={colors.xp} />}
            {firstTryWrong.current.has(exercise.id) && !checked && (
              <Chip label={t('lesson.tryAgain')} icon="refresh" color={colors.streak} />
            )}
          </View>
          <Text variant="h2">{exercise.prompt}</Text>
        </Reanimated.View>
        {/* key resets local state when the same exercise comes back */}
        <Animated.View style={{ transform: [{ translateX: shake }] }}>
          <Reanimated.View key={`${exercise.id}-${pos}`} entering={FadeInRight.delay(70).duration(320)}>
            <ExerciseView exercise={exercise} locked={checked} onChange={setAnswer} />
          </Reanimated.View>
        </Animated.View>
      </ScrollView>

      <Flash n={flash.n} ok={flash.ok} />
      {checked ? (
        <Feedback correct={answer.correct} explanation={exercise.explanation} note={extendedAt === pos ? t('lesson.fullAgain') : undefined} onNext={next} />
      ) : (
        <View style={styles.footer}>
          <Button title={t('lesson.check')} disabled={!answer.canCheck} onPress={check} />
        </View>
      )}
    </Screen>
  );
}

/** Brief full-screen wash in green or red when an answer is checked. Skipped with reduce motion. */
function Flash({ n, ok }: { n: number; ok: boolean }) {
  const o = useSharedValue(0);
  const reduced = useReducedMotionUI();
  useEffect(() => {
    if (!n || reduced) return;
    o.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 520 }));
  }, [n, reduced, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value * 0.16 }));
  return (
    <Reanimated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: ok ? colors.success : colors.danger }, style]}
    />
  );
}

const PRAISE: MessageKey[] = ['lesson.praise1', 'lesson.praise2', 'lesson.praise3', 'lesson.praise4', 'lesson.praise5'];

function Feedback({ correct, explanation, note, onNext }: { correct: boolean; explanation: string; note?: string; onNext: () => void }) {
  const t = useT();
  const slide = useRef(new Animated.Value(0)).current;
  const titleKey = useMemo(() => (correct ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'lesson.notQuite'), [correct]);
  const title = t(titleKey);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) slide.setValue(1);
    else Animated.spring(slide, { toValue: 1, friction: 8, tension: 70, useNativeDriver: nativeDriver }).start();
  }, [slide, reduced]);
  const fg = correct ? colors.successDark : colors.dangerDark;
  return (
    <Animated.View
      style={[
        styles.feedback,
        { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [240, 0] }) }] },
      ]}>
      <Glass
        style={styles.feedbackInner}
        fallback={correct ? colors.successSoft : colors.dangerSoft}
        tint={correct ? colors.successSoft : colors.dangerSoft}>
        <View style={styles.feedbackTitle}>
          <SparkleBurst play={correct}>
            <PopIn delay={120}>
              <View style={[styles.feedbackIcon, { backgroundColor: correct ? colors.success : colors.danger }]}>
                <Ionicons name={correct ? 'checkmark' : 'close'} size={22} color={colors.white} />
              </View>
            </PopIn>
          </SparkleBurst>
          <Text variant="h2" color={fg}>
            {title}
          </Text>
        </View>
        <Text variant="small" color={fg}>
          {explanation}
        </Text>
        {note && (
          <Text variant="bodyBold" color={fg}>
            {note}
          </Text>
        )}
        <Button title={t('common.continue')} kind={correct ? 'success' : 'danger'} onPress={onNext} />
      </Glass>
    </Animated.View>
  );
}

function Complete({ result, title, onboarding }: { result: Result; title: string; onboarding: boolean }) {
  const t = useT();
  // After the first lesson in onboarding: streak, reminder, then account (guests) and the paywall.
  const done = () => {
    // The first lesson of the day continues with the streak celebration.
    if (result.firstToday) {
      const scene = STREAK_MILESTONES.includes(result.streak.current) ? 'milestone' : 'plus';
      router.replace({ pathname: '/streak', params: { scene, ...(onboarding && { next: 'reminder', xp: String(result.xp) }) } });
      return;
    }
    if (!onboarding) return router.back();
    router.replace({ pathname: '/reminder', params: { xp: String(result.xp) } });
  };
  const perfect = result.score >= 1;
  useSoundOnMount(result.unitDone ? 'levelUp' : 'lessonComplete');
  useEffect(() => {
    haptics.success();
  }, []);
  return (
    <Screen area="lesson" glow style={styles.complete}>
      <Confetti count={perfect ? 48 : 30} />
      <View style={styles.completeBody}>
        <PopIn>
          <GlowPulse color={colors.gold} size={190}>
            <View style={styles.trophyHalo}>
              <View style={styles.trophy}>
                <Ionicons name={perfect ? 'ribbon' : 'trophy'} size={60} color={colors.white} />
              </View>
            </View>
          </GlowPulse>
        </PopIn>
        <FadeIn delay={200} style={styles.completeText}>
          <Text variant="display" style={styles.centerText}>
            {perfect ? t('lesson.perfect') : t('lesson.complete')}
          </Text>
          <Text color={colors.textMuted} style={styles.centerText}>
            {title}
          </Text>
        </FadeIn>
        <View style={styles.statsRow}>
          <FadeIn delay={350} style={styles.flex}>
            <Stat icon="flash" color={colors.xp} label={t('lesson.xpEarned')} value={result.xp} prefix="+" delay={450} />
          </FadeIn>
          <FadeIn delay={450} style={styles.flex}>
            <Stat icon="locate" color={colors.success} label={t('lesson.accuracy')} value={Math.round(result.score * 100)} suffix="%" delay={550} />
          </FadeIn>
          <FadeIn delay={550} style={styles.flex}>
            <Stat icon="flame" color={colors.streak} label={t('lesson.streak')} value={result.streak.current} delay={650} />
          </FadeIn>
        </View>
        {result.firstToday && (
          <FadeIn delay={700}>
            <Chip
              icon="flame"
              color={colors.streak}
              label={result.streak.current === 1 ? t('lesson.streakStarted') : t('lesson.daysInRow', { n: result.streak.current })}
            />
          </FadeIn>
        )}
      </View>
      <Button title={t('common.continue')} onPress={done} />
    </Screen>
  );
}

function Stat({
  icon,
  color,
  label,
  value,
  prefix,
  suffix,
  delay,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
}) {
  return (
    <View style={[styles.stat, { backgroundColor: color, borderColor: color }]}>
      <Text variant="caption" color={colors.white} style={styles.statLabel}>
        {label}
      </Text>
      <View style={styles.statValue}>
        <Ionicons name={icon} size={18} color={color} />
        <CountUp
          value={value}
          prefix={prefix}
          suffix={suffix}
          delay={delay}
          render={(text) => (
            <Text variant="h3" color={color}>
              {text}
            </Text>
          )}
        />
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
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
  footer: { padding: spacing.xl, paddingTop: spacing.lg },
  feedback: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    ...shadow(3),
  },
  feedbackInner: {
    padding: spacing.xl,
    gap: spacing.md,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    overflow: 'hidden',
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: { flexDirection: 'row', gap: spacing.md, alignSelf: 'stretch' },
  stat: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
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
}));
