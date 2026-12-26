// Arena start page, the trading floors of the tower: the player's desk, one floor per quiz and
// the banners of the month hanging on the facade.
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArenaBanner, ArenaErrorCard, QUIZ_ICON } from '@/components/arena';
import { Confetti } from '@/components/effects';
import { CREW_RATIO, Sprite, type CrewId } from '@/components/Sprite';
import { Crew, Desk, Plate, Sky, WindowView, useSkyPhase } from '@/components/tower';
import { Button, PopIn, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { useT } from '@/i18n';
import { equip, getArena, markRewardsSeen, type ArenaState, type QuizState } from '@/lib/arena';
import { bannerParts, itemLabel, lookName, timeLeft } from '@/lib/arenaUi';
import { useAuth } from '@/lib/auth';
import { useSoundOnMount } from '@/lib/sounds';
import { useTabBarInset } from '@/lib/tabInset';
import { LAMP_INK, LAMP_ROOM, SKY, WALLS, colors, minTouch, radius, skin, spacing, themed } from '@/theme';

export default function Arena() {
  if (!FLAGS.arena) return <Redirect href="/(tabs)/learn" />;
  return <ArenaHome />;
}

function ArenaHome() {
  const t = useT();
  const inset = useTabBarInset();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const phase = useSkyPhase();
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

  // One main button per screen: the first quiz that can still be played.
  const mainQuiz = state?.quizzes.find((q) => q.status !== 'done')?.quiz;
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style={phase === 'day' ? 'dark' : 'light'} />}
      <Sky />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Text variant="display" color={SKY[phase].ink}>
            {t('arena.title')}
          </Text>
          <Text color={SKY[phase].ink}>{t('arena.sub')}</Text>
        </View>

        <View style={styles.cornice} />
        <View style={[styles.front, { paddingBottom: inset + spacing.xl }]}>
          {!session ? (
            <View style={[styles.floor, styles.card]}>
              <Text color={LAMP_INK}>{t('arena.signIn')}</Text>
              <Button title={t('common.createAccount')} onPress={() => router.push('/sign-up')} />
              <Button title={t('common.signIn')} kind="secondary" onPress={() => router.push('/sign-in')} />
            </View>
          ) : error ? (
            <View style={[styles.floor, styles.card]}>
              <ArenaErrorCard error={error} onRetry={load} />
            </View>
          ) : !state ? (
            <ActivityIndicator color="#FFFFFF" style={styles.loading} />
          ) : (
            <>
              {state.player && <PlayerDesk player={state.player} />}
              {state.quizzes.map((q, i) => (
                <QuizFloor key={q.quiz} q={q} wall={WALLS[i % WALLS.length]} main={q.quiz === mainQuiz} />
              ))}
            </>
          )}

          <View style={styles.prizes}>
            <Text variant="h2" color="#FFFFFF">
              {t('arena.prizesTitle')}
            </Text>
            {state && (
              <>
                <ArenaBanner item={`${state.look}-1`} style={styles.hung} />
                <View style={styles.row}>
                  {[2, 3].map((n) => (
                    <View key={n} style={styles.flex}>
                      <ArenaBanner item={`${state.look}-${n}`} still style={styles.hung} />
                    </View>
                  ))}
                </View>
                <Text variant="bodyBold" color="#FFFFFF">
                  {lookName(state.look, t)}: {t('arena.bannerOnly')}
                </Text>
              </>
            )}
            <Text color="#FFFFFF">{t('arena.prizesText')}</Text>
          </View>
        </View>
      </ScrollView>
      {!!state?.news.length && <News news={state.news} figure={state.player?.figure ?? 'bix'} onClose={closeNews} />}
    </View>
  );
}

/** The player at their desk, with the banner they wear on the wall. Opens the player page. */
function PlayerDesk({ player }: { player: NonNullable<ArenaState['player']> }) {
  const t = useT();
  const title = itemLabel('title', player.title);
  const crewH = player.figure === 'nova' ? 84 : player.figure === 'bix' ? 104 : 124;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('arena.yourPlayer')}: ${player.name}`}
      onPress={() => {
        tap();
        router.push('/arena/player');
      }}
      style={({ pressed }) => [styles.floor, styles.desk, pressed && styles.pressed]}>
      <WindowView height={104} style={styles.window}>
        {player.banner && <ArenaBanner item={player.banner} style={styles.wall} />}
      </WindowView>
      <Crew pose={`${player.figure}-happy`} height={crewH} style={[styles.crew, { bottom: player.figure === 'nova' || player.figure === 'bix' ? 22 : 4 }]} />
      <Desk width={132} height={30} style={styles.deskFront} />
      <View style={styles.sign}>
        <Plate>{player.name}</Plate>
        <Plate>{t(title ?? 'arena.yourPlayer')}</Plate>
      </View>
      <View style={styles.open}>
        <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
      </View>
    </Pressable>
  );
}

/** One quiz, one trading floor. */
function QuizFloor({ q, wall, main }: { q: QuizState; wall: string; main: boolean }) {
  const t = useT();
  const left = timeLeft(q.endsAt, Date.now());
  const play = () => router.push({ pathname: '/arena/[quiz]', params: { quiz: q.quiz } });
  return (
    <View style={[styles.floor, styles.card, { backgroundColor: main ? LAMP_ROOM : wall }]}>
      <View style={styles.row}>
        <View style={styles.badge}>
          <Ionicons name={QUIZ_ICON[q.quiz]} size={22} color="#FFFFFF" />
        </View>
        <View style={styles.flex}>
          <Text variant="h3" color={LAMP_INK}>
            {t(`arena.quiz.${q.quiz}`)}
          </Text>
          <Text variant="small" color={LAMP_INK}>
            {t(`arena.quizSub.${q.quiz}`)}
          </Text>
        </View>
        <Plate>{left.days ? t('arena.endsDays', { d: left.days, h: left.hours }) : t('arena.endsHours', { h: left.hours })}</Plate>
      </View>
      <View style={styles.row}>
        {q.status === 'done' ? (
          <View style={[styles.flex, styles.row, styles.score]}>
            <Ionicons name="checkmark-circle" size={20} color={LAMP_INK} />
            <Text variant="bodyBold" color={LAMP_INK}>
              {t('arena.points', { n: q.score ?? 0 })}
            </Text>
          </View>
        ) : (
          <Button title={t(q.status === 'open' ? 'arena.play' : 'arena.resume')} kind={main ? 'primary' : 'secondary'} onPress={play} style={styles.flex} />
        )}
        <Button
          title={t('arena.ranking')}
          kind="secondary"
          onPress={() => router.push({ pathname: '/arena/ranking', params: { quiz: q.quiz } })}
          style={styles.flex}
        />
      </View>
    </View>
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
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingTop: spacing.lg, paddingHorizontal: spacing.lg, width: '100%', maxWidth: 480, alignSelf: 'center' },
  head: { gap: spacing.xs, marginBottom: spacing.lg, paddingHorizontal: spacing.xs },
  cornice: { height: 14, marginHorizontal: -8, backgroundColor: skin.stone },
  front: { flexGrow: 1, borderLeftWidth: 7, borderRightWidth: 7, borderColor: skin.stone, backgroundColor: skin.steel },
  floor: { borderBottomWidth: 7, borderColor: skin.stone, backgroundColor: LAMP_ROOM, overflow: 'hidden' },
  desk: { height: 146 },
  window: { position: 'absolute', left: spacing.md, right: spacing.md, top: spacing.md, borderWidth: 6 },
  wall: { width: '100%', height: '100%', aspectRatio: undefined, borderRadius: 0 },
  crew: { position: 'absolute', right: 52 },
  deskFront: { position: 'absolute', right: 0, bottom: 0 },
  sign: { position: 'absolute', left: spacing.xs, bottom: spacing.xs, gap: 3, maxWidth: '58%' },
  open: { position: 'absolute', right: spacing.sm, top: spacing.sm, width: 28, height: 28, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steel },
  badge: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steel },
  prizes: { gap: spacing.md, padding: spacing.md, paddingTop: spacing.lg },
  hung: { borderRadius: 0, borderWidth: 5, borderColor: skin.stone },
  loading: { marginVertical: spacing.xl },
  card: { gap: spacing.md, padding: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  score: { gap: spacing.sm, minHeight: minTouch },
  flex: { flex: 1 },
  pressed: { opacity: 0.8 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, backgroundColor: 'rgba(5,10,25,0.72)' },
  dialog: { width: '100%', maxWidth: 380, alignItems: 'center', gap: spacing.md, padding: spacing.xl, borderRadius: radius.lg, backgroundColor: colors.surface },
  cheer: { position: 'absolute', left: -spacing.md, bottom: -spacing.sm, height: '100%', aspectRatio: CREW_RATIO },
  wide: { alignSelf: 'stretch' },
  center: { textAlign: 'center' },
}));
