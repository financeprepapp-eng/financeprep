import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RubricBars } from '@/components/RubricBars';
import { Crew, Desk, WindowView } from '@/components/tower';
import { Screen, Text } from '@/components/ui';
import { getLesson, type PathId } from '@/content';
import { useLocale, useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { finishedMocks, RUBRIC, type MockSummary, type RubricKey } from '@/lib/recruiter';
import { useProgress } from '@/store/progress';
import { colors, DESK, ink, LAMP_INK, pathColors, radius, skin, spacing, themed, WALLS } from '@/theme';

// Progress report: diagnostic, lessons, mistake queue and mocks (first vs latest, same rubric).
// The plan on the office wall: one framed board, read from top to bottom.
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
  const insets = useSafeAreaInsets();
  const path: PathId = s.diagnostic?.path ?? s.activePath ?? 'ib';
  const color = pathColors[path] ?? colors.primary;
  const [mocks, setMocks] = useState<MockSummary[] | null>(null);
  // Offline: say so, the sample must not look like the user's own result.
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!session) return setMocks([]);
    setFailed(false);
    finishedMocks(path)
      .then(setMocks)
      .catch(() => {
        setFailed(true);
        setMocks([]);
      });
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
    <Screen area="interview" glow={false} edges={['bottom']}>
      <StatusBar style="dark" />
      <View style={[styles.wall, { paddingTop: insets.top + spacing.xs }]}>
        <WindowView height={92} style={styles.window} />
        <Crew pose="theo-happy" height={150} style={styles.crew} />
        <Desk width={0} height={26} style={styles.desk} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/learn'))}
          style={styles.close}>
          <Ionicons name="close" size={28} color={LAMP_INK} />
        </Pressable>
        <Text variant="h2" color={LAMP_INK} maxFontSizeMultiplier={1.1} style={styles.title}>
          {t('report.title')}
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.board}>
          <View style={styles.counts}>
            <View accessible style={styles.count}>
              <Text variant="display" accessibilityRole="text" color="#FFFFFF">
                {Object.keys(s.completed).length}
              </Text>
              <Text variant="small" color="#FFFFFF">
                {t('report.lessons')}
              </Text>
            </View>
            <View accessible style={styles.count}>
              <Text variant="display" accessibilityRole="text" color="#FFFFFF">
                {Object.keys(s.mistakes ?? {}).length}
              </Text>
              <Text variant="small" color="#FFFFFF">
                {t('report.queue')}
              </Text>
            </View>
          </View>

          <View style={styles.part}>
            <Text variant="h2">{t('report.diagnostic')}</Text>
            {s.diagnostic ? (
              <>
                <Text>{t('onb.plan.score', { n: s.diagnostic.correct, total: s.diagnostic.total })}</Text>
                {weak.length > 0 && (
                  <>
                    <Text variant="small" color={colors.textMuted}>
                      {t('report.focus')}
                    </Text>
                    {weak.map((w) => (
                      <View key={w} style={styles.focus}>
                        <Ionicons name="flag" size={16} color={ink(colors.streak)} />
                        <Text variant="bodyBold" style={styles.flex}>
                          {w}
                        </Text>
                      </View>
                    ))}
                  </>
                )}
              </>
            ) : (
              <Text color={colors.textMuted}>{t('report.noDiagnostic')}</Text>
            )}
          </View>

          <View style={styles.rule} />

          <View style={styles.part}>
            <Text variant="h2">{t('report.mocks')}</Text>
            {sample && (
              <View style={styles.sample}>
                <Ionicons name="information-circle" size={18} color={colors.text} />
                <Text variant="small" style={styles.flex}>
                  {failed ? t('common.offline') : t('report.sample')}
                </Text>
              </View>
            )}
            {first && (
              <View style={styles.scores}>
                <View accessible style={styles.flex}>
                  <Text variant="small" color={colors.textMuted}>
                    {t('report.first')}
                  </Text>
                  <Text variant="display" accessibilityRole="text">
                    {first.score ?? '–'}
                  </Text>
                </View>
                {latest && (
                  <>
                    <Ionicons name="arrow-forward" size={24} color={colors.textMuted} />
                    <View accessible style={styles.flex}>
                      <Text variant="small" color={colors.textMuted}>
                        {t('report.latest')}
                      </Text>
                      <Text variant="display" accessibilityRole="text" color={ink(color)}>
                        {latest.score ?? '–'}
                      </Text>
                    </View>
                  </>
                )}
              </View>
            )}
            {first?.rubric && <RubricBars rows={rows} color={color} />}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  wall: { backgroundColor: WALLS[2], borderBottomWidth: 8, borderColor: skin.stone, overflow: 'hidden' },
  close: { width: 44, height: 44, marginLeft: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  title: { marginLeft: spacing.lg, marginRight: 156, minHeight: 64, marginBottom: 38 },
  window: { position: 'absolute', right: spacing.lg, bottom: 42, width: 132 },
  crew: { position: 'absolute', right: 34, bottom: 0 },
  desk: { position: 'absolute', right: 0, left: 0, bottom: 0, width: '100%', borderTopColor: DESK.top },
  content: { padding: spacing.lg, paddingBottom: 64 },
  board: { backgroundColor: colors.surface, borderWidth: 6, borderColor: skin.wood, borderRadius: radius.sm },
  counts: { flexDirection: 'row', gap: 6, padding: 6, backgroundColor: skin.steel },
  count: { flex: 1, padding: spacing.md, borderRadius: radius.sm, backgroundColor: skin.steelSoft },
  part: { padding: spacing.lg, gap: spacing.sm },
  rule: { height: 2, backgroundColor: colors.border },
  focus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 32 },
  sample: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radius.sm, backgroundColor: colors.surfaceAlt },
  scores: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingBottom: spacing.sm },
}));
