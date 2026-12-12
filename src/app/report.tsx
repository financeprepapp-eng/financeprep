import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { RubricBars } from '@/components/RubricBars';
import { Card, Chip, Screen, Text } from '@/components/ui';
import { getLesson, type PathId } from '@/content';
import { useLocale, useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { finishedMocks, RUBRIC, type MockSummary, type RubricKey } from '@/lib/recruiter';
import { useProgress } from '@/store/progress';
import { colors, ink, pathColors, spacing, themed } from '@/theme';

// Progress report: diagnostic, lessons, mistake queue and mocks (first vs latest, same rubric).
// Without finished mocks it shows a clearly marked sample, which is the free sample report.

const SAMPLE: MockSummary[] = [
  { id: 's1', path: 'ib', mockNumber: 1, score: 52, endedAt: null, rubric: { technical: 2, structure: 3, communication: 3, commercial: 2, fit: 4 } },
  { id: 's2', path: 'ib', mockNumber: 5, score: 74, endedAt: null, rubric: { technical: 4, structure: 4, communication: 4, commercial: 3, fit: 4 } },
];

export default function Report() {
  const t = useT();
  const locale = useLocale();
  const { session } = useAuth();
  const s = useProgress();
  const path: PathId = s.diagnostic?.path ?? s.activePath ?? 'ib';
  const color = pathColors[path] ?? colors.primary;
  const [mocks, setMocks] = useState<MockSummary[] | null>(null);

  useEffect(() => {
    if (!session) return setMocks([]);
    finishedMocks(path)
      .then(setMocks)
      .catch(() => setMocks([]));
  }, [session, path]);

  const sample = mocks !== null && mocks.length === 0;
  const shown = sample ? SAMPLE : (mocks ?? []);
  const first = shown[0];
  const latest = shown.length > 1 ? shown[shown.length - 1] : null;
  const rows = RUBRIC.map((k: RubricKey) => ({
    key: k,
    values: latest ? [first?.rubric?.[k] ?? null, latest.rubric?.[k] ?? null] : [first?.rubric?.[k] ?? null],
  }));
  const weak = [...new Set(s.diagnostic?.weak ?? [])].map((id) => getLesson(id, locale)?.lesson.title ?? id);

  return (
    <Screen area="interview" glow={false}>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/learn'))} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
        <Text variant="title">{t('report.title')}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="h3">{t('report.diagnostic')}</Text>
          {s.diagnostic ? (
            <>
              <Text>{t('onb.plan.score', { n: s.diagnostic.correct, total: s.diagnostic.total })}</Text>
              {weak.length > 0 && (
                <>
                  <Text variant="small" color={colors.textMuted}>
                    {t('report.focus')}
                  </Text>
                  <View style={styles.chips}>
                    {weak.map((w) => (
                      <Chip key={w} label={w} color={colors.streak} />
                    ))}
                  </View>
                </>
              )}
            </>
          ) : (
            <Text color={colors.textMuted}>{t('report.noDiagnostic')}</Text>
          )}
        </Card>

        <View style={styles.row}>
          <Card style={[styles.card, styles.flex]}>
            <Text variant="title" color={colors.success}>
              {Object.keys(s.completed).length}
            </Text>
            <Text variant="small" color={colors.textMuted}>
              {t('report.lessons')}
            </Text>
          </Card>
          <Card style={[styles.card, styles.flex]}>
            <Text variant="title" color={ink(colors.streak)}>
              {Object.keys(s.mistakes ?? {}).length}
            </Text>
            <Text variant="small" color={colors.textMuted}>
              {t('report.queue')}
            </Text>
          </Card>
        </View>

        <Card style={styles.card}>
          <Text variant="h3">{t('report.mocks')}</Text>
          {sample && (
            <Text variant="small" color={colors.textMuted}>
              {t('report.sample')}
            </Text>
          )}
          {first && (
            <View style={styles.row}>
              <View style={styles.flex}>
                <Text variant="caption" color={colors.textMuted}>
                  {t('report.first')}
                </Text>
                <Text variant="h2">{first.score ?? '–'}</Text>
              </View>
              {latest && (
                <View style={styles.flex}>
                  <Text variant="caption" color={colors.textMuted}>
                    {t('report.latest')}
                  </Text>
                  <Text variant="h2" color={color}>
                    {latest.score ?? '–'}
                  </Text>
                </View>
              )}
            </View>
          )}
          {first?.rubric && <RubricBars rows={rows} color={color} />}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 64 },
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
}));
