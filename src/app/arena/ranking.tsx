// Ranking of one quiz: this week, last week, month and all time.
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ArenaBanner, ArenaErrorCard, ArenaHeader, PlayerAvatar, ProofSheet } from '@/components/arena';
import { Screen, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { useT } from '@/i18n';
import { getBoard, type ArenaBoard, type BoardRow } from '@/lib/arena';
import { ARENA_PERIODS, ARENA_QUIZZES, isArenaQuiz, itemLabel, type ArenaPeriod, type ArenaQuiz } from '@/lib/arenaUi';
import { colors, minTouch, onColor, radius, spacing, themed } from '@/theme';

export default function RankingScreen() {
  const { quiz } = useLocalSearchParams<{ quiz?: string }>();
  if (!FLAGS.arena) return <Redirect href="/(tabs)/learn" />;
  return <Ranking first={isArenaQuiz(quiz) ? quiz : 'general'} />;
}

function Ranking({ first }: { first: ArenaQuiz }) {
  const t = useT();
  const [quiz, setQuiz] = useState(first);
  const [period, setPeriod] = useState<ArenaPeriod>('week');
  const [board, setBoard] = useState<ArenaBoard | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [tries, setTries] = useState(0);
  const [proofOf, setProofOf] = useState<string | null>(null);
  const retry = useCallback(() => setTries((n) => n + 1), []);

  useEffect(() => {
    let current = true;
    setBoard(null);
    setError(null);
    getBoard(quiz, period)
      .then((b) => current && setBoard(b))
      .catch((e) => current && setError(e));
    return () => {
      current = false;
    };
  }, [quiz, period, tries]);

  const outside = board?.me && !board.rows.some((r) => r.me) ? board.me : null;
  return (
    <Screen area="interview">
      <ArenaHeader title={t('arena.ranking')} />
      <View style={styles.tabs}>
        <Tabs options={ARENA_QUIZZES} value={quiz} onChange={setQuiz} label={(q) => t(`arena.quiz.${q}`)} />
        <Tabs options={ARENA_PERIODS} value={period} onChange={setPeriod} label={(p) => t(`arena.period.${p}`)} />
        {(period === 'month' || period === 'all') && (
          <Text variant="caption" color={colors.textMuted} style={styles.hint}>
            {t(period === 'month' ? 'arena.monthHint' : 'arena.allHint')}
          </Text>
        )}
      </View>
      <FlatList
        data={board?.rows ?? []}
        keyExtractor={(r) => r.name}
        renderItem={({ item }) => <Row r={item} onProof={setProofOf} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          error ? (
            <ArenaErrorCard error={error} onRetry={retry} />
          ) : board ? (
            <Text color={colors.textMuted} style={styles.center}>
              {t('arena.empty')}
            </Text>
          ) : (
            <ActivityIndicator color={colors.primary} style={styles.center} />
          )
        }
      />
      {outside && board && (
        <View style={styles.mine}>
          <Text variant="bodyBold">{t('arena.place', { n: outside.place, m: board.players })}</Text>
          <Text variant="bodyBold">{t('arena.points', { n: outside.points })}</Text>
        </View>
      )}
      {proofOf && <ProofSheet name={proofOf} onClose={() => setProofOf(null)} />}
    </Screen>
  );
}

function Tabs<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: (v: T) => string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(o);
            }}
            style={[styles.chip, on && styles.chipOn]}>
            <Text variant="small" color={on ? onColor(colors.primary) : colors.text} style={styles.bold}>
              {label(o)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Players with a banner show it behind their row. Tapping it proves that it was really won. */
function Row({ r, onProof }: { r: BoardRow; onProof: (name: string) => void }) {
  const t = useT();
  const title = itemLabel('title', r.title);
  // On a banner the text is light in every theme.
  const ink = r.banner ? '#FFFFFF' : colors.text;
  const muted = r.banner ? '#E4DFE8' : colors.textMuted;
  return (
    <Pressable
      accessible
      accessibilityRole={r.banner ? 'button' : undefined}
      accessibilityHint={r.banner ? t('arena.proof.show') : undefined}
      disabled={!r.banner}
      onPress={() => {
        tap();
        onProof(r.name);
      }}
      style={[styles.row, r.me && styles.rowMe, !!r.banner && styles.rowBanner]}>
      {r.banner && (
        <>
          <ArenaBanner item={r.banner} still style={styles.behind} />
          <View style={[styles.behind, styles.scrim]} />
        </>
      )}
      <Text variant="h3" color={r.place <= 3 ? (r.banner ? '#FFC94D' : colors.gold) : muted} style={styles.place}>
        {r.place}
      </Text>
      <PlayerAvatar figure={r.figure} frame={r.frame} size={r.banner ? 52 : 42} still crown={r.crown} />
      <View style={styles.flex}>
        <Text variant="bodyBold" color={ink} numberOfLines={1}>
          {r.me ? `${r.name} (${t('arena.you')})` : r.name}
        </Text>
        {title && (
          <Text variant="caption" color={muted} numberOfLines={1}>
            {t(title)}
          </Text>
        )}
      </View>
      <Text variant="bodyBold" color={ink} accessibilityLabel={t('arena.points', { n: r.points })}>
        {r.points}
      </Text>
    </Pressable>
  );
}

const styles = themed(() => StyleSheet.create({
  tabs: { gap: spacing.sm, paddingVertical: spacing.sm },
  chips: { gap: spacing.sm, paddingHorizontal: spacing.lg },
  chip: {
    minHeight: minTouch,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  bold: { fontWeight: '700' },
  hint: { paddingHorizontal: spacing.lg },
  list: { padding: spacing.lg, gap: spacing.sm },
  center: { textAlign: 'center', marginTop: spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  rowBanner: { minHeight: 92, overflow: 'hidden' },
  behind: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: undefined, aspectRatio: undefined, borderRadius: 0 },
  scrim: { backgroundColor: 'rgba(0,0,0,0.42)' },
  rowMe: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  place: { minWidth: 34, textAlign: 'center', fontVariant: ['tabular-nums'] },
  flex: { flex: 1 },
  mine: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.lg, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
}));
