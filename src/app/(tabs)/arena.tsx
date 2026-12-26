// Arena start page: the four quizzes of the week, the player and what can be won.
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ArenaBanner, ArenaErrorCard, PlayerAvatar, QUIZ_ICON, quizColor } from '@/components/arena';
import { Confetti } from '@/components/effects';
import { CREW_RATIO, Sprite, type CrewId } from '@/components/Sprite';
import { Button, Card, FadeIn, IconBadge, PopIn, Screen, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { useT } from '@/i18n';
import { equip, getArena, markRewardsSeen, type ArenaState, type QuizState } from '@/lib/arena';
import { bannerParts, itemLabel, lookName, timeLeft } from '@/lib/arenaUi';
import { useAuth } from '@/lib/auth';
import { useSoundOnMount } from '@/lib/sounds';
import { useTabBarInset } from '@/lib/tabInset';
import { colors, minTouch, radius, spacing, themed } from '@/theme';

export default function Arena() {
  if (!FLAGS.arena) return <Redirect href="/(tabs)/learn" />;
  return <ArenaHome />;
}

function ArenaHome() {
  const t = useT();
  const inset = useTabBarInset();
  const { session } = useAuth();
  const [state, setState] = useState<ArenaState | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(() => {
    if (!session) return;
    getArena()
      .then((s) => {
        setState(s);
        setError(null);
      })
      .catch(setError);
  }, [session]);
  useFocusEffect(load);

  const closeNews = (putOn: boolean) => {
    if (!state) return;
    const news = state.news;
    setState({ ...state, news: [] });
    markRewardsSeen().catch(() => {});
    if (!putOn) return;
    // One of each kind, best place first (the server sorts them that way).
    const best = news.filter((x, i) => news.findIndex((y) => y.kind === x.kind) === i);
    best
      .reduce<Promise<ArenaState | null>>((before, x) => before.then(() => equip(x.kind, x.item)), Promise.resolve(null))
      .then((s) => s && setState({ ...s, news: [] }))
      .catch(setError);
  };

  return (
    <Screen area="interview" edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, inset ? { paddingBottom: inset + spacing.xl } : null]}>
        <View style={styles.gapXs}>
          <Text variant="title">{t('arena.title')}</Text>
          <Text color={colors.textMuted}>{t('arena.sub')}</Text>
        </View>

        {!session ? (
          <Card style={styles.card}>
            <Text>{t('arena.signIn')}</Text>
            <Button title={t('common.createAccount')} onPress={() => router.push('/sign-up')} />
            <Button title={t('common.signIn')} kind="ghost" onPress={() => router.push('/sign-in')} />
          </Card>
        ) : error ? (
          <ArenaErrorCard error={error} onRetry={load} />
        ) : !state ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <>
            {state.player && <PlayerCard player={state.player} />}
            {state.quizzes.map((q, i) => (
              <FadeIn key={q.quiz} delay={i * 60}>
                <QuizCard q={q} />
              </FadeIn>
            ))}
          </>
        )}

        <Card style={styles.card}>
          <Text variant="h3">{t('arena.prizesTitle')}</Text>
          {state && (
            <>
              <ArenaBanner item={`${state.look}-1`} />
              <View style={styles.row}>
                {[2, 3].map((n) => (
                  <View key={n} style={styles.flex}>
                    <ArenaBanner item={`${state.look}-${n}`} still />
                  </View>
                ))}
              </View>
              <Text variant="bodyBold">
                {lookName(state.look, t)}: {t('arena.bannerOnly')}
              </Text>
            </>
          )}
          <Text color={colors.textMuted}>{t('arena.prizesText')}</Text>
        </Card>
      </ScrollView>
      {!!state?.news.length && <News news={state.news} figure={state.player?.figure ?? 'bix'} onClose={closeNews} />}
    </Screen>
  );
}

function PlayerCard({ player }: { player: NonNullable<ArenaState['player']> }) {
  const t = useT();
  const title = itemLabel('title', player.title);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('arena.yourPlayer')}: ${player.name}`}
      onPress={() => {
        tap();
        router.push('/arena/player');
      }}
      style={({ pressed }) => [styles.player, pressed && styles.pressed]}>
      <PlayerAvatar figure={player.figure} frame={player.frame} size={56} still crown={player.crown} />
      <View style={styles.flex}>
        <Text variant="h3">{player.name}</Text>
        <Text variant="small" color={colors.textMuted}>
          {t(title ?? 'arena.yourPlayer')}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </Pressable>
  );
}

function QuizCard({ q }: { q: QuizState }) {
  const t = useT();
  const color = quizColor(q.quiz);
  const left = timeLeft(q.endsAt, Date.now());
  const play = () => router.push({ pathname: '/arena/[quiz]', params: { quiz: q.quiz } });
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <IconBadge name={QUIZ_ICON[q.quiz]} color={color} />
        <View style={styles.flex}>
          <Text variant="h3">{t(`arena.quiz.${q.quiz}`)}</Text>
          <Text variant="small" color={colors.textMuted}>
            {t(`arena.quizSub.${q.quiz}`)}
          </Text>
        </View>
      </View>
      <View style={styles.row}>
        {q.status === 'done' ? (
          <View style={[styles.flex, styles.row, styles.score]}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <Text variant="bodyBold">{t('arena.points', { n: q.score ?? 0 })}</Text>
          </View>
        ) : (
          <Button title={t(q.status === 'open' ? 'arena.play' : 'arena.resume')} color={color} onPress={play} style={styles.flex} />
        )}
        <Button
          title={t('arena.ranking')}
          kind="secondary"
          onPress={() => router.push({ pathname: '/arena/ranking', params: { quiz: q.quiz } })}
          style={styles.flex}
        />
      </View>
      <Text variant="caption" color={colors.textMuted}>
        {left.days ? t('arena.endsDays', { d: left.days, h: left.hours }) : t('arena.endsHours', { h: left.hours })}
      </Text>
    </Card>
  );
}

function News({ news, figure, onClose }: { news: ArenaState['news']; figure: CrewId; onClose: (putOn: boolean) => void }) {
  const t = useT();
  useSoundOnMount('levelUp');
  const banner = news.find((x) => x.kind === 'banner');
  const quizzes = news.filter((x, i) => news.findIndex((y) => y.quiz === x.quiz) === i);
  return (
    <Modal transparent animationType="fade" onRequestClose={() => onClose(false)}>
      <View style={styles.backdrop}>
        <Confetti />
        <PopIn style={styles.dialog}>
          {banner ? (
            <View style={styles.wide}>
              <ArenaBanner item={banner.item} />
              <Sprite play={[{ clip: `${figure}-cheer` }]} style={styles.cheer} />
            </View>
          ) : (
            <Ionicons name="trophy" size={56} color={colors.gold} />
          )}
          <Text variant="title" style={styles.center}>
            {t('arena.wonTitle')}
          </Text>
          {quizzes.map((x) => (
            <Text key={x.quiz} style={styles.center}>
              {t('arena.wonText', { n: x.place, quiz: t(`arena.quiz.${x.quiz}`) })}
            </Text>
          ))}
          {news.filter((x, i) => news.findIndex((y) => y.kind === x.kind && y.item === x.item) === i).map((x) => {
            const label = itemLabel(x.kind, x.item);
            return (
              <Text key={`${x.quiz}-${x.kind}`} variant="bodyBold" style={styles.center}>
                {label ? t(label) : t('arena.bannerName', { look: lookName(bannerParts(x.item).look, t), n: x.place })}
              </Text>
            );
          })}
          <Button title={t('arena.putOn')} onPress={() => onClose(true)} style={styles.wide} />
          <Button title={t('common.close')} kind="ghost" onPress={() => onClose(false)} />
        </PopIn>
      </View>
    </Modal>
  );
}

const styles = themed(() => StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  gapXs: { gap: spacing.xs },
  loading: { marginVertical: spacing.xl },
  card: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  score: { gap: spacing.sm, minHeight: minTouch },
  flex: { flex: 1 },
  player: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(5,10,25,0.72)' },
  dialog: { width: '100%', maxWidth: 380, alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.lg, backgroundColor: colors.surface },
  cheer: { position: 'absolute', left: -spacing.md, bottom: -spacing.sm, height: '100%', aspectRatio: CREW_RATIO },
  wide: { alignSelf: 'stretch' },
  center: { textAlign: 'center' },
}));
