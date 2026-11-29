import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { LessonNode, type NodeState } from '@/components/LessonNode';
import { StatsBar } from '@/components/StatsBar';
import { Button, Chip, FadeIn, IconBadge, ProgressBar, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPath, isUnlocked, nextLesson, pathProgress, sectionsFor, type Section } from '@/content';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, shade, shadow, spacing } from '@/theme';

// Zigzag offsets so the path snakes like a trail.
const ZIGZAG = [0, 40, 60, 40, 0, -40, -60, -40];

export default function Learn() {
  const paths = useProgress((s) => s.paths);
  const activePath = useProgress((s) => s.activePath) ?? paths[0];
  const setActivePath = useProgress((s) => s.setActivePath);
  const completed = useProgress((s) => s.completed);

  const done = useMemo(() => (id: string) => !!completed[id], [completed]);
  const sections = useMemo(() => (activePath ? sectionsFor(activePath) : null), [activePath]);

  if (!activePath || !sections) {
    return (
      <Screen style={styles.empty}>
        <Text variant="h2">Pick a path to start</Text>
        <Button title="Choose path" onPress={() => router.push('/onboarding')} />
      </Screen>
    );
  }

  const path = getPath(activePath);
  const next = nextLesson(activePath, done);
  const progress = pathProgress(activePath, done);

  const stateOf = (section: Section, lessonId: string): NodeState => {
    if (done(lessonId)) return 'done';
    if (!isUnlocked(section, lessonId, done)) return 'locked';
    return lessonId === next ? 'current' : 'open';
  };

  const open = (id: string) => router.push({ pathname: '/lesson/[id]', params: { id } });

  const accent = pathColors[activePath] ?? colors.primary;
  const pct = progress.total ? progress.done / progress.total : 0;

  return (
    <Screen edges={['top']}>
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
                  style={[styles.pathTab, on && { backgroundColor: pathColors[p], borderBottomColor: shade(pathColors[p]) }]}>
                  <Text variant="caption" color={on ? colors.white : colors.textMuted}>
                    {getPath(p).short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FadeIn>
          <View style={[styles.hero, { backgroundColor: accent, borderBottomColor: shade(accent, 0.3) }]}>
            <View style={[styles.heroBlob, { backgroundColor: shade(accent, -0.18) }]} />
            <View style={[styles.heroBlobSmall, { backgroundColor: shade(accent, 0.12) }]} />
            <View style={styles.heroTop}>
              <View style={styles.heroIcon}>
                <Ionicons name={path.icon as IconName} size={24} color={colors.white} />
              </View>
              <View style={styles.flex}>
                <Text variant="overline" color="rgba(255,255,255,0.8)">
                  YOUR PATH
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
              {progress.done} of {progress.total} lessons done
            </Text>
            {next && (
              <Button
                title={progress.done === 0 ? 'Start learning' : 'Continue'}
                icon="play"
                kind="secondary"
                color={shade(accent, 0.1)}
                onPress={() => open(next)}
                style={styles.continue}
              />
            )}
          </View>
        </FadeIn>

        {sections.trunk.map((section) => (
          <SectionView key={section.key} section={section} stateOf={stateOf} onOpen={open} />
        ))}

        {sections.branches.length > 0 && (
          <View style={styles.fork}>
            <View style={styles.forkHeader}>
              <IconBadge name="git-branch" color={colors.navySoft} size={40} />
              <View style={styles.flex}>
                <Text variant="h3">Choose your role</Text>
                <Text variant="small" color={colors.textMuted}>
                  Finish the core to unlock both branches. You can do one or both.
                </Text>
              </View>
            </View>
            <View style={styles.branchRow}>
              {sections.branches.map((b) => (
                <View key={b.key} style={styles.branchCol}>
                  <SectionView section={b} stateOf={stateOf} onOpen={open} compact />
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
  onOpen,
  compact,
}: {
  section: Section;
  stateOf: (s: Section, id: string) => NodeState;
  onOpen: (id: string) => void;
  compact?: boolean;
}) {
  const color = pathColors[section.colorKey] ?? colors.primary;
  let i = 0;
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionDot, { backgroundColor: color }]} />
        <View style={styles.flex}>
          <Text variant={compact ? 'bodyBold' : 'h3'}>{section.title}</Text>
          {section.subtitle && (
            <Text variant="small" color={colors.textMuted}>
              {section.subtitle}
            </Text>
          )}
        </View>
      </View>
      {section.units.map((unit, u) => {
        const unitDone = unit.lessons.filter((l) => stateOf(section, l.id) === 'done').length;
        return (
          <View key={unit.id} style={styles.unit}>
            <View style={[styles.unitBanner, compact && styles.unitBannerCompact, { backgroundColor: color, borderBottomColor: shade(color, 0.28) }]}>
              <View style={styles.flex}>
                <Text variant="overline" color="rgba(255,255,255,0.8)">
                  UNIT {u + 1} · {unitDone}/{unit.lessons.length}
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
                    Draft
                  </Text>
                </View>
              )}
            </View>
            {unit.draft && compact && <Chip label="Draft" icon="construct" color={colors.warning} />}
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
          </View>
        );
      })}
      {section.units.length === 0 && (
        <Text variant="small" color={colors.textMuted} style={styles.centerText}>
          Coming soon
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  pathTabs: { flexDirection: 'row', gap: spacing.xs },
  pathTab: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderBottomWidth: 3,
    borderBottomColor: colors.border,
  },
  content: { padding: spacing.lg, gap: spacing.xxl, paddingBottom: 96 },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    gap: spacing.md,
    borderBottomWidth: 6,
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
  unit: { alignItems: 'center', gap: spacing.lg },
  unitBanner: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderBottomWidth: 5,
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
});
