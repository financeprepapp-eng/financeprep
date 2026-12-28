import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import Animated, { FadeInLeft, FadeInRight, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackgroundPicker } from '@/components/BackgroundPicker';
import type { CrewPose } from '@/components/tower';
import { Choice, ChoiceLabel } from '@/components/tower/Choice';
import { CardFloor, KeyCard } from '@/components/tower/KeyCard';
import { PathTower } from '@/components/tower/PathTower';
import { Reception } from '@/components/tower/Reception';
import { Button, Text, tap, type IconName } from '@/components/ui';
import { firstLesson, getLesson, getPaths, type BranchId, type PathId } from '@/content';
import { BACKGROUNDS, knownLessons, lessonMode, type BackgroundId } from '@/content/backgrounds';
import { diagnosticFor, foundationLessonIds } from '@/content/diagnostic';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { dayKey } from '@/lib/date';
import { replaceAll } from '@/lib/nav';
import { shuffle } from '@/lib/shuffle';
import { playSound } from '@/lib/sounds';
import { buildPlan, diagnosticSkips, pathOrder, useProgress, type Goal, type Level } from '@/store/progress';
import { DISPLAY_BG, DISPLAY_INK, LAMP, LAMP_INK, colors, pathColors, radius, skin, spacing, themed } from '@/theme';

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

/** The question on the reception wall. Diagnostic questions are too long for a wall. */
const TITLES: Record<Exclude<Step, 'diagnostic'>, MessageKey> = {
  goal: 'onb.goal.title',
  path: 'onb.path.title',
  background: 'onb.bg.title',
  level: 'onb.level.title',
  daily: 'onb.daily.title',
  plan: 'onb.plan.title14',
};

export default function Onboarding() {
  const t = useT();
  const locale = useLocale();
  const savePlan = useProgress((s) => s.savePlan);
  const saveDiagnostic = useProgress((s) => s.saveDiagnostic);
  const setGuest = useProgress((s) => s.setGuest);
  const { session } = useAuth();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const scroll = useRef<ScrollViewInstance>(null);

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
    replaceAll({ pathname: '/lesson/[id]', params: { id: first, onboarding: '1' } });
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

  const right = answers[pq] === item?.exercise.answer;
  const crew: CrewPose =
    step === 'diagnostic' ? (checked && right ? 'theo-happy' : 'theo-think') : 'nova-happy';
  const page = step === 'diagnostic' ? `diag-${pq}` : step;
  // Every step starts at its top, also after a long list.
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [page]);

  return (
    <View style={styles.screen}>
      <Reception
        title={step === 'diagnostic' ? undefined : t(TITLES[step])}
        note={step === 'diagnostic' && item ? t('onb.diag.step', { n: pq + 1, total: items.length }) : undefined}
        crew={crew}
        onBack={back}
        progress={{ step: PROGRESS[step], total: 5, label: t('onb.progress', { n: PROGRESS[step] }) }}
      />

      <ScrollView ref={scroll} style={styles.flex} contentContainerStyle={styles.content}>
        <Animated.View key={page} entering={reduced ? undefined : (dir === 1 ? FadeInRight : FadeInLeft).duration(320)} style={styles.page}>
        {step === 'goal' && (
          <>
            <Text color={colors.textMuted}>{t('onb.goal.subtitle')}</Text>
            {GOALS.map((g, i) => (
              <Choice key={g.id} index={i} on={goal === g.id} onPress={pick(() => setGoal(g.id))}>
                <ChoiceLabel title={t(g.label)} sub={t(g.sub)} />
              </Choice>
            ))}
          </>
        )}

        {step === 'path' && (
          <>
            <Text color={colors.textMuted}>{t('onb.path.subtitle')}</Text>
            {paths.map((p, i) => (
              <Choice
                key={p.id}
                index={i}
                on={path === p.id}
                color={pathColors[p.id]}
                tileStyle={styles.pathTile}
                onPress={pick(() => {
                  setPath(p.id);
                  if (p.id !== path) setBranch(null);
                })}>
                <PathTower color={pathColors[p.id]} icon={p.icon as IconName} on={path === p.id} width={54} height={84} style={styles.pathTower} />
                <ChoiceLabel title={p.title} sub={p.subtitle} />
              </Choice>
            ))}
            {chosen?.branches && (
              <>
                <Text variant="overline" color={colors.textMuted} style={styles.section}>
                  {t('onb.path.role')}
                </Text>
                <View style={styles.row}>
                  {chosen.branches.map((b) => (
                    <Choice
                      key={b.id}
                      on={branch === b.id}
                      color={pathColors[b.id] ?? pathColors.quant}
                      role="button"
                      style={styles.flex}
                      onPress={pick(() => setBranch(b.id))}>
                      <ChoiceLabel title={b.title} sub={b.subtitle} />
                    </Choice>
                  ))}
                </View>
              </>
            )}
          </>
        )}

        {step === 'background' && (
          <>
            <Text color={colors.textMuted}>{t('onb.bg.subtitle')}</Text>
            <BackgroundPicker value={background} onChange={setBackground} />
          </>
        )}

        {step === 'level' && (
          <>
            {items.length > 0 && <Text color={colors.textMuted}>{t('onb.level.subtitle', { n: items.length })}</Text>}
            {LEVELS.map((l, i) => (
              <Choice key={l.id} index={i} on={level === l.id} onPress={pick(() => setLevel(l.id))}>
                <View style={styles.floors}>
                  {[3, 2, 1].map((n) => (
                    <View key={n} style={[styles.floor, n <= l.bars && styles.floorLit]} />
                  ))}
                </View>
                <ChoiceLabel title={t(l.label)} sub={t(l.sub)} />
              </Choice>
            ))}
          </>
        )}

        {step === 'diagnostic' && item && (
          <>
            <Text variant="h2">{item.exercise.prompt}</Text>
            {(orders[pq] ?? []).map((i, pos) => {
              const o = item.exercise.options[i];
              const picked = answers[pq] === i;
              const isRight = i === item.exercise.answer;
              const color = checked ? (isRight ? colors.success : picked ? colors.danger : colors.border) : colors.primary;
              return (
                <Choice
                  key={o}
                  index={pos}
                  on={picked || (checked && isRight)}
                  color={color}
                  role="button"
                  onPress={
                    checked ? () => {} : pick(() => setAnswers((a) => a.map((x, j) => (j === pq ? i : x))))
                  }>
                  <Text variant="bodyBold" style={styles.flex}>
                    {o}
                  </Text>
                  {checked && isRight && <Ionicons name="checkmark-circle" size={24} color={colors.success} />}
                  {checked && picked && !isRight && <Ionicons name="close-circle" size={24} color={colors.danger} />}
                </Choice>
              );
            })}
            {checked ? (
              <View
                style={[
                  styles.explain,
                  right ? styles.explainRight : styles.explainWrong,
                ]}>
                <Text variant="bodyBold" color={right ? colors.successDark : colors.dangerDark}>
                  {right ? t('onb.diag.right') : t('onb.diag.wrong')}
                </Text>
                <Text variant="small">{item.exercise.explanation}</Text>
                {!right && (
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
            <Text color={colors.textMuted}>{t('onb.daily.subtitle')}</Text>
            {DAILY.map((d, i) => (
              <Choice key={d.lessons} index={i} on={daily === d.lessons} onPress={pick(() => setDaily(d.lessons))}>
                <View style={styles.minutes}>
                  <Text variant="bodyBold" color={DISPLAY_INK} maxFontSizeMultiplier={1.3}>
                    {t('onb.daily.min', { n: d.minutes })}
                  </Text>
                </View>
                <ChoiceLabel
                  title={t(d.label)}
                  sub={d.lessons === 1 ? t('onb.daily.lesson1') : t('onb.daily.lessons', { n: d.lessons })}
                />
              </Choice>
            ))}
          </>
        )}

        {step === 'plan' && chosen && (
          <>
            <KeyCard overline={t('onb.plan.overline')} title={branch ? `${chosen.title} · ${role}` : chosen.title} stripe={pathColors[branch ?? chosen.id] ?? pathColors[chosen.id]}>
              <CardFloor
                icon="business"
                title={t('onb.plan.path', { path: branch ? `${chosen.title} · ${role}` : chosen.title })}
                text={skipFoundations || foundationsKnown ? t('onb.plan.skipFoundations') : t('onb.plan.withFoundations')}
              />
              {background && background !== 'none' && (knownCount + reviewCount > 0 || lightMath) && (
                <CardFloor
                  icon="briefcase"
                  title={t('onb.plan.bg', { name: t(`bg.${background}`) })}
                  text={[
                    knownCount > 0 && t('onb.plan.bgKnown', { known: knownCount }),
                    reviewCount > 0 && t('onb.plan.bgReview', { review: reviewCount }),
                    lightMath && t('onb.plan.lightMath'),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                />
              )}
              {items.length > 0 && answered > 0 && (
                <CardFloor
                  icon="checkmark-done"
                  title={t('onb.plan.score', { n: correct, total: items.length })}
                  text={weakTopics.length ? t('onb.plan.weak', { topics: weakTopics.join(', ') }) : t('onb.plan.noWeak')}
                />
              )}
              <CardFloor icon="time" title={t('onb.plan.daily', { n: minutes })} text={t('onb.plan.recruiterSub')} last />
            </KeyCard>
            {/* The floor plan: one floor per day, the light is on where the learner starts. */}
            <View style={styles.building}>
              {plan.map((d, i) => {
                const ink = i === 0 ? LAMP_INK : '#FFFFFF';
                return (
                  <View key={d.day} accessible style={[styles.dayRow, i === 0 && styles.dayFirst, i === plan.length - 1 && styles.dayLast]}>
                    <Text variant="caption" color={ink} style={styles.dayLabel}>
                      {t('onb.plan.day', { n: d.day })}
                    </Text>
                    <View style={styles.flex}>
                      {d.lessons.map((id) => (
                        <Text key={id} variant="small" color={ink} numberOfLines={1}>
                          {lessonTitle(id)}
                        </Text>
                      ))}
                      {(d.review || d.mock) && (
                        <Text variant="caption" color={i === 0 ? LAMP_INK : DISPLAY_INK}>
                          {[d.review && t('onb.plan.reviewQueue'), d.mock && t('onb.plan.mock')].filter(Boolean).join(' · ')}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
            <Choice on={committed} color={colors.success} role="button" onPress={pick(() => setCommitted((c) => !c))}>
              <Ionicons
                name={committed ? 'checkbox' : 'square-outline'}
                size={26}
                color={committed ? colors.success : colors.borderStrong}
              />
              <Text variant="bodyBold" style={styles.flex}>
                {t('onb.plan.commit', { n: minutes })}
              </Text>
            </Choice>
          </>
        )}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={styles.footerInner}>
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
          <Button
            title={t('onb.skip')}
            kind="ghost"
            color={colors.textMuted}
            onPress={() => {
              // A skipped question counts as not answered, also when an option was tapped first.
              setAnswers((a) => a.map((x, j) => (j === pq ? null : x)));
              nextQuestion();
            }}
          />
        )}
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  content: { padding: spacing.xl, paddingTop: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  page: { gap: spacing.md },
  section: { marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  pathTile: { minHeight: 100 },
  // Stands on the lower edge of the tile.
  pathTower: { alignSelf: 'flex-end', marginBottom: -spacing.md },
  floors: { width: 40, gap: 3, padding: 4, backgroundColor: skin.steel, borderWidth: 2, borderColor: skin.stone },
  floor: { height: 10, backgroundColor: skin.steelSoft },
  floorLit: { backgroundColor: LAMP },
  minutes: { minWidth: 76, paddingHorizontal: spacing.sm, paddingVertical: spacing.sm, borderRadius: radius.sm, backgroundColor: DISPLAY_BG, alignItems: 'center' },
  explain: { gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, borderWidth: 2 },
  explainRight: { backgroundColor: colors.successSoft, borderColor: colors.success },
  explainWrong: { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
  building: { backgroundColor: skin.steel, borderWidth: 5, borderTopWidth: 12, borderColor: skin.stone },
  dayRow: { flexDirection: 'row', gap: spacing.md, minHeight: 48, alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: 4, borderBottomColor: skin.stone },
  dayFirst: { backgroundColor: LAMP },
  dayLast: { borderBottomWidth: 0 },
  dayLabel: { width: 56, fontSize: 13, lineHeight: 18 },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 2, borderTopColor: colors.border, backgroundColor: colors.surface },
  footerInner: { gap: spacing.xs, width: '100%', maxWidth: 512, alignSelf: 'center' },
}));
