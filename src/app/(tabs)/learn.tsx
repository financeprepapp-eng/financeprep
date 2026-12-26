import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Reanimated, { FadeInDown } from 'react-native-reanimated';

import { LessonNode, type NodeState } from '@/components/LessonNode';
import { StatsBar } from '@/components/StatsBar';
import { Button, Chip, FadeIn, IconBadge, ProgressBar, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPath, isUnlocked, nextLesson, pathProgress, sectionsFor, type Section } from '@/content';
import { knownLessons, lessonMode } from '@/content/backgrounds';
import { useLocale, useT } from '@/i18n';
import { dayKey } from '@/lib/date';
import { useStreakPrompts } from '@/lib/streakPrompts';
import { useTabBarInset } from '@/lib/tabInset';
import { dueMistakes, planDay, useProgress } from '@/store/progress';
import { colors, pathColors, radius, shade, sheen, shadow, spacing, themed } from '@/theme';

// Zigzag offsets so the path snakes like a trail.
const ZIGZAG = [0, 40, 60, 40, 0, -40, -60, -40];

export default function Learn() {
  useStreakPrompts();
  const paths = useProgress((s) => s.paths);
  const activePath = useProgress((s) => s.activePath) ?? paths[0];
  const setActivePath = useProgress((s) => s.setActivePath);
  const completed = useProgress((s) => s.completed);
  const skipFoundations = useProgress((s) => s.plan.skipFoundations);
  const background = useProgress((s) => s.plan.background);
  const weak = useProgress((s) => s.diagnostic?.weak);
  const known = useMemo(() => knownLessons(background, weak), [background, weak]);
  const mistakes = useProgress((s) => s.mistakes);
  const startedOn = useProgress((s) => s.planStartedOn);
  const due = useMemo(() => dueMistakes(mistakes ?? {}, dayKey(), 99).length, [mistakes]);
  const day = planDay(startedOn ?? null, dayKey());
  const inset = useTabBarInset();
  const t = useT();
  const locale = useLocale();

  const done = useMemo(() => (id: string) => !!completed[id], [completed]);
  const sections = useMemo(
    () => (activePath ? sectionsFor(activePath, locale, { skipFoundations }) : null),
    [activePath, locale, skipFoundations]
  );

  if (!activePath || !sections) {
    return (
      <Screen area="learn" style={styles.empty}>
        <Text variant="h2">{t('learn.pickPath')}</Text>
        <Button title={t('learn.choosePath')} onPress={() => router.push('/choose-paths')} />
      </Screen>
    );
  }

  const path = getPath(activePath, locale);
  const next = nextLesson(activePath, done, { skipFoundations, known });
  const progress = pathProgress(activePath, done, { skipFoundations, known });

  const stateOf = (section: Section, lessonId: string): NodeState => {
    if (done(lessonId)) return 'done';
    if (lessonId === next) return 'current';
    if (known.has(lessonId)) return 'known';
    return isUnlocked(section, lessonId, done, known) ? 'open' : 'locked';
  };
  const isReview = (id: string) => lessonMode(id, background, weak) === 'review';

  const open = (id: string) => router.push({ pathname: '/lesson/[id]', params: { id } });

  const accent = pathColors[activePath] ?? colors.primary;
  const pct = progress.total ? progress.done / progress.total : 0;

  return (
    <Screen area="learn" edges={['top']}>
      <View style={styles.header}>
        <StatsBar />
        {paths.length > 1 && (
          <View style={styles.pathTabs}>
            {paths.map((p) => {
              const on = p === activePath;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    tap();
                    setActivePath(p);
                  }}
                  style={[styles.pathTab, on && { backgroundColor: pathColors[p] }]}>
                  <Text variant="caption" color={on ? colors.white : colors.textMuted}>
                    {getPath(p, locale).short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.content, inset ? { paddingBottom: inset + 96 } : null]} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <View style={[styles.hero, { backgroundColor: accent, backgroundImage: sheen(accent) }]}>
            <View style={[styles.heroBlob, { backgroundColor: shade(accent, -0.08) }]} />
            <View style={[styles.heroBlobSmall, { backgroundColor: shade(accent, 0.06) }]} />
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Ionicons name={path.icon as IconName} size={24} color={colors.white} />
              </View>
              <View style={styles.flex}>
                <Text variant="overline" color="rgba(255,255,255,0.8)">
                  {t('learn.yourPath')}
                </Text>
                <Text variant="h2" color={colors.white}>
                  {path.title}
                </Text>
              </View>
              <Text variant="h2" color={colors.white}>
                {Math.round(pct * 100)}%
              </Text>
            </View>
            <ProgressBar value={pct} color={colors.white} trackColor="rgba(255,255,255,0.25)" height={12} />
            <Text variant="small" color="rgba(255,255,255,0.9)">
              {t('learn.lessonsDone', { done: progress.done, total: progress.total })}
            </Text>
            {next && (
              <Button
                title={progress.done === 0 ? t('learn.start') : t('common.continue')}
                icon="play"
                kind="secondary"
                textColor={shade(accent, 0.15)}
                onPress={() => open(next)}
                style={[styles.continue, { backgroundColor: colors.white, borderColor: colors.white }]}
              />
            )}
          </View>
        </FadeIn>

        {due > 0 && (
          <FadeIn delay={80}>
            <View style={styles.review}>
              <IconBadge name="refresh" color={colors.streak} size={44} />
              <View style={styles.flex}>
                <Text variant="h3">{t('learn.review.title')}</Text>
                <Text variant="small" color={colors.textMuted}>
                  {t('learn.review.sub', { n: due })}
                </Text>
              </View>
              <Button
                title={t('learn.review.start')}
                kind="secondary"
                color={colors.streak}
                onPress={() => open('review')}
                style={styles.reviewBtn}
              />
            </View>
          </FadeIn>
        )}

        <Pressable accessibilityRole="button" onPress={() => router.push('/report')} style={styles.reportLink}>
          <Ionicons name="stats-chart" size={18} color={colors.primary} />
          <Text variant="bodyBold" color={colors.primary} style={styles.flex}>
            {day ? `${t('learn.planDay', { n: day })} · ${t('report.title')}` : t('report.open')}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.primary} />
        </Pressable>

        {sections.trunk.map((section) => (
          <SectionView key={section.key} section={section} pathTitle={path.title} stateOf={stateOf} isReview={isReview} onOpen={open} />
        ))}

        {sections.branches.length > 0 && (
          <View style={styles.fork}>
            <View style={styles.forkHeader}>
              <IconBadge name="git-branch" color={colors.navySoft} size={40} />
              <View style={styles.flex}>
                <Text variant="h3">{t('learn.chooseRole')}</Text>
                <Text variant="small" color={colors.textMuted}>
                  {t('learn.chooseRoleHint')}
                </Text>
              </View>
            </View>
            <View style={styles.branchRow}>
              {sections.branches.map((b) => (
                <View key={b.key} style={styles.branchCol}>
                  <SectionView section={b} stateOf={stateOf} isReview={isReview} onOpen={open} compact />
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

function SectionView({
  section,
  stateOf,
  isReview,
  onOpen,
  compact,
  pathTitle,
}: {
  section: Section;
  pathTitle?: string;
  stateOf: (s: Section, id: string) => NodeState;
  isReview: (id: string) => boolean;
  onOpen: (id: string) => void;
  compact?: boolean;
}) {
  const t = useT();
  // Units known from an earlier career start folded, so the path begins with what is new.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({});
  const color = pathColors[section.colorKey] ?? colors.primary;
  const title =
    section.kind === 'foundations' ? t('learn.foundations') : section.kind === 'core' ? t('learn.core', { path: pathTitle ?? '' }) : section.title;
  const subtitle = section.kind === 'foundations' ? t('learn.foundationsSub') : section.subtitle;
  let i = 0;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionDot, { backgroundColor: color }]} />
        <View style={styles.flex}>
          <Text variant={compact ? 'bodyBold' : 'h3'}>{title}</Text>
          {subtitle && (
            <Text variant="small" color={colors.textMuted}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {section.units.map((unit, u) => {
        const unitDone = unit.lessons.filter((l) => stateOf(section, l.id) === 'done').length;
        const folded = unit.lessons.every((l) => stateOf(section, l.id) === 'known');
        if (folded && !unfolded[unit.id]) {
          return (
            <Pressable
              key={unit.id}
              accessibilityRole="button"
              accessibilityState={{ expanded: false }}
              onPress={() => {
                tap();
                setUnfolded((s) => ({ ...s, [unit.id]: true }));
              }}
              style={styles.knownUnit}>
              <Ionicons name="checkmark-done" size={20} color={colors.success} />
              <View style={styles.flex}>
                <Text variant="bodyBold">{unit.title}</Text>
                <Text variant="small" color={colors.textMuted}>
                  {t('learn.known')}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
            </Pressable>
          );
        }
        const quick = unit.lessons.some((l) => isReview(l.id));
        return (
          <Reanimated.View key={unit.id} entering={FadeInDown.delay(120 + u * 90).springify().damping(18)} style={styles.unit}>
            <View style={[styles.unitBanner, compact && styles.unitBannerCompact, { backgroundColor: color, backgroundImage: sheen(color) }]}>
              <View style={styles.flex}>
                <Text variant="overline" color="rgba(255,255,255,0.8)">
                  {t('learn.unit', { n: u + 1, done: unitDone, total: unit.lessons.length })}
                  {unit.level ? ` · ${t(`level.${unit.level}`).toUpperCase()}` : ''}
                  {quick ? ` · ${t('learn.quickCheck')}` : ''}
                </Text>
                <Text variant={compact ? 'bodyBold' : 'h3'} color={colors.white}>
                  {unit.title}
                </Text>
                {!compact && (
                  <Text variant="small" color="rgba(255,255,255,0.9)">
                    {unit.description}
                  </Text>
                )}
              </View>
              {unit.draft && !compact && (
                <View style={styles.draftTag}>
                  <Ionicons name="construct" size={12} color={colors.white} />
                  <Text variant="caption" color={colors.white}>
                    {t('common.draft')}
                  </Text>
                </View>
              )}
            </View>
            {unit.draft && compact && <Chip label={t('common.draft')} icon="construct" color={colors.warning} />}
            <View style={styles.trail}>
              {unit.lessons.map((lesson) => {
                const offset = compact ? 0 : ZIGZAG[i++ % ZIGZAG.length];
                return (
                  <LessonNode
                    key={lesson.id}
                    label={lesson.title}
                    color={color}
                    state={stateOf(section, lesson.id)}
                    offset={offset}
                    size={compact ? 58 : 72}
                    onPress={() => onOpen(lesson.id)}
                  />
                );
              })}
            </View>
          </Reanimated.View>
        );
      })}
      {section.units.length === 0 && (
        <Text variant="small" color={colors.textMuted} style={styles.centerText}>
          {t('common.comingSoon')}
        </Text>
      )}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  reviewBtn: { minHeight: 40, paddingHorizontal: spacing.md },
  reportLink: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm },
  empty: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  pathTabs: { flexDirection: 'row', gap: spacing.xs },
  pathTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderBottomColor: colors.border,
  },
  content: { padding: spacing.lg, gap: spacing.xxl, paddingBottom: 96 },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    overflow: 'hidden',
    ...shadow(2),
  },
  heroBlob: { position: 'absolute', width: 220, height: 220, borderRadius: 110, right: -70, top: -90, opacity: 0.5 },
  heroBlobSmall: { position: 'absolute', width: 120, height: 120, borderRadius: 60, left: -40, bottom: -50, opacity: 0.5 },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  heroIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continue: { marginTop: spacing.xs, borderColor: 'transparent' },
  section: { gap: spacing.xl },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  sectionDot: { width: 12, height: 12, borderRadius: 6 },
  knownUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  unit: { alignItems: 'center', gap: spacing.lg },
  unitBanner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  unitBannerCompact: { padding: spacing.md },
  draftTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  trail: { alignItems: 'center', gap: spacing.md },
  centerText: { textAlign: 'center' },
  fork: { gap: spacing.lg },
  forkHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  branchRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  branchCol: { flex: 1 },
}));
