import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { BackgroundPicker } from '@/components/BackgroundPicker';
import { Button, IconBadge, ProgressBar, Screen, Text, tap, usePop, usePressScale, type IconName } from '@/components/ui';
import { firstLesson, getLesson, getPaths, type BranchId, type PathId } from '@/content';
import { BACKGROUNDS, knownLessons, lessonMode, type BackgroundId } from '@/content/backgrounds';
import { diagnosticFor, foundationLessonIds } from '@/content/diagnostic';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { dayKey } from '@/lib/date';
import { shuffle } from '@/lib/shuffle';
import { playSound } from '@/lib/sounds';
import { buildPlan, diagnosticSkips, pathOrder, useProgress, type Goal, type Level } from '@/store/progress';
import { colors, pathColors, radius, shade, spacing, themed, tint } from '@/theme';

// First-run flow (value before the paywall): goal, path, career so far, level, a short diagnostic that
// explains every mistake, daily time, and the 14-day plan it generates. Then the first
// lesson runs in guest mode. Only after that: reminder, account and paywall
// (see lesson/[id], reminder and sign-up).

type Step = 'goal' | 'path' | 'background' | 'level' | 'diagnostic' | 'daily' | 'plan';

const GOALS: { id: Goal; label: MessageKey; sub: MessageKey }[] = [
  { id: 'interview', label: 'onb.goal.interview', sub: 'onb.goal.interviewSub' },
  { id: 'switch', label: 'onb.goal.switch', sub: 'onb.goal.switchSub' },
  { id: 'study', label: 'onb.goal.study', sub: 'onb.goal.studySub' },
  { id: 'curious', label: 'onb.goal.curious', sub: 'onb.goal.curiousSub' },
];

const LEVELS: { id: Level; label: MessageKey; sub: MessageKey; bars: number }[] = [
  { id: 'beginner', label: 'onb.level.beginner', sub: 'onb.level.beginnerSub', bars: 1 },
  { id: 'basics', label: 'onb.level.basics', sub: 'onb.level.basicsSub', bars: 2 },
  { id: 'advanced', label: 'onb.level.advanced', sub: 'onb.level.advancedSub', bars: 3 },
];

const DAILY: { lessons: number; minutes: number; label: MessageKey }[] = [
  { lessons: 1, minutes: 5, label: 'onb.daily.1' },
  { lessons: 2, minutes: 10, label: 'onb.daily.2' },
  { lessons: 3, minutes: 15, label: 'onb.daily.3' },
];

/** Progress shown in the header, out of 5. The career question counts as part of
 * the path step and the diagnostic as part of the level step. */
const PROGRESS: Record<Step, number> = { goal: 1, path: 2, background: 2, level: 3, diagnostic: 3, daily: 4, plan: 5 };

export default function Onboarding() {
  const t = useT();
  const locale = useLocale();
  const savePlan = useProgress((s) => s.savePlan);
  const saveDiagnostic = useProgress((s) => s.saveDiagnostic);
  const setGuest = useProgress((s) => s.setGuest);
  const { session } = useAuth();

  const [step, setStepRaw] = useState<Step>('goal');
  // Direction of the last move, so the next page slides in from the matching side.
  const [dir, setDir] = useState<1 | -1>(1);
  const setStep = (s: Step, d: 1 | -1 = 1) => {
    setDir(d);
    setStepRaw(s);
  };
  const [goal, setGoal] = useState<Goal | null>(null);
  const [path, setPath] = useState<PathId | null>(null);
  const [branch, setBranch] = useState<BranchId | null>(null);
  const [background, setBackground] = useState<BackgroundId | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [pq, setPq] = useState(0);
  // Diagnostic answers: picked option per question, and whether it was checked.
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [checked, setChecked] = useState(false);
  const [daily, setDaily] = useState<number | null>(null);
  const [committed, setCommitted] = useState(false);

  const paths = getPaths(locale);
  const chosen = paths.find((p) => p.id === path);
  const items = useMemo(() => (path ? diagnosticFor(path, locale) : []), [path, locale]);
  // Random display order per question; answers stay indices into exercise.options.
  const orders = useMemo(() => items.map((it) => shuffle(it.exercise.options.map((_, i) => i))), [items]);
  const item = items[pq];
  const correct = items.filter((it, i) => answers[i] === it.exercise.answer).length;
  // Skipped or wrong answers both mark the topic as weak.
  const weak = items.filter((it, i) => answers[i] !== it.exercise.answer).map((it) => it.lessonId);
  const missed = items.filter((it, i) => answers[i] != null && answers[i] !== it.exercise.answer).map((it) => it.exercise.id);
  const answered = answers.filter((a) => a != null).length;
  const skipFoundations = path ? diagnosticSkips(level, weak, foundationLessonIds(path), correct, items.length) : false;
  const dailyLessons = daily ?? 2;
  const minutes = DAILY.find((d) => d.lessons === dailyLessons)?.minutes ?? 10;
  const role = (chosen?.branches?.find((b) => b.id === branch)?.title ?? chosen?.short) || '';

  const known = useMemo(() => knownLessons(background, weak), [background, weak.join()]);
  const plan = path ? buildPlan({ path, branch, weak, dailyLessons, skipFoundations, known }) : [];
  const modes = path ? pathOrder(path, { branch }).map((id) => lessonMode(id, background, weak)) : [];
  const knownCount = modes.filter((m) => m === 'known').length;
  const reviewCount = modes.filter((m) => m === 'review').length;
  const foundationsKnown = !!path && [...foundationLessonIds(path)].every((id) => known.has(id));
  const lightMath = path !== 'quant' && !!BACKGROUNDS.find((b) => b.id === background)?.strongMath;
  const lessonTitle = (id: string) => getLesson(id, locale)?.lesson.title ?? id;
  const weakTopics = [...new Set(weak)].slice(0, 3).map(lessonTitle);

  const canNext: Record<Step, boolean> = {
    goal: !!goal,
    path: !!path && (!chosen?.branches || !!branch),
    background: !!background,
    level: !!level,
    diagnostic: answers[pq] != null,
    daily: !!daily,
    plan: committed,
  };

  const startDiagnostic = () => {
    setAnswers(items.map(() => null));
    setPq(0);
    setChecked(false);
    setStep('diagnostic');
  };

  const nextQuestion = () => {
    setChecked(false);
    if (pq < items.length - 1) {
      setDir(1);
      setPq(pq + 1);
    } else setStep('daily');
  };

  const next = () => {
    if (step === 'goal') return setStep('path');
    if (step === 'path') return setStep('background');
    if (step === 'background') return setStep('level');
    if (step === 'level') return items.length ? startDiagnostic() : setStep('daily');
    if (step === 'diagnostic') {
      // First press shows why the answer is right or wrong, the second moves on.
      if (!checked) {
        playSound(answers[pq] === item.exercise.answer ? 'correct' : 'wrong');
        return setChecked(true);
      }
      return nextQuestion();
    }
    if (step === 'daily') return setStep('plan');
    if (!path) return;
    saveDiagnostic({ path, correct, total: items.length, weak, takenOn: dayKey() }, missed);
    // The reminder is asked after the first lesson, once the plan has shown its value.
    savePlan(path, { goal, level, branch, background, dailyLessons, reminder: null, skipFoundations });
    if (!session) setGuest(true);
    const first = plan[0]?.lessons[0] ?? firstLesson(path, { skipFoundations, known });
    router.replace({ pathname: '/lesson/[id]', params: { id: first, onboarding: '1' } });
  };

  const back = () => {
    if (step === 'goal') return router.canGoBack() ? router.back() : undefined;
    if (step === 'diagnostic' && pq > 0) {
      setChecked(false);
      setDir(-1);
      return setPq(pq - 1);
    }
    const prev: Record<Step, Step> = {
      goal: 'goal',
      path: 'goal',
      background: 'path',
      level: 'background',
      diagnostic: 'level',
      daily: items.length ? 'diagnostic' : 'level',
      plan: 'daily',
    };
    setStep(prev[step], -1);
  };

  const pick = (fn: () => void) => () => {
    tap();
    fn();
  };

  return (
    <Screen area="onboarding">
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={back} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color={colors.textMuted} />
        </Pressable>
        <View style={styles.flex} accessibilityLabel={t('onb.progress', { n: PROGRESS[step] })}>
          <ProgressBar value={PROGRESS[step] / 5} color={colors.primary} height={12} />
        </View>
        <Text variant="caption" color={colors.textMuted}>
          {PROGRESS[step]}/5
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View
          key={step === 'diagnostic' ? `diag-${pq}` : step}
          entering={(dir === 1 ? FadeInRight : FadeInLeft).duration(320)}
          style={styles.page}>
        {step === 'goal' && (
          <>
            <Heading title={t('onb.goal.title')} sub={t('onb.goal.subtitle')} />
            {GOALS.map((g, i) => (
              <Option key={g.id} index={i} on={goal === g.id} onPress={pick(() => setGoal(g.id))}>
                <Label title={t(g.label)} sub={t(g.sub)} />
              </Option>
            ))}
          </>
        )}

        {step === 'path' && (
          <>
            <Heading title={t('onb.path.title')} sub={t('onb.path.subtitle')} />
            {paths.map((p, i) => (
              <Option
                key={p.id}
                index={i}
                on={path === p.id}
                color={pathColors[p.id]}
                onPress={pick(() => {
                  setPath(p.id);
                  if (p.id !== path) setBranch(null);
                })}>
                <IconBadge name={p.icon as IconName} color={pathColors[p.id]} size={48} />
                <Label title={p.title} sub={p.subtitle} />
              </Option>
            ))}
            {chosen?.branches && (
              <>
                <Text variant="overline" color={colors.textMuted} style={styles.section}>
                  {t('onb.path.role')}
                </Text>
                <View style={styles.row}>
                  {chosen.branches.map((b) => (
                    <Option
                      key={b.id}
                      on={branch === b.id}
                      color={pathColors[b.id] ?? pathColors.quant}
                      radio={false}
                      style={styles.flex}
                      onPress={pick(() => setBranch(b.id))}>
                      <Label title={b.title} sub={b.subtitle} />
                    </Option>
                  ))}
                </View>
              </>
            )}
          </>
        )}

        {step === 'background' && (
          <>
            <Heading title={t('onb.bg.title')} sub={t('onb.bg.subtitle')} />
            <BackgroundPicker value={background} onChange={setBackground} />
          </>
        )}

        {step === 'level' && (
          <>
            <Heading title={t('onb.level.title')} sub={t('onb.level.subtitle')} />
            {LEVELS.map((l, i) => (
              <Option key={l.id} index={i} on={level === l.id} onPress={pick(() => setLevel(l.id))}>
                <View style={styles.bars}>
                  {[1, 2, 3].map((n) => (
                    <View
                      key={n}
                      style={[
                        styles.bar,
                        { height: 8 + n * 6, backgroundColor: n <= l.bars ? colors.primary : colors.borderStrong },
                      ]}
                    />
                  ))}
                </View>
                <Label title={t(l.label)} sub={t(l.sub)} />
              </Option>
            ))}
          </>
        )}

        {step === 'diagnostic' && item && (
          <>
            <Text variant="overline" color={colors.xp}>
              {t('onb.diag.step', { n: pq + 1, total: items.length })}
            </Text>
            <Text variant="title">{item.exercise.prompt}</Text>
            {(orders[pq] ?? []).map((i, pos) => {
              const o = item.exercise.options[i];
              const picked = answers[pq] === i;
              const right = i === item.exercise.answer;
              const color = checked ? (right ? colors.success : picked ? colors.danger : colors.border) : colors.xp;
              return (
                <Option
                  key={o}
                  index={pos}
                  on={picked || (checked && right)}
                  color={color}
                  radio={false}
                  onPress={
                    checked ? () => {} : pick(() => setAnswers((a) => a.map((x, j) => (j === pq ? i : x))))
                  }>
                  <Text variant="bodyBold" style={styles.flex}>
                    {o}
                  </Text>
                  {checked && right && <Ionicons name="checkmark-circle" size={22} color={colors.success} />}
                </Option>
              );
            })}
            {checked ? (
              <View
                style={[
                  styles.explain,
                  { backgroundColor: answers[pq] === item.exercise.answer ? colors.successSoft : colors.dangerSoft },
                ]}>
                <Text variant="bodyBold" color={answers[pq] === item.exercise.answer ? colors.successDark : colors.dangerDark}>
                  {answers[pq] === item.exercise.answer ? t('onb.diag.right') : t('onb.diag.wrong')}
                </Text>
                <Text variant="small">{item.exercise.explanation}</Text>
                {answers[pq] !== item.exercise.answer && (
                  <Text variant="caption" color={colors.textMuted}>
                    {t('onb.diag.addedToQueue')}
                  </Text>
                )}
              </View>
            ) : (
              <Text variant="small" color={colors.textMuted} style={styles.center}>
                {t('onb.diag.hint')}
              </Text>
            )}
          </>
        )}

        {step === 'daily' && (
          <>
            <Heading title={t('onb.daily.title')} sub={t('onb.daily.subtitle')} />
            {DAILY.map((d, i) => (
              <Option key={d.lessons} index={i} on={daily === d.lessons} onPress={pick(() => setDaily(d.lessons))}>
                <View style={styles.minutes}>
                  <Text variant="bodyBold" color={colors.primary}>
                    {t('onb.daily.min', { n: d.minutes })}
                  </Text>
                </View>
                <Label
                  title={t(d.label)}
                  sub={d.lessons === 1 ? t('onb.daily.lesson1') : t('onb.daily.lessons', { n: d.lessons })}
                />
              </Option>
            ))}
          </>
        )}

        {step === 'plan' && chosen && (
          <>
            <Text variant="overline" color={colors.primary}>
              {t('onb.plan.overline')}
            </Text>
            <Text variant="title">{t('onb.plan.title14')}</Text>
            <View style={styles.planCard}>
              <PlanRow
                title={t('onb.plan.path', { path: branch ? `${chosen.title} · ${role}` : chosen.title })}
                sub={skipFoundations || foundationsKnown ? t('onb.plan.skipFoundations') : t('onb.plan.withFoundations')}
              />
              {background && background !== 'none' && (knownCount + reviewCount > 0 || lightMath) && (
                <PlanRow
                  title={t('onb.plan.bg', { name: t(`bg.${background}`) })}
                  sub={[
                    knownCount > 0 && t('onb.plan.bgKnown', { known: knownCount }),
                    reviewCount > 0 && t('onb.plan.bgReview', { review: reviewCount }),
                    lightMath && t('onb.plan.lightMath'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              )}
              {items.length > 0 && answered > 0 && (
                <PlanRow
                  title={t('onb.plan.score', { n: correct, total: items.length })}
                  sub={weakTopics.length ? t('onb.plan.weak', { topics: weakTopics.join(', ') }) : t('onb.plan.noWeak')}
                />
              )}
              <PlanRow title={t('onb.plan.daily', { n: minutes })} sub={t('onb.plan.recruiterSub')} />
            </View>
            <View style={styles.planCard}>
              {plan.map((d) => (
                <View key={d.day} style={styles.dayRow}>
                  <Text variant="caption" color={colors.textMuted} style={styles.dayLabel}>
                    {t('onb.plan.day', { n: d.day })}
                  </Text>
                  <View style={styles.flex}>
                    {d.lessons.map((id) => (
                      <Text key={id} variant="small" numberOfLines={1}>
                        {lessonTitle(id)}
                      </Text>
                    ))}
                    {(d.review || d.mock) && (
                      <Text variant="caption" color={d.mock ? colors.xp : colors.textMuted}>
                        {[d.review && t('onb.plan.reviewQueue'), d.mock && t('onb.plan.mock')].filter(Boolean).join(' · ')}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
            <Option on={committed} color={colors.success} radio={false} onPress={pick(() => setCommitted((c) => !c))}>
              <Ionicons
                name={committed ? 'checkbox' : 'square-outline'}
                size={26}
                color={committed ? colors.success : colors.borderStrong}
              />
              <Text variant="bodyBold" style={styles.flex}>
                {t('onb.plan.commit', { n: minutes })}
              </Text>
            </Option>
          </>
        )}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={
            step === 'plan'
              ? t('onb.plan.start')
              : step === 'diagnostic' && !checked
                ? t('onb.diag.check')
                : t('common.continue')
          }
          disabled={!canNext[step]}
          onPress={next}
        />
        {step === 'diagnostic' && !checked && (
          <Button title={t('onb.skip')} kind="ghost" color={colors.textMuted} onPress={nextQuestion} />
        )}
      </View>
    </Screen>
  );
}

function Heading({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={styles.heading}>
      <Text variant="title">{title}</Text>
      <Text color={colors.textMuted}>{sub}</Text>
    </View>
  );
}

function Label({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={styles.label}>
      <Text variant="bodyBold">{title}</Text>
      <Text variant="small" color={colors.textMuted}>
        {sub}
      </Text>
    </View>
  );
}

function PlanRow({ title, sub }: { title: string; sub: string }) {
  return (
    <View style={styles.planRow}>
      <View style={styles.check}>
        <Ionicons name="checkmark" size={16} color={colors.white} />
      </View>
      <Label title={title} sub={sub} />
    </View>
  );
}

/** Chunky selectable tile. Shows a radio dot unless radio is false. */
function Option({
  on,
  onPress,
  color = colors.primary,
  radio = true,
  style,
  index = 0,
  children,
}: {
  on: boolean;
  onPress: () => void;
  color?: string;
  radio?: boolean;
  style?: object;
  /** Position in the list: tiles cascade in one after another. */
  index?: number;
  children: ReactNode;
}) {
  const press = usePressScale(0.97);
  const { style: popStyle, pop } = usePop();
  return (
    <Animated.View entering={FadeInDown.delay(80 + index * 60).springify().damping(16)} style={[popStyle, style]}>
      <AnimatedPressable
        accessibilityRole={radio ? 'radio' : 'button'}
        accessibilityState={radio ? { checked: on } : { selected: on }}
        onPress={() => {
          if (!on) pop();
          onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={[styles.option, on && { borderColor: color, backgroundColor: tint(color, 0.92) }, press.style]}>
        {children}
        {radio && <View style={[styles.radio, on && { borderColor: color, backgroundColor: color }, on && styles.radioOn]} />}
      </AnimatedPressable>
    </Animated.View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  content: { padding: spacing.xl, paddingTop: spacing.md, gap: spacing.md },
  heading: { gap: spacing.xs, marginBottom: spacing.sm },
  section: { marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  page: { gap: spacing.md },
  radioOn: { borderWidth: 6, backgroundColor: colors.surface },
  label: { flex: 1, gap: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: colors.borderStrong },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, width: 32 },
  bar: { width: 7, borderRadius: 3 },
  minutes: { width: 64, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center' },
  time: { paddingHorizontal: spacing.sm, paddingVertical: spacing.md },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    alignItems: 'flex-start',
  },
  planCard: {
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  explain: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.md },
  dayRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  dayLabel: { width: 52, paddingTop: 2 },
  planRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  check: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.xl, paddingTop: spacing.md, gap: spacing.xs },
}));
