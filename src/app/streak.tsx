import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CREW_RATIO, Sprite, type Clip, type CrewId, type Sequence } from '@/components/Sprite';
import { Confetti } from '@/components/effects';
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
  streakWeek,
  useProgress,
  visibleStreak,
  type FlameTier,
  type WeekDay,
} from '@/store/progress';
import { useArenaLook } from '@/store/arena';

// Streak moments. `scene` picks one:
//   plus       after the first lesson of the day        freeze     a freeze covered missed days
//   milestone  30, 100 or 365 days                      risk       evening, no lesson yet today
//   status     opened from the flame in the stats bar
type Scene = 'plus' | 'milestone' | 'freeze' | 'risk' | 'status';

// Illustrated scenes keep their own colors in light and dark mode.
const NAVY = '#0E1A2E';
const LOOK: Record<Scene, { bg: [string, string]; ink: string; cta: string }> = {
  plus: { bg: ['#FFF6E6', '#FFD08A'], ink: NAVY, cta: '#B84A12' },
  status: { bg: ['#FFF6E6', '#FFD08A'], ink: NAVY, cta: '#B84A12' },
  milestone: { bg: ['#1B49C9', '#0B1E66'], ink: '#FFFFFF', cta: '#2A5BD7' },
  freeze: { bg: ['#BFE6FF', '#5AAEEA'], ink: '#0D2B4A', cta: '#14689F' },
  risk: { bg: ['#131C3D', '#33305F'], ink: '#FFFFFF', cta: '#2A5BD7' },
};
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
  const params = useLocalSearchParams<{ scene?: string; next?: string; xp?: string }>();
  const scene: Scene = params.scene && params.scene in LOOK ? (params.scene as Scene) : 'status';
  const look = LOOK[scene];
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const streak = useProgress((s) => s.streak);
  const lessonsDone = useProgress((s) => s.lessonsDone);
  const days = visibleStreak(streak);
  const freezes = freezesOf(streak);
  const week = useMemo(() => streakWeek(streak, lessonsDone ?? {}, dayKey()), [streak, lessonsDone]);
  const tier = flameTier(days);
  // A flame colour won in the Arena replaces the one of the streak length.
  const worn = useArenaLook((s) => s.flame);
  const flameClip = (FLAGS.arena && worn && ARENA_FLAMES[worn]) || FLAME[tier];

  const flame = Math.min(width * 0.62, height * 0.27);
  const crewH = Math.min(236, height * 0.27);
  // Smaller numbers on short phones, so nothing overlaps.
  const scale = Math.min(1, height / 800);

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
  const weekRow = <Week week={week} popToday={scene === 'plus'} />;
  const big = (value: ReactNode, full = 88) => {
    const size = Math.round(full * scale);
    return (
      <Text maxFontSizeMultiplier={1} style={[styles.number, { fontSize: size, lineHeight: size * 1.08 }]} color={look.ink}>
        {value}
      </Text>
    );
  };
  const label = (text: string) => (
    <Text variant="h2" color={look.ink} style={styles.center}>
      {text}
    </Text>
  );

  let top: ReactNode;
  let stage: ReactNode;
  let footer: ReactNode = <Button title={t('common.continue')} color={look.cta} textColor="#FFFFFF" onPress={leave} />;

  if (scene === 'plus') {
    const earned = days > 0 && days % FREEZE_EVERY === 0;
    const say = days === 1 ? 'streak.sayFirst' : days === 7 ? 'streak.sayWeek' : SAY[days % SAY.length];
    top = (
      <>
        <Sprite play={[{ clip: 'flame-start', ms: 1650 }, { clip: flameClip }]} style={{ width: flame, height: flame }} />
        <CountStep from={Math.max(0, days - 1)} to={days} delay={500} render={(n) => big(n)} />
        {label(days === 1 ? t('lesson.streakStarted') : t('streak.days'))}
        {weekRow}
        {earned && (
          <PopIn delay={1900}>
            <Pill icon="snow" text={t('streak.freezeEarned', { n: freezes, max: MAX_FREEZES })} />
          </PopIn>
        )}
      </>
    );
    stage = (
      <Stage height={crewH} say={t(say)} play={[{ clip: `${coach}-idle`, ms: 1150 }, { clip: `${coach}-cheer`, ms: CHEER_MS }, { clip: `${coach}-idle` }]} />
    );
  } else if (scene === 'status') {
    top = (
      <>
        <Sprite play={[{ clip: days ? flameClip : 'flame-risk' }]} style={{ width: flame, height: flame }} />
        {big(days)}
        {label(t('streak.days'))}
        {weekRow}
        <Pill icon="snow" text={t('streak.freezes', { n: freezes, max: MAX_FREEZES })} />
      </>
    );
    stage = <Stage height={crewH} say={t('streak.sayFreeze', { n: FREEZE_EVERY })} play={[{ clip: `${coach}-idle` }]} />;
  } else if (scene === 'freeze') {
    top = (
      <>
        <Sprite
          play={[{ clip: flameClip, ms: 900 }, { clip: 'flame-freeze', ms: 1250 }, { clip: 'flame-frozen' }]}
          style={{ width: flame, height: flame }}
        />
        {big(days, 72)}
        {label(t('streak.frozenTitle'))}
        {weekRow}
        <Pill icon="snow" text={t('streak.freezes', { n: freezes, max: MAX_FREEZES })} />
      </>
    );
    stage = <Stage height={crewH} say={t('streak.sayFrozen')} play={[{ clip: 'nova-idle' }]} />;
  } else if (scene === 'risk') {
    top = (
      <>
        <Sprite play={[{ clip: 'flame-risk' }]} style={{ width: flame, height: flame }} />
        <Countdown render={(time) => big(time, 58)} />
        {label(t(freezes > 0 ? 'streak.riskFreeze' : 'streak.riskTitle'))}
        <Text color={look.ink} style={styles.center}>
          {t('streak.riskSub', { n: days })}
        </Text>
      </>
    );
    stage = <Stage height={crewH} say={t('streak.sayRisk')} play={[{ clip: 'bix-sad' }]} />;
    footer = <Button title={t('streak.riskStart')} icon="play" color={look.cta} textColor="#FFFFFF" onPress={startLesson} />;
  } else {
    const before: Clip = days >= 365 ? 'flame-violet' : days >= 100 ? 'flame-blue' : 'flame-idle';
    top = (
      <>
        <Burst>
          <Sprite play={[{ clip: before, ms: 1100 }, { clip: flameClip }]} style={{ width: flame, height: flame }} />
        </Burst>
        <CountStep from={Math.max(0, days - 1)} to={days} delay={1100} render={(n) => big(n)} />
        <FadeIn delay={1300}>{label(t(tier === 'fire' || days >= 365 ? 'streak.milestone' : tier === 'blue' ? 'streak.milestoneBlue' : 'streak.milestoneViolet'))}</FadeIn>
        <View style={styles.tiers}>
          {([['fire', 7], ['blue', 30], ['violet', 100]] as const).map(([k, n]) => (
            <View key={k} style={[styles.tier, k === tier && styles.tierOn]}>
              <Sprite play={[{ clip: FLAME[k] }]} style={styles.tierFlame} />
              <Text variant="caption" color={k === tier ? NAVY : '#FFFFFF'}>
                {t('streak.nDays', { n })}
              </Text>
            </View>
          ))}
        </View>
      </>
    );
    stage = (
      <View style={styles.trio}>
        {(['ava', 'theo', 'rio'] as const).map((c, i) => (
          <Sprite
            key={c}
            play={[{ clip: `${c}-idle`, ms: 1300 + i * 160 }, { clip: `${c}-cheer`, ms: CHEER_MS }, { clip: `${c}-idle`, ms: 400 }, { clip: `${c}-cheer`, ms: CHEER_MS }, { clip: `${c}-idle` }]}
            style={[styles.trioOne, { height: crewH * 0.86, width: crewH * 0.86 * CREW_RATIO }]}
          />
        ))}
      </View>
    );
    footer = (
      <View style={styles.row}>
        <Button title={t('streak.share')} kind="secondary" icon="share-outline" onPress={share} style={styles.flex} />
        <Button title={t('common.continue')} color={look.cta} textColor="#FFFFFF" onPress={leave} style={styles.flex} />
      </View>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: look.bg[1], backgroundImage: `linear-gradient(180deg, ${look.bg[0]}, ${look.bg[1]})` }]}>
      <StatusBar style={look.ink === '#FFFFFF' ? 'light' : 'dark'} />
      {(scene === 'risk' || scene === 'status') && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={leave}
          hitSlop={8}
          style={[styles.close, { top: insets.top + 8 }]}>
          <Ionicons name="close" size={26} color={look.ink} />
        </Pressable>
      )}
      <View style={[styles.top, { paddingTop: insets.top + 4 }]}>{top}</View>
      {stage}
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View>
      {scene === 'plus' && <Confetti count={40} delay={1100} />}
      {scene === 'milestone' && <Confetti count={60} delay={1150} />}
    </View>
  );
}

/** A coach standing on the bottom sheet with a speech bubble. */
function Stage({ height, say, play }: { height: number; say: string; play: Sequence }) {
  return (
    <View style={styles.stage}>
      <PopIn delay={play.length > 1 ? 1750 : 500} style={styles.bubbleWrap}>
        <View style={styles.bubble}>
          <Text variant="bodyBold" color={NAVY} maxFontSizeMultiplier={1.3}>
            {say}
          </Text>
          <View style={styles.tail} />
        </View>
      </PopIn>
      <Sprite play={play} style={[styles.coach, { height, width: height * CREW_RATIO }]} />
    </View>
  );
}

function Week({ week, popToday }: { week: WeekDay[]; popToday: boolean }) {
  const t = useT();
  const names = t('streak.week').split(',');
  const today = dayKey();
  return (
    <View
      style={styles.week}
      accessible
      accessibilityLabel={week.map((d, i) => `${names[i]}: ${d.state === 'done' ? '✓' : d.state === 'frozen' ? '❄' : '–'}`).join(', ')}>
      {week.map((d, i) => {
        const mark = d.state !== 'open' && (
          <View style={[styles.dot, { backgroundColor: d.state === 'frozen' ? '#2F8FD0' : LOOK.plus.cta }]}>
            <Ionicons name={d.state === 'frozen' ? 'snow' : 'checkmark'} size={18} color="#FFFFFF" />
          </View>
        );
        const pop = (popToday && d.day === today) || d.state === 'frozen';
        return (
          <View key={d.day} style={styles.day}>
            <Text variant="caption" color={NAVY} maxFontSizeMultiplier={1.2}>
              {names[i]}
            </Text>
            <View style={[styles.dot, styles.dotEmpty]}>{mark && (pop ? <PopIn delay={1100}>{mark}</PopIn> : mark)}</View>
          </View>
        );
      })}
    </View>
  );
}

function Pill({ icon, text }: { icon: 'snow'; text: string }) {
  return (
    <View style={styles.pill}>
      <Ionicons name={icon} size={16} color="#1F78B4" />
      <Text variant="small" color={NAVY} maxFontSizeMultiplier={1.3} style={styles.pillText}>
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', gap: 12 },
  close: { position: 'absolute', right: 12, zIndex: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  top: { flex: 1, alignItems: 'center', gap: 6, paddingHorizontal: 20 },
  number: { fontWeight: '900', letterSpacing: -2, fontVariant: ['tabular-nums'], textAlign: 'center' },
  week: {
    alignSelf: 'stretch',
    maxWidth: 460,
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 8,
  },
  day: { alignItems: 'center', gap: 5 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dotEmpty: { backgroundColor: '#E6EAF1' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  pillText: { fontWeight: '600', flexShrink: 1 },
  tiers: { flexDirection: 'row', gap: 8, alignSelf: 'stretch', marginTop: 8 },
  tier: { flex: 1, alignItems: 'center', paddingBottom: 8, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.12)' },
  tierOn: { backgroundColor: '#FFFFFF' },
  tierFlame: { width: 52, height: 52 },
  stage: { flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 20 },
  bubbleWrap: { flex: 1, marginBottom: 44 },
  bubble: { alignSelf: 'flex-end', backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 15, paddingVertical: 11 },
  tail: {
    position: 'absolute',
    right: -6,
    bottom: 18,
    width: 14,
    height: 14,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
  },
  // The clips have empty space around the figure; this pulls it back in.
  coach: { marginLeft: -22, marginRight: -12, marginBottom: -8 },
  trio: { flexDirection: 'row', justifyContent: 'center' },
  trioOne: { marginHorizontal: -22, marginBottom: -7 },
  sheet: { backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 16 },
});
