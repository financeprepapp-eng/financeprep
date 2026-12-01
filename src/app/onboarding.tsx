import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, IconBadge, ProgressBar, Screen, Text, tap, type IconName } from '@/components/ui';
import { firstLesson, getPaths, sectionsFor, translateContent, type BranchId, type PathId } from '@/content';
import { PLACEMENT } from '@/content/placement';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { setDailyReminder } from '@/lib/reminders';
import { placementSkips, useProgress, type Goal, type Level } from '@/store/progress';
import { colors, pathColors, radius, shade, spacing, tint } from '@/theme';

// First-run flow: goal, path, level (+ placement), daily time, plan. Then the first real
// lesson runs in guest mode, followed by account and paywall (see lesson/[id] and sign-up).

type Step = 'goal' | 'path' | 'level' | 'placement' | 'daily' | 'plan';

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

const TIMES = ['08:00', '12:00', '19:00'];

const PLAN_TITLE: Record<Goal, MessageKey> = {
  interview: 'onb.plan.title.interview',
  switch: 'onb.plan.title.switch',
  study: 'onb.plan.title.study',
  curious: 'onb.plan.title.curious',
};

/** Progress shown in the header, out of 5. Placement counts as part of the level step. */
const PROGRESS: Record<Step, number> = { goal: 1, path: 2, level: 3, placement: 3, daily: 4, plan: 5 };

export default function Onboarding() {
  const t = useT();
  const locale = useLocale();
  const savePlan = useProgress((s) => s.savePlan);
  const setGuest = useProgress((s) => s.setGuest);
  const { session } = useAuth();

  const [step, setStep] = useState<Step>('goal');
  const [goal, setGoal] = useState<Goal | null>(null);
  const [path, setPath] = useState<PathId | null>(null);
  const [branch, setBranch] = useState<BranchId | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const [pq, setPq] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(PLACEMENT.map(() => null));
  const [daily, setDaily] = useState<number | null>(null);
  const [reminder, setReminder] = useState<string | null>('19:00');
  const [committed, setCommitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const paths = getPaths(locale);
  const chosen = paths.find((p) => p.id === path);
  const correct = answers.filter((a, i) => a === PLACEMENT[i].answer).length;
  const placed = level !== null && level !== 'beginner';
  const skipFoundations = placementSkips(level, correct);
  const dailyLessons = daily ?? 2;
  const minutes = DAILY.find((d) => d.lessons === dailyLessons)?.minutes ?? 10;
  const role = (chosen?.branches?.find((b) => b.id === branch)?.title ?? chosen?.short) || '';

  // Weeks to finish the trunk (foundations unless skipped, then the path core) at the chosen pace.
  const weeks = useMemo(() => {
    if (!path) return 0;
    const { trunk, branches } = sectionsFor(path, 'en', { skipFoundations });
    const sections = [...(skipFoundations ? trunk.slice(1) : trunk), ...branches.filter((b) => b.key === branch)];
    const lessons = sections.reduce((n, s) => n + s.units.reduce((m, u) => m + u.lessons.length, 0), 0);
    return Math.max(1, Math.ceil(lessons / dailyLessons / 7));
  }, [path, branch, skipFoundations, dailyLessons]);

  const canNext: Record<Step, boolean> = {
    goal: !!goal,
    path: !!path && (!chosen?.branches || !!branch),
    level: !!level,
    placement: answers[pq] !== null,
    daily: !!daily,
    plan: committed,
  };

  const next = async () => {
    if (step === 'goal') return setStep('path');
    if (step === 'path') return setStep('level');
    if (step === 'level') return setStep(level === 'beginner' ? 'daily' : 'placement');
    if (step === 'placement') return pq < PLACEMENT.length - 1 ? setPq(pq + 1) : setStep('daily');
    if (step === 'daily') {
      // Ask for notification permission here, where the screen explains why.
      setBusy(true);
      const ok = await setDailyReminder(reminder);
      setBusy(false);
      if (!ok) setReminder(null);
      return setStep('plan');
    }
    if (!path) return;
    savePlan(path, { goal, level, branch, dailyLessons, reminder, skipFoundations });
    if (!session) setGuest(true);
    router.replace({ pathname: '/lesson/[id]', params: { id: firstLesson(path, { skipFoundations }), onboarding: '1' } });
  };

  const back = () => {
    if (step === 'goal') return router.canGoBack() ? router.back() : undefined;
    if (step === 'placement' && pq > 0) return setPq(pq - 1);
    const prev: Record<Step, Step> = {
      goal: 'goal',
      path: 'goal',
      level: 'path',
      placement: 'level',
      daily: placed ? 'placement' : 'level',
      plan: 'daily',
    };
    setStep(prev[step]);
  };

  const pick = (fn: () => void) => () => {
    tap();
    fn();
  };

  return (
    <Screen>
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
        {step === 'goal' && (
          <>
            <Heading title={t('onb.goal.title')} sub={t('onb.goal.subtitle')} />
            {GOALS.map((g) => (
              <Option key={g.id} on={goal === g.id} onPress={pick(() => setGoal(g.id))}>
                <Label title={t(g.label)} sub={t(g.sub)} />
              </Option>
            ))}
          </>
        )}

        {step === 'path' && (
          <>
            <Heading title={t('onb.path.title')} sub={t('onb.path.subtitle')} />
            {paths.map((p) => (
              <Option
                key={p.id}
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

        {step === 'level' && (
          <>
            <Heading title={t('onb.level.title')} sub={t('onb.level.subtitle')} />
            {LEVELS.map((l) => (
              <Option key={l.id} on={level === l.id} onPress={pick(() => setLevel(l.id))}>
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

        {step === 'placement' && (
          <>
            <Text variant="overline" color={colors.xp}>
              {t('onb.placement.step', { n: pq + 1, total: PLACEMENT.length })}
            </Text>
            <Text variant="title">{translateContent(PLACEMENT[pq].prompt, locale)}</Text>
            {PLACEMENT[pq].options.map((o, i) => (
              <Option
                key={o}
                on={answers[pq] === i}
                color={colors.xp}
                radio={false}
                onPress={pick(() => setAnswers((a) => a.map((x, j) => (j === pq ? i : x))))}>
                <Text variant="bodyBold" style={styles.flex}>
                  {translateContent(o, locale)}
                </Text>
              </Option>
            ))}
            <Text variant="small" color={colors.textMuted} style={styles.center}>
              {t('onb.placement.hint')}
            </Text>
          </>
        )}

        {step === 'daily' && (
          <>
            <Heading title={t('onb.daily.title')} sub={t('onb.daily.subtitle')} />
            {DAILY.map((d) => (
              <Option key={d.lessons} on={daily === d.lessons} onPress={pick(() => setDaily(d.lessons))}>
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
            <Text variant="overline" color={colors.textMuted} style={styles.section}>
              {t('onb.daily.remind')}
            </Text>
            <View style={styles.row}>
              {[...TIMES, null].map((time) => (
                <Option
                  key={time ?? 'off'}
                  on={reminder === time}
                  radio={false}
                  style={[styles.flex, styles.time]}
                  onPress={pick(() => setReminder(time))}>
                  <Text variant="bodyBold" style={[styles.flex, styles.center]}>
                    {time ?? t('onb.daily.off')}
                  </Text>
                </Option>
              ))}
            </View>
            {reminder && (
              <View style={styles.notice}>
                <Ionicons name="notifications-outline" size={20} color={shade(colors.warning, 0.3)} />
                <Text variant="small" style={styles.flex}>
                  {t('onb.daily.notice')}
                </Text>
              </View>
            )}
          </>
        )}

        {step === 'plan' && chosen && (
          <>
            <Text variant="overline" color={colors.primary}>
              {t('onb.plan.overline')}
            </Text>
            <Text variant="title">{t(PLAN_TITLE[goal ?? 'interview'], {
                role,
                time: weeks === 1 ? t('onb.plan.week') : t('onb.plan.weeks', { n: weeks }),
              })}</Text>
            <View style={styles.planCard}>
              <PlanRow
                title={t('onb.plan.path', { path: branch ? `${chosen.title} · ${role}` : chosen.title })}
                sub={skipFoundations ? t('onb.plan.skipFoundations') : t('onb.plan.withFoundations')}
              />
              <PlanRow
                title={placed ? t('onb.plan.placed', { n: correct, total: PLACEMENT.length }) : t('onb.plan.fromStart')}
                sub={
                  placed
                    ? skipFoundations
                      ? t('onb.plan.placedAhead')
                      : t('onb.plan.placedReview')
                    : t('onb.plan.fromStartSub')
                }
              />
              <PlanRow
                title={t('onb.plan.daily', { n: minutes })}
                sub={reminder ? t('onb.plan.remind', { time: reminder }) : t('onb.plan.noRemind')}
              />
              <PlanRow title={t('onb.plan.recruiter')} sub={t('onb.plan.recruiterSub')} />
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
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={step === 'plan' ? t('onb.plan.start') : t('common.continue')}
          disabled={!canNext[step]}
          loading={busy}
          onPress={next}
        />
        {step === 'placement' && (
          <Button title={t('onb.skip')} kind="ghost" color={colors.textMuted} onPress={() => setStep('daily')} />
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
  children,
}: {
  on: boolean;
  onPress: () => void;
  color?: string;
  radio?: boolean;
  style?: object;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'button'}
      accessibilityState={radio ? { checked: on } : { selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.option,
        on && { borderColor: color, borderBottomColor: shade(color), backgroundColor: tint(color, 0.92) },
        pressed && styles.pressed,
        style,
      ]}>
      {children}
      {radio && <View style={[styles.radio, on && { borderColor: color, backgroundColor: color }]} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    borderBottomColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pressed: { borderBottomWidth: 2, marginTop: 3 },
  label: { flex: 1, gap: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.borderStrong },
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
  planRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  check: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: spacing.xl, paddingTop: spacing.md, gap: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
});
