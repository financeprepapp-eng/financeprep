// The player: rolled name, figure, visibility in the ranking and the customizations won.
import { Ionicons } from '@expo/vector-icons';
import { Redirect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { ArenaErrorCard, ArenaHeader, PlayerAvatar, QUIZ_ICON, quizColor } from '@/components/arena';
import { Sprite, type CrewId } from '@/components/Sprite';
import { Button, Card, Screen, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { useT } from '@/i18n';
import { equip, getArena, updatePlayer, type ArenaState } from '@/lib/arena';
import { ARENA_FLAMES, ARENA_ITEMS, itemLabel, type ArenaQuiz, type FlameItem, type FrameItem } from '@/lib/arenaUi';
import { colors, radius, spacing, themed } from '@/theme';

const FIGURES: CrewId[] = ['bix', 'ava', 'kai', 'nova', 'rio', 'theo'];

export default function PlayerScreen() {
  if (!FLAGS.arena) return <Redirect href="/(tabs)/learn" />;
  return <Player />;
}

function Player() {
  const t = useT();
  const [state, setState] = useState<ArenaState | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback((job: () => Promise<ArenaState>) => {
    setBusy(true);
    setError(null);
    job()
      .then(setState)
      .catch(setError)
      .finally(() => setBusy(false));
  }, []);
  const load = useCallback(() => run(getArena), [run]);
  useEffect(load, [load]);

  const p = state?.player;
  const title = p && itemLabel('title', p.title);
  return (
    <Screen area="profile">
      <ArenaHeader title={t('arena.yourPlayer')} />
      <ScrollView contentContainerStyle={styles.content}>
        {!!error && <ArenaErrorCard error={error} onRetry={load} />}
        {!p ? (
          !error && <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <View style={styles.hero}>
              <PlayerAvatar figure={p.figure} frame={p.frame} size={132} />
              <Text variant="title">{p.name}</Text>
              {title && <Text color={colors.textMuted}>{t(title)}</Text>}
              <Button title={t('arena.newName')} kind="secondary" icon="dice" disabled={busy} onPress={() => run(() => updatePlayer({ reroll: true }))} />
            </View>

            <Card style={styles.card}>
              <Text variant="h3">{t('arena.figure')}</Text>
              <View style={styles.grid}>
                {FIGURES.map((f) => (
                  <Pressable
                    key={f}
                    accessibilityRole="radio"
                    accessibilityLabel={f}
                    accessibilityState={{ selected: f === p.figure }}
                    disabled={busy}
                    onPress={() => {
                      tap();
                      run(() => updatePlayer({ figure: f }));
                    }}
                    style={[styles.figure, f === p.figure && styles.on]}>
                    <PlayerAvatar figure={f} frame={null} size={60} still />
                  </Pressable>
                ))}
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.row}>
                <Text variant="bodyBold" style={styles.flex}>
                  {t('arena.showMe')}
                </Text>
                <Switch
                  accessibilityLabel={t('arena.showMe')}
                  value={p.visible}
                  disabled={busy}
                  onValueChange={(visible) => run(() => updatePlayer({ visible }))}
                  trackColor={{ true: colors.primary, false: colors.borderStrong }}
                />
              </View>
              <Text variant="small" color={colors.textMuted}>
                {t(p.visible ? 'arena.showMeHint' : 'arena.hidden')}
              </Text>
            </Card>

            <Card style={styles.card}>
              <Text variant="h3">{t('arena.customize')}</Text>
              <View style={styles.grid}>
                {ARENA_ITEMS.map((x) => {
                  const won = state.items.some((i) => i.kind === x.kind && i.item === x.item);
                  const worn = p[x.kind] === x.item;
                  return (
                    <Pressable
                      key={`${x.kind}-${x.item}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: worn, disabled: !won }}
                      disabled={!won || busy}
                      onPress={() => {
                        tap();
                        run(() => equip(x.kind, worn ? null : x.item));
                      }}
                      style={[styles.item, worn && styles.on]}>
                      <View style={[styles.pic, !won && styles.dim]}>
                        {x.kind === 'frame' ? (
                          <PlayerAvatar figure={p.figure} frame={x.item as FrameItem} size={52} still />
                        ) : x.kind === 'flame' ? (
                          <Sprite play={[{ clip: ARENA_FLAMES[x.item as FlameItem] }]} still={!won} style={styles.flame} />
                        ) : (
                          <Ionicons name={QUIZ_ICON[x.item as ArenaQuiz]} size={34} color={quizColor(x.item as ArenaQuiz)} />
                        )}
                      </View>
                      <Text variant="caption" style={styles.center}>
                        {t(x.label)}
                      </Text>
                      {!won && (
                        <View style={styles.lock}>
                          <Ionicons name="lock-closed" size={11} color={colors.textMuted} />
                          <Text variant="caption" color={colors.textMuted} style={styles.center}>
                            {t(x.how)}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  figure: { padding: spacing.sm, borderRadius: radius.lg, borderWidth: 2, borderColor: 'transparent' },
  on: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  item: {
    flexGrow: 1,
    flexBasis: '30%',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
  },
  pic: { height: 60, alignItems: 'center', justifyContent: 'center' },
  dim: { opacity: 0.35 },
  flame: { width: 60, height: 60 },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 },
  center: { textAlign: 'center', flexShrink: 1 },
}));
