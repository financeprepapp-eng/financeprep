import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { LessonNode, type NodeState } from '@/components/LessonNode';
import { StatsBar } from '@/components/StatsBar';
import { Button, Card, Chip, ProgressBar, Screen, Text, tap } from '@/components/ui';
import { getPath, isUnlocked, nextLesson, pathProgress, sectionsFor, type Section } from '@/content';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, spacing } from '@/theme';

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
                  onPress={() => {
                    tap();
                    setActivePath(p);
                  }}
                  style={[styles.pathTab, on && { backgroundColor: pathColors[p] }]}>
                  <Text variant="caption" color={on ? colors.white : colors.textMuted}>
                    {getPath(p).short}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={[styles.pathCard, { backgroundColor: pathColors[activePath] }]}>
          <Text variant="h2" color={colors.white}>
            {path.title}
          </Text>
          <Text variant="small" color={colors.white}>
            {progress.done} of {progress.total} lessons done
          </Text>
          <ProgressBar value={progress.total ? progress.done / progress.total : 0} color={colors.white} height={8} />
          {next && (
            <Button title="Continue" kind="secondary" color={pathColors[activePath]} onPress={() => open(next)} style={styles.continue} />
          )}
        </Card>

        {sections.trunk.map((section) => (
          <SectionView key={section.key} section={section} stateOf={stateOf} onOpen={open} />
        ))}

        {sections.branches.length > 0 && (
          <View style={styles.fork}>
            <View style={styles.forkHeader}>
              <Ionicons name="git-branch-outline" size={22} color={colors.textMuted} />
              <Text variant="h3">Choose your role</Text>
            </View>
            <Text variant="small" color={colors.textMuted}>
              Finish the core to unlock both branches. You can do one or both.
            </Text>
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
      <View style={[styles.sectionHeader, { borderLeftColor: color }]}>
        <Text variant={compact ? 'bodyBold' : 'h3'}>{section.title}</Text>
        {section.subtitle && (
          <Text variant="small" color={colors.textMuted}>
            {section.subtitle}
          </Text>
        )}
      </View>
      {section.units.map((unit) => (
        <View key={unit.id} style={styles.unit}>
          <View style={styles.unitTitle}>
            <Text variant="bodyBold" style={styles.centerText}>
              {unit.title}
            </Text>
            {!compact && (
              <Text variant="small" color={colors.textMuted} style={styles.centerText}>
                {unit.description}
              </Text>
            )}
            {unit.draft && <Chip label="Draft, in review" color={colors.warning} />}
          </View>
          {unit.lessons.map((lesson) => {
            const offset = compact ? 0 : ZIGZAG[i++ % ZIGZAG.length];
            return (
              <LessonNode
                key={lesson.id}
                label={lesson.title}
                color={color}
                state={stateOf(section, lesson.id)}
                offset={offset}
                size={compact ? 56 : 68}
                onPress={() => onOpen(lesson.id)}
              />
            );
          })}
        </View>
      ))}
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  pathTabs: { flexDirection: 'row', gap: spacing.xs },
  pathTab: { paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt },
  content: { padding: spacing.lg, gap: spacing.xl, paddingBottom: 64 },
  pathCard: { gap: spacing.sm, borderWidth: 0 },
  continue: { marginTop: spacing.sm, borderWidth: 0 },
  section: { gap: spacing.lg },
  sectionHeader: { borderLeftWidth: 4, paddingLeft: spacing.md, gap: 2 },
  unit: { alignItems: 'center', gap: spacing.lg },
  unitTitle: { alignItems: 'center', gap: 4 },
  centerText: { textAlign: 'center' },
  fork: { gap: spacing.md },
  forkHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  branchRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  branchCol: { flex: 1 },
});
