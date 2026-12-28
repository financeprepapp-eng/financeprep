import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import Reanimated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Confetti, CountUp, SparkleBurst } from '@/components/effects';
import { ExerciseView, exerciseHint, type AnswerState } from '@/components/exercises';
import { Crew, Desk, useSkyPhase, type CrewPose } from '@/components/tower';
import { Cabin } from '@/components/tower/Cabin';
import { FloorDone, UnitDone } from '@/components/tower/LessonDone';
import { floorOf } from '@/components/tower/floorOf';
import { Button, Chip, FadeIn, PopIn, Screen, Text, nativeDriver, type IconName } from '@/components/ui';
import { OFFER, sprintMode, testBuild } from '@/config/offer';
import { finishesUnit, getLesson, type Exercise, type Lesson } from '@/content';
import { adaptLesson, needsFullLesson } from '@/content/backgrounds';
import { useLocale, useT, type Locale, type MessageKey } from '@/i18n';
import { dayKey } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { goBack, replaceAll } from '@/lib/nav';
import { useReducedMotion } from '@/lib/motion';
import { usePremium } from '@/lib/premium';
import { purchasesAvailable } from '@/lib/purchases';
import { playSound, preloadSounds, useSoundOnMount } from '@/lib/sounds';
import { lessonLocked } from '@/lib/sprint';
import { STREAK_MILESTONES, dueMistakes, lessonOf, useProgress, type Mistakes, type Streak } from '@/store/progress';
import { DISPLAY_BG, DISPLAY_INK, LAMP_INK, LAMP_ROOM, SKY, colors, crewFor, onColor, radius, skin, spacing, themed } from '@/theme';

const HINT_ICON: Record<Exercise['type'], IconName> = {
  mc: 'list',
  number: 'calculator',
  match: 'swap-horizontal',
  order: 'reorder-four',
};

type Result = { xp: number; score: number; streak: Streak; firstToday: boolean; freezeEarned: boolean; unitDone: boolean };

/** Id of the daily review session: the missed exercises that are due today. */
const REVIEW = 'review';

function reviewLesson(mistakes: Mistakes, locale: Locale, title: string): Lesson {
  const exercises = dueMistakes(mistakes, dayKey())
    .map((id) => getLesson(lessonOf(id), locale)?.lesson.exercises.find((e) => e.id === id))
    .filter((e): e is Exercise => !!e);
  return { id: REVIEW, title, exercises };
}

/** The crew member of this floor, the same one as in the tower. Bix looks after everything else. */
const crewOf = (lessonId: string) => crewFor(floorOf(lessonId) ?? 0);

/** True while the on-screen keyboard is up. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const will = Platform.OS === 'ios';
    const show = Keyboard.addListener(will ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener(will ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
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
  const [doneCount, setDoneCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [shake] = useState(() => new Animated.Value(0));
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const keyboard = useKeyboardOpen();
  const [crew] = useState(() => crewOf(id));
  const scroll = useRef<ScrollViewInstance>(null);
  const place = useRef({ view: 0, exercise: 0 });
  // After a miss the panel can cover the right answer, so bring it into view.
  const reveal = (top: number, bottom: number) => {
    setTimeout(() => {
      const { view, exercise: from } = place.current;
      scroll.current?.scrollTo({ y: Math.max(0, Math.min(from + top - 8, from + bottom + 16 - view)), animated: !reduced });
    }, 350);
  };
  // The picture gives way first: short screens and large text get a lower cabin, then only the bar.
  const room = (height - insets.top - insets.bottom) / Math.max(1, fontScale);
  const windowHeight = room >= 730 ? 118 : room >= 640 ? 92 : room >= 560 ? 66 : 0;

  if (isReview && found && found.lesson.exercises.length === 0) {
    return (
      <EmptyRoom crew="bix" text={t('lesson.reviewEmpty')} />
    );
  }

  // On the way to the paywall.
  if (blocked) return <Screen area="lesson">{null}</Screen>;
  if (!found || !adapted) return <EmptyRoom crew="ava" text={t('lesson.notFound')} />;

  const total = adapted.exercises.length + (full ? adapted.rest.length : 0);
  const exercise = queue[pos];

  if (result) return <Complete result={result} lessonId={id} title={found.lesson.title} onboarding={onboarding === '1'} />;

  const check = () => {
    setChecked(true);
    Keyboard.dismiss();
    buzz(answer.correct);
    // Feed the mistake queue. A right answer only counts if it was right the first time.
    if (!answer.correct) recordAnswer(exercise.id, lessonOf(exercise.id), false);
    else if (!firstTryWrong.current.has(exercise.id)) recordAnswer(exercise.id, lessonOf(exercise.id), true);
    if (answer.correct) {
      setDoneCount((n) => n + 1);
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
    scroll.current?.scrollTo({ y: 0, animated: false });
    setChecked(false);
    setAnswer({ canCheck: false, correct: false });
  };

  return (
    <Screen area="lesson" edges={['left', 'right']}>
      <StatusBar style={onColor(skin.wood) === '#FFFFFF' ? 'light' : 'dark'} />
      <Cabin
        windowHeight={windowHeight}
        open={!keyboard}
        top={insets.top}
        done={doneCount}
        total={total}
        crew={crew}
        mood={!checked ? 'happy' : answer.correct ? 'party' : 'think'}
        shake={shake}
        closeLabel={t('lesson.close')}
        onClose={() => (onboarding === '1' ? replaceAll('/learn') : goBack())}>
        {combo >= 2 && (
          <PopIn key={combo}>
            <View style={styles.combo}>
              <Ionicons name="flame" size={16} color={DISPLAY_INK} />
              <Text variant="bodyBold" color={DISPLAY_INK} maxFontSizeMultiplier={1.2}>
                {combo}
              </Text>
            </View>
          </PopIn>
        )}
      </Cabin>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          onLayout={(e) => {
            place.current.view = e.nativeEvent.layout.height;
          }}
          style={styles.flex} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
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
          <Animated.View
            onLayout={(e) => {
              place.current.exercise = e.nativeEvent.layout.y;
            }}
            style={{ transform: [{ translateX: shake }] }}>
            <Reanimated.View key={`${exercise.id}-${pos}`} entering={FadeInRight.delay(70).duration(320)}>
              <ExerciseView exercise={exercise} locked={checked} onChange={setAnswer} onReveal={reveal} />
            </Reanimated.View>
          </Animated.View>
        </ScrollView>

        {checked ? (
          <Feedback correct={answer.correct} explanation={exercise.explanation} note={extendedAt === pos ? t('lesson.fullAgain') : undefined} onNext={next} />
        ) : (
          <View style={[styles.footer, { paddingBottom: keyboard ? spacing.md : Math.max(insets.bottom, spacing.lg) }]}>
            <Button title={t('lesson.check')} disabled={!answer.canCheck} onPress={check} />
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

/** Nothing to do here: an empty room, one crew member, one sentence and the way back. */
function EmptyRoom({ crew, text }: { crew: 'bix' | 'ava'; text: string }) {
  const t = useT();
  return (
    <Screen area="lesson" style={styles.empty}>
      <View style={styles.emptyRoom}>
        <Crew pose={`${crew}-think` as CrewPose} height={crew === 'bix' ? 176 : 260} style={styles.emptyCrew} />
        <Desk width={190} height={56} style={styles.emptyDesk} />
      </View>
      <Text variant="h2" style={styles.centerText}>
        {text}
      </Text>
      <Button title={t('common.back')} onPress={() => goBack()} style={styles.stretch} />
    </Screen>
  );
}

const PRAISE: MessageKey[] = ['lesson.praise1', 'lesson.praise2', 'lesson.praise3', 'lesson.praise4', 'lesson.praise5'];

function Feedback({ correct, explanation, note, onNext }: { correct: boolean; explanation: string; note?: string; onNext: () => void }) {
  const t = useT();
  const [slide] = useState(() => new Animated.Value(0));
  const titleKey = useMemo(() => (correct ? PRAISE[Math.floor(Math.random() * PRAISE.length)] : 'lesson.notQuite'), [correct]);
  const title = t(titleKey);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) slide.setValue(1);
    else Animated.spring(slide, { toValue: 1, friction: 8, tension: 70, useNativeDriver: nativeDriver }).start();
  }, [slide, reduced]);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const lamp = correct ? colors.success : colors.danger;
  return (
    <Animated.View
      style={[
        styles.feedback,
        { borderTopColor: lamp, maxHeight: height * 0.62, paddingBottom: Math.max(insets.bottom, spacing.lg) },
        { transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [240, 0] }) }] },
      ]}>
      <ScrollView style={styles.feedbackScroll} contentContainerStyle={styles.feedbackInner} bounces={false}>
        <View style={styles.feedbackTitle}>
          <SparkleBurst play={correct}>
            <PopIn delay={120}>
              <View style={[styles.feedbackIcon, { backgroundColor: lamp }]}>
                <Ionicons name={correct ? 'checkmark' : 'close'} size={26} color={colors.white} />
              </View>
            </PopIn>
          </SparkleBurst>
          <Text variant="h2" color="#FFFFFF" style={styles.flex}>
            {title}
          </Text>
        </View>
        <Text color="#FFFFFF">
          {explanation}
        </Text>
        {note && (
          <Text variant="bodyBold" color="#FFFFFF">
            {note}
          </Text>
        )}
      </ScrollView>
      <Button title={t('common.continue')} kind={correct ? 'success' : 'danger'} onPress={onNext} />
    </Animated.View>
  );
}

function Complete({ result, lessonId, title, onboarding }: { result: Result; lessonId: string; title: string; onboarding: boolean }) {
  const t = useT();
  // After the first lesson in onboarding: streak, reminder, then account (guests) and the paywall.
  const done = () => {
    // The first lesson of the day continues with the streak celebration.
    if (result.firstToday) {
      const scene = STREAK_MILESTONES.includes(result.streak.current) ? 'milestone' : 'plus';
      router.replace({
        pathname: '/streak',
        params: { scene, ...(result.freezeEarned && { freeze: '1' }), ...(onboarding && { next: 'reminder', xp: String(result.xp) }) },
      });
      return;
    }
    if (!onboarding) return goBack();
    router.replace({ pathname: '/reminder', params: { xp: String(result.xp) } });
  };
  const perfect = result.score >= 1;
  useSoundOnMount(result.unitDone ? 'levelUp' : 'lessonComplete');
  useEffect(() => {
    haptics.success();
  }, []);
  const locale = useLocale();
  const sky = useSkyPhase();
  const unit = result.unitDone ? getLesson(lessonId, locale)?.unit : undefined;
  const floor = floorOf(lessonId);
  const crew = crewOf(lessonId);
  // On the desk the numbers lie on wood, in the building they are three lit windows.
  const stats = (
    <>
      <View style={styles.statsRow}>
        <Stat onDesk={!!unit} icon="flash" label={t('lesson.xpEarned')} value={result.xp} prefix="+" delay={450} />
        <Stat onDesk={!!unit} icon="locate" label={t('lesson.accuracy')} value={Math.round(result.score * 100)} suffix="%" delay={550} />
        <Stat onDesk={!!unit} icon="flame" label={t('lesson.streak')} value={result.streak.current} delay={650} />
      </View>
      {result.firstToday && (
        <FadeIn delay={700} style={styles.streakRow}>
          <Ionicons name="flame" size={18} color={DISPLAY_INK} />
          <Text variant="bodyBold" color="#FFFFFF" style={styles.shrink}>
            {result.streak.current === 1 ? t('lesson.streakStarted') : t('lesson.daysInRow', { n: result.streak.current })}
          </Text>
        </FadeIn>
      )}
    </>
  );
  const footer = <Button title={t('common.continue')} onPress={done} />;
  return (
    <View style={styles.flex}>
      <StatusBar style={!unit && SKY[sky].ink === '#FFFFFF' ? 'light' : 'dark'} />
      {unit ? (
        <UnitDone unitId={unit.id} unitTitle={unit.title} crew={crew} title={t('lesson.unitDone')} sub={t('lesson.unitDoneSub')} stats={stats} footer={footer} />
      ) : (
        <FloorDone
          crew={crew}
          plate={floor ? t('tower.floor', { n: floor }) : title}
          title={perfect ? t('lesson.perfect') : t('lesson.complete')}
          sub={title}
          stats={stats}
          footer={footer}
        />
      )}
      <Confetti count={perfect ? 48 : 30} />
    </View>
  );
}

function Stat({
  icon,
  label,
  value,
  prefix,
  suffix,
  delay,
  onDesk,
}: {
  icon: IconName;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  onDesk: boolean;
}) {
  const fg = onDesk ? '#FFFFFF' : LAMP_INK;
  return (
    <View accessible accessibilityLabel={`${label}: ${prefix ?? ''}${value}${suffix ?? ''}`} style={[styles.stat, !onDesk && styles.statWindow]}>
      <View style={styles.statValue}>
        <Ionicons name={icon} size={18} color={fg} />
        <CountUp
          value={value}
          prefix={prefix}
          suffix={suffix}
          delay={delay}
          render={(text) => (
            <Text variant="h2" accessibilityRole="text" color={fg} maxFontSizeMultiplier={1.3}>
              {text}
            </Text>
          )}
        />
      </View>
      <Text variant="caption" color={fg} maxFontSizeMultiplier={1.3} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  stretch: { alignSelf: 'stretch' },
  centerText: { textAlign: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center', gap: spacing.xl, padding: spacing.xl },
  emptyRoom: {
    alignSelf: 'stretch',
    height: 240,
    overflow: 'hidden',
    borderWidth: 6,
    borderBottomWidth: 10,
    borderColor: skin.stone,
    backgroundColor: skin.steelSoft,
  },
  emptyCrew: { position: 'absolute', alignSelf: 'center', top: 26 },
  emptyDesk: { position: 'absolute', alignSelf: 'center', bottom: 0 },
  combo: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: DISPLAY_BG,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm + 2,
  },
  body: { padding: spacing.lg + 4, paddingTop: spacing.lg, gap: spacing.lg },
  head: { gap: spacing.md },
  hintRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  footer: { paddingHorizontal: spacing.lg + 4, paddingTop: spacing.sm },
  feedback: { backgroundColor: skin.steel, borderTopWidth: 8, paddingHorizontal: spacing.lg + 4, gap: spacing.lg },
  feedbackScroll: { flexGrow: 0, flexShrink: 1 },
  feedbackInner: { paddingTop: spacing.lg, gap: spacing.md },
  feedbackTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  feedbackIcon: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  stat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.sm, paddingHorizontal: 2 },
  statWindow: { backgroundColor: LAMP_ROOM },
  statLabel: { textAlign: 'center' },
  statValue: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  streakRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
}));
