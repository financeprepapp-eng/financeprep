import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CREW_RATIO, Sprite, type Clip, type CrewId, type Sequence } from '@/components/Sprite';
import { Confetti } from '@/components/effects';
import { Sky } from '@/components/tower';
import { NightTower, Say } from '@/components/tower/NightTower';
import { streakPanes } from '@/components/tower/streakPanes';
import { Button, FadeIn, PopIn, Text, nativeDriver } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { nextLesson } from '@/content';
import { knownLessons } from '@/content/backgrounds';
import { useT, type MessageKey } from '@/i18n';
import { ARENA_FLAMES } from '@/lib/arenaUi';
import { dayKey } from '@/lib/date';
import { haptics } from '@/lib/haptics';
import { useReducedMotion } from '@/lib/motion';
import { useSoundOnMount, type SoundName } from '@/lib/sounds';
import {
  FREEZE_EVERY,
  MAX_FREEZES,
  flameTier,
  freezesOf,
  useProgress,
  visibleStreak,
  type FlameTier,
} from '@/store/progress';
import { useArenaLook } from '@/store/arena';
import { LAMP, LAMP_INK, LAMP_ROOM, SKY, skin, themed } from '@/theme';

// Streak moments. `scene` picks one:
//   plus       after the first lesson of the day        freeze     a freeze covered missed days
//   milestone  30, 100 or 365 days                      risk       evening, no lesson yet today
//   status     opened from the flame in the stats bar
// All of them show the learner's own tower at night: one window per day (see NightTower).
const SCENES = ['plus', 'milestone', 'freeze', 'risk', 'status'] as const;
type Scene = (typeof SCENES)[number];

// Always night here, in light and dark mode.
const INK = SKY.night.ink;
const ICE = '#8CCBEF';
const FLAME: Record<FlameTier, Clip> = { fire: 'flame-idle', blue: 'flame-blue', violet: 'flame-violet' };
const CREW: CrewId[] = ['bix', 'ava', 'kai', 'nova', 'rio', 'theo'];
const SAY: MessageKey[] = ['streak.say1', 'streak.say2', 'streak.say3'];
const CHEER_MS = 1850;
// `at` lines the sound's main hit up with the number jump, the flame burst or the freeze clip.
const SOUND: Partial<Record<Scene, { name: SoundName; at: number }>> = {
  plus: { name: 'streakPlusOne', at: 250 },
  milestone: { name: 'streakMilestone', at: 700 },
  freeze: { name: 'streakFreeze', at: 900 },
};

function toLearn() {
  if (router.canGoBack()) router.back();
  else router.replace('/learn');
}

export default function StreakScreen() {
  const t = useT();
  const params = useLocalSearchParams<{ scene?: string; next?: string; xp?: string; freeze?: string }>();
  const scene: Scene = SCENES.find((x) => x === params.scene) ?? 'status';
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const streak = useProgress((s) => s.streak);
  const lessonsDone = useProgress((s) => s.lessonsDone);
  const dailyXp = useProgress((s) => s.dailyXp);
  const days = visibleStreak(streak);
  const freezes = freezesOf(streak);
  // Short phones show one week less and lower windows.
  const room = height - insets.top - insets.bottom;
  const small = room < 700;
  const { past, week } = useMemo(
    () => streakPanes(streak, lessonsDone ?? {}, dailyXp ?? {}, dayKey(), small ? 3 : 4),
    [streak, lessonsDone, dailyXp, small]
  );
  const tier = flameTier(days);
  // A flame colour won in the Arena replaces the one of the streak length.
  const worn = useArenaLook((s) => s.flame);
  const flameClip = (FLAGS.arena && worn && ARENA_FLAMES[worn]) || FLAME[tier];

  const flame = Math.round(Math.min(118, room * 0.135));
  const towerW = Math.min(width - 40, 440);
  // Smaller numbers on short phones, so nothing overlaps.
  const scale = Math.min(1, room / 760);

  useEffect(() => {
    if (scene === 'plus' || scene === 'milestone' || scene === 'freeze') haptics.success();
  }, [scene]);

  const sound = SOUND[scene];
  useSoundOnMount(sound?.name ?? null, sound?.at);

  const leave = () => {
    if (params.next === 'reminder') router.replace({ pathname: '/reminder', params: { xp: params.xp ?? '0' } });
    else toLearn();
  };
  const startLesson = () => {
    const s = useProgress.getState();
    const path = s.activePath ?? s.paths[0];
    const next = path
      ? nextLesson(path, (id) => !!s.completed[id], {
          skipFoundations: s.plan.skipFoundations,
          branch: s.plan.branch,
          known: knownLessons(s.plan.background, s.diagnostic?.weak),
        })
      : null;
    if (next) router.replace({ pathname: '/lesson/[id]', params: { id: next } });
    else toLearn();
  };
  const share = () => {
    Share.share({ message: t('streak.shareText', { n: days }) }).catch(() => {});
  };

  const coach = CREW[Math.max(0, days - 1) % CREW.length];
  const big = (value: ReactNode, full = 92) => {
    const size = Math.round(full * scale);
    return (
      <Text variant="display" maxFontSizeMultiplier={1} style={[styles.number, { fontSize: size, lineHeight: Math.round(size * 1.12) }]} color={INK}>
        {value}
      </Text>
    );
  };
  const label = (text: string) => (
    <Text variant="title" color={INK} maxFontSizeMultiplier={1.25} style={[small && styles.labelSmall, scene === 'milestone' && styles.center]}>
      {text}
    </Text>
  );
  const tower = (play: Sequence, say: string, extra: ReactNode, switchOn?: number) => (
    <NightTower
      past={past}
      week={week}
      play={play}
      switchOn={switchOn}
      width={towerW}
      paneHeight={small ? 22 : Math.max(22, Math.min(36, (room - 640) * 0.16 + 20))}
      weekHeight={small ? 92 : Math.max(112, Math.min(176, 112 + (room - 740) * 0.6))}
      say={
        <PopIn delay={play.length > 1 ? 1750 : 500}>
          <Say>{say}</Say>
        </PopIn>
      }>
      {extra}
    </NightTower>
  );

  let top: ReactNode;
  let stage: ReactNode;
  let footer: ReactNode = <Button title={t('common.continue')} onPress={leave} />;

  if (scene === 'plus') {
    // Only when a freeze was really added: at the cap of two, day 14 earns none.
    const earned = params.freeze === '1';
    const say = days === 1 ? 'streak.sayFirst' : days === 7 ? 'streak.sayWeek' : SAY[days % SAY.length];
    top = (
      <>
        <View style={styles.count}>
          <CountStep from={Math.max(0, days - 1)} to={days} delay={500} render={(n) => big(n)} />
          <Sprite play={[{ clip: 'flame-start', ms: 1650 }, { clip: flameClip }]} style={{ width: flame, height: flame }} />
        </View>
        {label(t(days === 1 ? 'streak.lightFirst' : 'streak.lightDays'))}
      </>
    );
    stage = tower(
      [{ clip: `${coach}-idle`, ms: 1150 }, { clip: `${coach}-cheer`, ms: CHEER_MS }, { clip: `${coach}-idle` }],
      t(say),
      earned && (
        <PopIn delay={1900}>
          <Pill icon="snow" text={t('streak.freezeEarned', { n: freezes, max: MAX_FREEZES })} />
        </PopIn>
      ),
      500
    );
  } else if (scene === 'status') {
    top = (
      <>
        <View style={styles.count}>
          {big(days)}
          <Sprite play={[{ clip: days ? flameClip : 'flame-risk' }]} style={{ width: flame, height: flame }} />
        </View>
        {label(t(days === 0 ? 'streak.lightOff' : days === 1 ? 'streak.lightFirst' : 'streak.lightDays'))}
      </>
    );
    stage = tower(
      [{ clip: `${coach}-idle` }],
      t('streak.sayFreeze', { n: FREEZE_EVERY }),
      <Pill icon="snow" text={t('streak.freezes', { n: freezes, max: MAX_FREEZES })} />
    );
  } else if (scene === 'freeze') {
    top = (
      <>
        <View style={styles.count}>
          {big(days)}
          <Sprite
            play={[{ clip: flameClip, ms: 900 }, { clip: 'flame-freeze', ms: 1250 }, { clip: 'flame-frozen' }]}
            style={{ width: flame, height: flame }}
          />
        </View>
        {label(t('streak.frozenTitle'))}
      </>
    );
    stage = tower(
      [{ clip: 'nova-idle' }],
      t('streak.sayFrozen'),
      <Pill icon="snow" text={t('streak.freezes', { n: freezes, max: MAX_FREEZES })} />
    );
  } else if (scene === 'risk') {
    top = (
      <>
        <View style={styles.count}>
          <Countdown render={(time) => big(time, 62)} />
          <Sprite play={[{ clip: 'flame-risk' }]} style={{ width: flame, height: flame }} />
        </View>
        {label(t(freezes > 0 ? 'streak.riskFreeze' : 'streak.riskTitle'))}
        <Text variant="small" color={INK} maxFontSizeMultiplier={1.5}>
          {t('streak.riskSub', { n: days })}
        </Text>
      </>
    );
    stage = tower([{ clip: 'bix-sad' }], t('streak.sayRisk'), null);
    footer = <Button title={t('streak.riskStart')} icon="play" onPress={startLesson} />;
  } else {
    const before: Clip = days >= 365 ? 'flame-violet' : days >= 100 ? 'flame-blue' : 'flame-idle';
    top = (
      <>
        <Burst>
          <Sprite play={[{ clip: before, ms: 1100 }, { clip: flameClip }]} style={{ width: flame * 1.35, height: flame * 1.35 }} />
        </Burst>
        <CountStep from={Math.max(0, days - 1)} to={days} delay={1100} render={(n) => big(n, 104)} />
        <FadeIn delay={1300}>{label(t(tier === 'fire' || days >= 365 ? 'streak.milestone' : tier === 'blue' ? 'streak.milestoneBlue' : 'streak.milestoneViolet'))}</FadeIn>
      </>
    );
    // The party is on the top floor: a lit room with the crew, the flame colors on the wall below.
    const crewH = Math.min(210, room * 0.24);
    stage = (
      <View style={[styles.party, { width: towerW }]}>
        <View style={styles.cornice} />
        <View style={styles.front}>
          <View style={[styles.hall, { height: crewH }]}>
            {(['ava', 'theo', 'rio'] as const).map((c, i) => (
              <Sprite
                key={c}
                play={[{ clip: `${c}-idle`, ms: 1300 + i * 160 }, { clip: `${c}-cheer`, ms: CHEER_MS }, { clip: `${c}-idle`, ms: 400 }, { clip: `${c}-cheer`, ms: CHEER_MS }, { clip: `${c}-idle` }]}
                style={[styles.trioOne, { height: crewH * 1.12, width: crewH * 1.12 * CREW_RATIO }]}
              />
            ))}
          </View>
          <View style={styles.tiers}>
            {([['fire', 7], ['blue', 30], ['violet', 100]] as const).map(([k, n]) => (
              <View key={k} style={[styles.tier, k === tier && styles.tierOn]}>
                <Sprite play={[{ clip: FLAME[k] }]} style={styles.tierFlame} />
                <Text variant="bodyBold" color={k === tier ? LAMP_INK : INK} maxFontSizeMultiplier={1.2} style={styles.tierText}>
                  {t('streak.nDays', { n })}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
    footer = (
      <View style={styles.row}>
        <Button title={t('streak.share')} kind="secondary" icon="share-outline" onPress={share} style={styles.flex} />
        <Button title={t('common.continue')} onPress={leave} style={styles.flex} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <Sky phase="night" />
      {(scene === 'risk' || scene === 'status') && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={leave}
          hitSlop={8}
          style={[styles.close, { top: insets.top + 8 }]}>
          <Ionicons name="close" size={26} color={INK} />
        </Pressable>
      )}
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + (small ? 6 : 14) }]}
        alwaysBounceVertical={false}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.top, { width: towerW }, scene === 'milestone' && styles.topCenter]}>{top}</View>
        {stage}
      </ScrollView>
      {/* The ground floor goes on behind the main button. */}
      <View style={[styles.foot, { width: towerW, paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View>
      {scene === 'plus' && <Confetti count={40} delay={1100} />}
      {scene === 'milestone' && <Confetti count={60} delay={1150} />}
    </View>
  );
}

function Pill({ icon, text }: { icon: 'snow'; text: string }) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon} size={18} color={ICE} />
      <Text variant="small" color="#FFFFFF" maxFontSizeMultiplier={1.5} style={styles.pillText}>
        {text}
      </Text>
    </View>
  );
}

/** Shows `from`, then jumps to `to` with a bounce. */
function CountStep({ from, to, delay, render }: { from: number; to: number; delay: number; render: (n: number) => ReactNode }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(from);
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) {
      setN(to);
      return;
    }
    const id = setTimeout(() => {
      setN(to);
      haptics.impact('light');
      scale.setValue(0.5);
      Animated.spring(scale, { toValue: 1, friction: 4, tension: 110, useNativeDriver: nativeDriver }).start();
    }, delay);
    return () => clearTimeout(id);
  }, [reduced, to, delay, scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{render(n)}</Animated.View>;
}

/** Shrinks its child, then lets it burst out while the flame changes color. */
function Burst({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) return;
    const a = Animated.sequence([
      Animated.delay(300),
      Animated.timing(scale, { toValue: 0.76, duration: 780, easing: Easing.inOut(Easing.quad), useNativeDriver: nativeDriver }),
      Animated.spring(scale, { toValue: 1, friction: 3.5, tension: 120, useNativeDriver: nativeDriver }),
    ]);
    a.start();
    return () => a.stop();
  }, [reduced, scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

function untilMidnight(): string {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const s = Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}

function Countdown({ render }: { render: (time: string) => ReactNode }) {
  const [time, setTime] = useState(untilMidnight);
  useEffect(() => {
    const id = setInterval(() => setTime(untilMidnight()), 1000);
    return () => clearInterval(id);
  }, []);
  return <FadeIn>{render(time)}</FadeIn>;
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  close: { position: 'absolute', right: 12, zIndex: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1 },
  top: { alignSelf: 'center', gap: 2, paddingBottom: 16 },
  topCenter: { alignItems: 'center' },
  count: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  number: { letterSpacing: 0, fontVariant: ['tabular-nums'] },
  labelSmall: { fontSize: 23, lineHeight: 27 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillText: { fontWeight: '600', flexShrink: 1 },
  foot: {
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 6,
    backgroundColor: skin.steel,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderColor: skin.stone,
  },
  party: { flexGrow: 1, alignSelf: 'center' },
  cornice: { height: 10, marginHorizontal: -8, backgroundColor: skin.stone },
  front: { flexGrow: 1, borderLeftWidth: 5, borderRightWidth: 5, borderColor: skin.stone, backgroundColor: skin.steel },
  hall: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    overflow: 'hidden',
    backgroundColor: LAMP_ROOM,
    borderBottomWidth: 6,
    borderColor: skin.stone,
  },
  // The clips have empty space around the figure; this pulls it back in.
  trioOne: { marginHorizontal: -46, marginBottom: -9 },
  tiers: { flexDirection: 'row', gap: 8, padding: 12 },
  tier: { flex: 1, alignItems: 'center', paddingTop: 4, paddingBottom: 10, borderRadius: 4, backgroundColor: skin.steelSoft },
  tierOn: { backgroundColor: LAMP },
  tierFlame: { width: 60, height: 60 },
  tierText: { fontSize: 15, lineHeight: 19, textAlign: 'center' },
}));
