import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Crew, Desk, Plate, Sky, WindowView, useSkyPhase } from '@/components/tower';
import { Button, Text, tap, type IconName } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { sprintMode } from '@/config/offer';
import { getPaths, type PathId } from '@/content';
import { interviewTracksOf } from '@/content/interviewTracks';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { finishedMocks } from '@/lib/recruiter';
import { useTabBarInset } from '@/lib/tabInset';
import { useProgress } from '@/store/progress';
import { LAMP, LAMP_INK, LAMP_ROOM, SKY, WALLS, colors, minTouch, radius, skin, spacing, themed } from '@/theme';

const PERSONA: Record<PathId, MessageKey> = {
  ib: 'interview.persona.ib',
  pe: 'interview.persona.pe',
  quant: 'interview.persona.quant',
};

type DoorState = 'free' | 'open' | 'sprint' | 'account';
const DOOR_ICON: Record<DoorState, IconName> = { free: 'gift', open: 'lock-open', sprint: 'key', account: 'lock-closed' };

/** The top floor: the interview room under the roof, one office per career path below it. */
export default function Interview() {
  const { session } = useAuth();
  const inset = useTabBarInset();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const focused = useIsFocused();
  const phase = useSkyPhase();
  const t = useT();
  const locale = useLocale();
  const premium = usePremium();
  const myPaths = useProgress((s) => s.paths);
  const activePath = useProgress((s) => s.activePath) ?? myPaths[0];
  const rank = (id: PathId) => (id === activePath ? 2 : Number(myPaths.includes(id)));
  const ordered = [...getPaths(locale)].sort((a, b) => rank(b.id) - rank(a.id));
  const scores = useLatestScores(session?.user.id);

  const small = height < 700;
  const roomH = small ? 168 : 214;
  // Free interviews count once per account, whatever the path. The server has the last word.
  const used = sprintMode && !premium.active && !premium.loading && Object.keys(scores).length > 0;
  const state: DoorState | null = !session ? 'account' : premium.active ? 'open' : premium.loading ? null : used ? 'sprint' : 'free';

  const start = (p: PathId) => {
    if (!session) return router.push('/sign-up');
    if (FLAGS.interviewV2) return router.push({ pathname: '/interview/v2/[track]', params: { track: interviewTracksOf(p)[0].id } });
    router.push({ pathname: '/interview/[path]', params: { path: p } });
  };

  const main = !session
    ? { title: t('common.createAccount'), onPress: () => router.push('/sign-up') }
    : used
      ? { title: t('interview.seeSprint'), onPress: () => router.push('/paywall') }
      : { title: t('setup.start'), onPress: () => start(ordered[0].id) };

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style={phase === 'day' ? 'dark' : 'light'} />}
      <Sky />
      <ScrollView
        style={{ marginTop: insets.top }}
        contentContainerStyle={{ flexGrow: 1, paddingTop: small ? spacing.md : spacing.xl }}
        showsVerticalScrollIndicator={false}>
        <View style={styles.head}>
          <Text variant="display" color={SKY[phase].ink} style={styles.headline}>
            {t('interview.top')}
          </Text>
          <Text variant="body" color={SKY[phase].ink} maxFontSizeMultiplier={1.6} style={styles.sub}>
            {t('interview.subtitle')}
          </Text>
        </View>

        <View style={styles.site}>
          <Roof height={small ? 34 : 58} />
          <View style={styles.front}>
            <View style={[styles.room, { height: roomH }]}>
              <WindowView height={roomH - 62} style={styles.window}>
                <View style={[styles.mullion, { left: '32%' }]} />
                <View style={[styles.mullion, { left: '66%' }]} />
              </WindowView>
              <Crew pose="nova-happy" height={roomH * 0.76} style={[styles.nova, { bottom: 30 }]} />
              <Desk width={210} height={52} style={styles.desk} />
              <View style={styles.monitor} />
              <Plate style={styles.roomPlate}>{t('interview.title')}</Plate>
            </View>

            {(!session || (!premium.active && !premium.loading)) && (
              <View style={styles.ledge}>
                <Text variant="bodyBold" color={LAMP_INK}>
                  {!session ? t('interview.signInTitle') : used ? t('interview.used') : sprintMode ? t('interview.sprintFree') : t('interview.freePlan')}
                </Text>
                <Text variant="small" color={LAMP_INK}>
                  {!session ? t('interview.signInText') : sprintMode ? t('interview.sprintHint') : t('interview.premiumHint')}
                </Text>
                {/* Once the free interview is used, this is the main button below. */}
                {session && !used && (
                  <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={({ pressed }) => [styles.ledgeLink, pressed && styles.pressed]}>
                    <Ionicons name="key" size={16} color={LAMP_INK} />
                    <Text variant="bodyBold" color={LAMP_INK} style={styles.underline}>
                      {sprintMode ? t('interview.seeSprint') : t('common.seePremium')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}

            {session && FLAGS.interviewV2 && <SignRow title={t('interview.pickRole')} />}
            {ordered.map((p, i) => (
              <Office
                key={p.id}
                wall={!session ? skin.steelSoft : i === 0 ? LAMP_ROOM : WALLS[(i + 1) % WALLS.length]}
                title={p.title}
                persona={t(PERSONA[p.id])}
                state={state}
                score={scores[p.id]}
                onPress={FLAGS.interviewV2 && session ? undefined : () => start(p.id)}>
                {FLAGS.interviewV2 && session
                  ? interviewTracksOf(p.id).map((tr) => (
                      <Pressable
                        key={tr.id}
                        accessibilityRole="button"
                        onPress={() => {
                          tap();
                          router.push({ pathname: '/interview/v2/[track]', params: { track: tr.id } });
                        }}
                        style={({ pressed }) => [styles.track, pressed && styles.pressed]}>
                        <Text variant="bodyBold" color="#FFFFFF" style={styles.flex}>
                          {tr.title}
                        </Text>
                        <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                      </Pressable>
                    ))
                  : null}
              </Office>
            ))}

            {!FLAGS.interviewV2 && (
              <>
                <SignRow title={t('interview.soonTitle')} note={t('common.comingSoon')} />
                <View style={styles.soon}>
                  <Text variant="small" color="#FFFFFF">
                    {t('interview.soonText')}
                  </Text>
                  {ordered
                    .filter((p) => interviewTracksOf(p.id).length > 1)
                    .map((p) => (
                      <View key={p.id} style={styles.soonRow}>
                        <Text variant="caption" color="#FFFFFF" style={styles.soonPath}>
                          {p.short}
                        </Text>
                        <View style={styles.soonNames}>
                          {interviewTracksOf(p.id).map((tr) => (
                            <Text key={tr.id} variant="caption" color="#FFFFFF" style={styles.soonName}>
                              {tr.short}
                            </Text>
                          ))}
                        </View>
                      </View>
                    ))}
                  <View style={styles.soonVoice}>
                    <Ionicons name="mic-outline" size={18} color="#FFFFFF" />
                    <Text variant="small" color="#FFFFFF" style={styles.flex}>
                      {t('interview.soonVoice')}
                    </Text>
                  </View>
                </View>
              </>
            )}
            <DarkFloors space={inset + 84} />
          </View>
        </View>
      </ScrollView>

      <View pointerEvents="box-none" style={[styles.dock, { bottom: inset + spacing.md }]}>
        <Button title={main.title} onPress={main.onPress} style={styles.main} />
      </View>
    </View>
  );
}

/** Latest score per path. Read again each time the tab opens, so a new result shows up. */
function useLatestScores(userId: string | undefined): Partial<Record<PathId, number | null>> {
  const [data, setData] = useState<{ userId: string; scores: Partial<Record<PathId, number | null>> } | null>(null);
  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let cancelled = false;
      const ids = Object.keys(PERSONA) as PathId[];
      Promise.all(ids.map(finishedMocks))
        .then((lists) => {
          if (cancelled) return;
          const scores: Partial<Record<PathId, number | null>> = {};
          lists.forEach((list, i) => {
            if (list.length) scores[ids[i]] = list[list.length - 1].score;
          });
          setData({ userId, scores });
        })
        // Offline: the offices show without a score.
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [userId])
  );
  return data && data.userId === userId ? data.scores : {};
}

/** Flag and roof edge. */
function Roof({ height }: { height: number }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: height + 14 }}>
      <View style={[styles.pole, { height }]} />
      <View style={[styles.flag, { bottom: 14 + height - 20 }]} />
      <View style={styles.cornice} />
    </View>
  );
}

function SignRow({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.sign}>
      <Text variant="h2" color="#FFFFFF" style={[styles.flex, styles.signText]}>
        {title}
      </Text>
      {!!note && (
        <View style={styles.soonTag}>
          <Ionicons name="time-outline" size={14} color={LAMP_INK} />
          <Text variant="caption" color={LAMP_INK} maxFontSizeMultiplier={1.4}>
            {note}
          </Text>
        </View>
      )}
    </View>
  );
}

/** One office: name plate, what the interviewer asks about, and a door that says if it is open. */
function Office({
  wall,
  title,
  persona,
  state,
  score,
  onPress,
  children,
}: {
  wall: string;
  title: string;
  persona: string;
  state: DoorState | null;
  score?: number | null;
  /** Left out when the office has one door per role (children). */
  onPress?: () => void;
  children?: ReactNode;
}) {
  const t = useT();
  const closed = state === 'account' || state === 'sprint';
  const text = state === 'account' ? '#FFFFFF' : LAMP_INK;
  const stateText = state ? t(`interview.state.${state}`) : null;
  const scoreText = score != null ? t('interview.last', { n: score }) : null;
  return (
    <View style={[styles.office, { backgroundColor: wall }]}>
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessible={!!onPress}
        accessibilityLabel={onPress ? [title, persona, stateText, scoreText].filter(Boolean).join('. ') : undefined}
        disabled={!onPress}
        onPress={() => {
          tap();
          onPress?.();
        }}
        style={({ pressed }) => [styles.officeRow, pressed && styles.pressed]}>
        <View style={[styles.flex, styles.officeText]}>
          <Plate>{title}</Plate>
          <Text variant="small" color={text} maxFontSizeMultiplier={1.6}>
            {persona}
          </Text>
          {!!stateText && (
            <View style={styles.stateRow}>
              <Ionicons name={DOOR_ICON[state!]} size={15} color={text} />
              <Text variant="caption" color={text} maxFontSizeMultiplier={1.6} style={styles.flex}>
                {[stateText, scoreText].filter(Boolean).join(' · ')}
              </Text>
            </View>
          )}
        </View>
        {onPress && <Door closed={closed} />}
      </Pressable>
      {children && <View style={styles.tracks}>{children}</View>}
    </View>
  );
}

/** Wooden office door. Open: warm light behind it. */
function Door({ closed }: { closed: boolean }) {
  return (
    <View style={styles.doorFrame}>
      {closed ? (
        <View style={styles.doorLeaf}>
          <View style={styles.doorPane}>
            <Ionicons name="lock-closed" size={14} color="#FFFFFF" />
          </View>
          <View style={styles.knob} />
        </View>
      ) : (
        <>
          <View style={styles.doorLight}>
            <Ionicons name="arrow-forward" size={22} color={LAMP_INK} />
          </View>
          <View style={styles.doorAjar} />
        </>
      )}
    </View>
  );
}

/** Dark windows further down, so the building reaches the bottom of the screen. */
function DarkFloors({ space }: { space: number }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.dark, { minHeight: space }]}>
      {[0, 1, 2, 3, 4, 5].map((r) => (
        <View key={r} style={styles.darkRow}>
          {[0, 1, 2, 3, 4, 5].map((c) => (
            <View key={c} style={styles.darkPane} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  pressed: { opacity: 0.84 },
  head: { paddingHorizontal: spacing.xl, gap: spacing.xs, marginBottom: spacing.md, maxWidth: 480, width: '100%', alignSelf: 'center' },
  headline: { fontSize: 40, lineHeight: 46 },
  sub: { fontWeight: '500', lineHeight: 22, fontSize: 16 },
  site: { flex: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: spacing.lg },
  pole: { position: 'absolute', left: '50%', bottom: 14, width: 4, backgroundColor: skin.stone },
  flag: { position: 'absolute', left: '50%', marginLeft: 4, width: 32, height: 20, backgroundColor: colors.cta },
  cornice: { position: 'absolute', left: -8, right: -8, bottom: 0, height: 14, backgroundColor: skin.stone },
  front: { flex: 1, borderLeftWidth: 7, borderRightWidth: 7, borderColor: skin.stone, backgroundColor: skin.steel },
  room: { overflow: 'hidden', backgroundColor: LAMP_ROOM, borderBottomWidth: 7, borderColor: skin.stone },
  window: { position: 'absolute', left: spacing.md, right: spacing.md, top: spacing.md, borderWidth: 6 },
  mullion: { position: 'absolute', top: 0, bottom: 0, width: 5, backgroundColor: skin.stone },
  nova: { position: 'absolute', right: 52 },
  desk: { position: 'absolute', right: 0, bottom: 0 },
  monitor: { position: 'absolute', right: 14, bottom: 52, width: 32, height: 22, borderRadius: 2, borderWidth: 2, borderColor: skin.stone, backgroundColor: skin.steel },
  roomPlate: { position: 'absolute', left: spacing.md, bottom: spacing.md, maxWidth: '38%' },
  ledge: { gap: 2, paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md, backgroundColor: skin.stone },
  ledgeLink: { minHeight: minTouch, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: -spacing.sm, alignSelf: 'flex-start' },
  underline: { textDecorationLine: 'underline' },
  office: { borderBottomWidth: 7, borderColor: skin.stone },
  officeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, minHeight: 104, paddingLeft: spacing.md, paddingRight: spacing.lg },
  officeText: { alignSelf: 'center', gap: 5, paddingVertical: spacing.md },
  stateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  doorFrame: { width: 58, height: 86, flexDirection: 'row', borderWidth: 5, borderBottomWidth: 0, borderColor: skin.woodDark, backgroundColor: skin.woodDark },
  doorLeaf: { flex: 1, alignItems: 'center', backgroundColor: skin.wood },
  doorPane: { width: 28, height: 30, marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steel },
  knob: { position: 'absolute', right: 5, top: 48, width: 6, height: 6, borderRadius: 3, backgroundColor: skin.stone },
  doorLight: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: LAMP },
  doorAjar: { width: 10, backgroundColor: skin.wood },
  tracks: { gap: spacing.sm, padding: spacing.md, paddingTop: 0 },
  track: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radius.sm, backgroundColor: skin.steel },
  sign: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.md, backgroundColor: skin.steel, borderBottomWidth: 7, borderColor: skin.stone },
  signText: { fontSize: 19, lineHeight: 24, minWidth: 140 },
  soonTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm, backgroundColor: skin.stone },
  soon: { gap: spacing.md, padding: spacing.md, paddingBottom: spacing.lg, backgroundColor: skin.steelSoft, borderBottomWidth: 7, borderColor: skin.stone },
  soonRow: { flexDirection: 'row', gap: spacing.sm },
  soonPath: { width: 46, paddingVertical: 5 },
  soonNames: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  soonName: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.sm, backgroundColor: skin.steel, overflow: 'hidden' },
  soonVoice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dark: { flex: 1, overflow: 'hidden', padding: spacing.md, gap: spacing.md, backgroundColor: skin.steel },
  darkRow: { flexDirection: 'row', gap: spacing.md },
  darkPane: { flex: 1, height: 34, backgroundColor: skin.steelSoft },
  dock: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  main: { width: '100%', maxWidth: 480, alignSelf: 'center', minHeight: 56 },
}));
