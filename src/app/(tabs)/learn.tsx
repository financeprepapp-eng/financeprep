import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { StatsBar } from '@/components/StatsBar';
import { Crew, Sky } from '@/components/tower';
import { Building, CAB_H, Shaft, planTower } from '@/components/tower/Building';
import type { FloorState } from '@/components/tower/Floor';
import { Button, FadeIn, Screen, Text, tap } from '@/components/ui';
import { getPath, isUnlocked, nextLesson, pathProgress, sectionsFor, type Section } from '@/content';
import { knownLessons, lessonMode } from '@/content/backgrounds';
import { useLocale, useT } from '@/i18n';
import { useToday } from '@/lib/today';
import { useStreakPrompts } from '@/lib/streakPrompts';
import { useTabBarInset } from '@/lib/tabInset';
import { dueMistakes, planDay, useProgress } from '@/store/progress';
import { DISPLAY_INK, LAMP, LAMP_INK, colors, minTouch, radius, skin, spacing, themed } from '@/theme';

/** The learning path as a skyscraper: every lesson is a floor, the interview is at the top. */
export default function Learn() {
  useStreakPrompts();
  const paths = useProgress((s) => s.paths);
  const activePath = useProgress((s) => s.activePath) ?? paths[0];
  const setActivePath = useProgress((s) => s.setActivePath);
  const completed = useProgress((s) => s.completed);
  const skipFoundations = useProgress((s) => s.plan.skipFoundations);
  const branch = useProgress((s) => s.plan.branch);
  const background = useProgress((s) => s.plan.background);
  const weak = useProgress((s) => s.diagnostic?.weak);
  const known = useMemo(() => knownLessons(background, weak), [background, weak]);
  const mistakes = useProgress((s) => s.mistakes);
  const startedOn = useProgress((s) => s.planStartedOn);
  const today = useToday();
  const due = useMemo(() => dueMistakes(mistakes ?? {}, today, 99).length, [mistakes, today]);
  const day = planDay(startedOn ?? null, today);
  const inset = useTabBarInset();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const t = useT();
  const locale = useLocale();
  // Units known from an earlier career start folded, so the tower begins with what is new.
  const [unfolded, setUnfolded] = useState<Record<string, boolean>>({});

  const done = useCallback((id: string) => !!completed[id], [completed]);
  const sections = useMemo(
    () => (activePath ? sectionsFor(activePath, locale, { skipFoundations }) : null),
    [activePath, locale, skipFoundations]
  );
  const next = useMemo(
    () => (activePath ? nextLesson(activePath, done, { skipFoundations, known, branch }) : null),
    [activePath, done, skipFoundations, known, branch]
  );
  const plan = useMemo(() => {
    if (!sections) return null;
    const stateOf = (section: Section, id: string): FloorState => {
      if (done(id)) return 'done';
      if (id === next) return 'current';
      if (known.has(id)) return 'known';
      return isUnlocked(section, id, done, known) ? 'open' : 'locked';
    };
    return planTower(sections, stateOf, unfolded);
  }, [sections, next, done, known, unfolded]);

  const open = useCallback((id: string) => router.push({ pathname: '/lesson/[id]', params: { id } }), []);
  const unfold = useCallback((id: string) => setUnfolded((s) => ({ ...s, [id]: true })), []);
  const isReview = useCallback((id: string) => lessonMode(id, background, weak) === 'review', [background, weak]);

  const scroll = useRef<ScrollViewInstance>(null);
  const size = useRef({ view: 0, content: 0, y: 0 });
  const climb = useSharedValue(0);
  const cab = useSharedValue(0);
  // Where the learner's floor is, seen from the visible part: above, below, or on screen.
  const [away, setAway] = useState<'up' | 'down' | null>(null);
  const placed = useRef<string | null>(null);

  const paddingBottom = inset ? inset + 24 : 24;
  const elevation = plan?.elevation ?? null;

  /** Scroll offset that puts the learner's floor a little above the middle of the screen. */
  const target = useCallback(() => {
    const { view, content } = size.current;
    const fromBottom = (elevation ?? plan?.height ?? 0) + paddingBottom;
    return Math.max(0, Math.min(content - view, content - fromBottom - view * 0.55));
  }, [elevation, plan?.height, paddingBottom]);

  const place = useCallback(
    (animated: boolean) => {
      if (!size.current.view || !size.current.content) return;
      scroll.current?.scrollTo({ y: target(), animated });
    },
    [target]
  );

  // The cab waits on the current floor. After a lesson it rides up once this screen is visible.
  useEffect(() => {
    if (!focused || elevation === null || !activePath) return;
    const first = placed.current !== activePath;
    placed.current = activePath;
    if (first || reduced) {
      cab.value = elevation;
      place(false);
      return;
    }
    if (Math.abs(cab.value - elevation) < 1) return;
    cab.value = withDelay(350, withTiming(elevation, { duration: 1100, easing: Easing.inOut(Easing.cubic) }));
    place(true);
  }, [focused, elevation, activePath, reduced, cab, place]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    size.current.y = contentOffset.y;
    const above = Math.max(0, contentSize.height - layoutMeasurement.height - contentOffset.y);
    climb.value = Math.min(170, above * 0.07);
    if (elevation === null) return;
    const floorY = contentSize.height - paddingBottom - elevation;
    const now = floorY < contentOffset.y + 60 ? 'up' : floorY - 60 > contentOffset.y + layoutMeasurement.height - inset ? 'down' : null;
    if (now !== away) setAway(now);
  };

  const cabStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -cab.value }] }));

  if (!activePath || !sections || !plan) {
    return (
      <Screen area="learn" style={styles.empty}>
        <Crew pose="bix-think" height={190} />
        <Text variant="h2" style={styles.centerText}>
          {t('learn.pickPath')}
        </Text>
        <Button title={t('learn.choosePath')} onPress={() => router.push('/choose-paths')} />
      </Screen>
    );
  }

  const path = getPath(activePath, locale);
  const progress = pathProgress(activePath, done, { skipFoundations, known });
  const summary = t('learn.lessonsDone', { done: progress.done, total: progress.total });

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <Sky climb={climb} />

      <View style={[styles.hud, { paddingTop: insets.top + spacing.sm }]}>
        <View style={styles.hudRow}>
          {paths.length > 1 ? (
            <View style={styles.pathTabs}>
              {paths.map((p) => {
                const on = p === activePath;
                return (
                  <Pressable
                    key={p}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={getPath(p, locale).title}
                    hitSlop={{ top: 6, bottom: 6 }}
                    onPress={() => {
                      tap();
                      setActivePath(p);
                    }}
                    style={[styles.pathTab, on && styles.pathTabOn]}>
                    <Text variant="caption" color={on ? LAMP_INK : '#FFFFFF'} maxFontSizeMultiplier={1.3}>
                      {getPath(p, locale).short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Text variant="h2" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.flex}>
              {path.title}
            </Text>
          )}
          <View accessible accessibilityLabel={summary} style={styles.floorNo}>
            <Text variant="bodyBold" color={DISPLAY_INK} maxFontSizeMultiplier={1.3}>
              {plan.current ? t('tower.floor', { n: plan.current }) : `${progress.done}/${progress.total}`}
            </Text>
          </View>
        </View>
        <StatsBar />
      </View>

      <View style={styles.notices}>
        {due > 0 && (
          <Pressable accessibilityRole="button" onPress={() => open('review')} style={[styles.notice, styles.noticeDue]}>
            <Ionicons name="refresh" size={18} color={LAMP_INK} />
            <Text variant="small" color={LAMP_INK} numberOfLines={2} maxFontSizeMultiplier={1.4} style={styles.noticeText}>
              {t('learn.review.sub', { n: due })}
            </Text>
            <Text variant="bodyBold" color={LAMP_INK} maxFontSizeMultiplier={1.4}>
              {t('learn.review.start')}
            </Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => router.push('/report')} style={styles.notice}>
          <Ionicons name="stats-chart" size={16} color={colors.primary} />
          <Text variant="small" color={colors.text} numberOfLines={1} maxFontSizeMultiplier={1.4} style={styles.noticeText}>
            {day ? `${t('learn.planDay', { n: day })} · ${t('report.title')}` : t('report.open')}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      </View>

      <ScrollView
        ref={scroll}
        onLayout={(e) => {
          size.current.view = e.nativeEvent.layout.height;
          place(false);
        }}
        onContentSizeChange={(_, h) => {
          const first = !size.current.content;
          size.current.content = h;
          if (first) place(false);
        }}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.content, { paddingBottom }]}
        showsVerticalScrollIndicator={false}>
        <View style={[styles.street, { height: paddingBottom }]} />
        <View style={styles.site}>
          <Shaft>
            {elevation !== null && (
              <Animated.View style={[styles.cab, cabStyle]}>
                <View style={styles.cabDoor} />
              </Animated.View>
            )}
          </Shaft>
          <Building
            plan={plan}
            pathTitle={path.title}
            finished={progress.total > 0 && progress.done === progress.total}
            isReview={isReview}
            onOpen={open}
            onUnfold={unfold}
          />
        </View>
      </ScrollView>

      {away && (
        <FadeIn from={8} style={[styles.back, { bottom: inset + spacing.lg }]}>
          <Button title={t('tower.toMyFloor')} icon={away === 'up' ? 'arrow-up' : 'arrow-down'} onPress={() => place(!reduced)} style={styles.backBtn} />
        </FadeIn>
      )}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  centerText: { textAlign: 'center' },
  hud: { backgroundColor: skin.steel, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  hudRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  floorNo: { backgroundColor: 'rgba(0,0,0,0.35)', borderRadius: radius.sm, paddingHorizontal: spacing.md, paddingVertical: 4 },
  pathTabs: { flexDirection: 'row', gap: spacing.xs },
  pathTab: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: skin.steelSoft,
  },
  pathTabOn: { backgroundColor: LAMP },
  notices: { backgroundColor: colors.surface, borderBottomWidth: 2, borderBottomColor: colors.border },
  notice: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  noticeDue: { backgroundColor: LAMP },
  noticeText: { flex: 1 },
  content: { paddingTop: spacing.xl, paddingHorizontal: spacing.lg, alignItems: 'center' },
  site: { flexDirection: 'row', alignSelf: 'stretch', maxWidth: 440, width: '100%', marginHorizontal: 'auto' },
  street: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.navy },
  cab: {
    position: 'absolute',
    left: 2,
    right: 2,
    bottom: 6,
    height: CAB_H,
    alignItems: 'center',
    backgroundColor: '#F4B35E',
    borderWidth: 2,
    borderColor: '#FFF3DD',
  },
  cabDoor: { width: 2, flex: 1, backgroundColor: '#8C5322' },
  back: { position: 'absolute', alignSelf: 'center' },
  backBtn: { minHeight: 46, paddingHorizontal: spacing.lg },
}));
