// The two pictures after a lesson: the floor with its light on, and the desk with a new deal toy.
import { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CREW_RATIO, Sprite } from '@/components/Sprite';
import { FadeIn, PopIn, Text } from '@/components/ui';
import { DESK, LAMP_INK, LAMP_ROOM, SKY, WALLS, skin, spacing, themed, toyFor, type CrewMember } from '@/theme';

import { DealToy } from './DealToy';
import { Desk, Plant, Plate, WindowView } from './parts';
import { Sky, useSkyPhase } from './Sky';

/** A finished lesson: one floor of the building, the light goes on and the crew cheers. */
export function FloorDone({ crew, plate, title, sub, stats, footer }: { crew: CrewMember; plate: string; title: string; sub: string; stats: ReactNode; footer: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const ink = SKY[useSkyPhase()].ink;
  const reduced = useReducedMotion();
  const dark = useSharedValue(reduced ? 0 : 1);
  useEffect(() => {
    dark.value = reduced ? 0 : withDelay(250, withTiming(0, { duration: 500, easing: Easing.out(Easing.quad) }));
  }, [dark, reduced]);
  const night = useAnimatedStyle(() => ({ opacity: dark.value }));
  const room = Math.round(Math.max(150, Math.min(400, (height - insets.top - insets.bottom) * 0.47 - (fontScale - 1) * 120)));
  const clip = room * (crew === 'bix' || crew === 'nova' ? 1.12 : 1.18);
  // The clips have wide empty margins, so the figure is placed by its middle, right of the desk.
  const middle = (width - 2 * spacing.md - 12) * 0.64;
  return (
    <View style={styles.flex}>
      <Sky />
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        <FadeIn style={[styles.head, { paddingTop: insets.top + spacing.xl }]}>
          <Text variant="display" color={ink}>
            {title}
          </Text>
          <Text color={ink}>{sub}</Text>
        </FadeIn>
        <View style={styles.building}>
          <View style={styles.above}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={styles.mullion} />
            ))}
          </View>
          <View style={[styles.room, { height: room }]}>
            <WindowView height={room * 0.46} style={styles.roomWindow} />
            <Plant style={styles.plant} />
            <View style={[styles.monitor, { bottom: room * 0.2 }]} />
            <Desk width={118} height={Math.round(room * 0.2)} style={styles.roomDesk} />
            <Sprite
              play={[{ clip: `${crew}-cheer`, ms: 3600 }, { clip: `${crew}-idle` }]}
              style={{ position: 'absolute', left: middle - (clip * CREW_RATIO) / 2, bottom: -clip * 0.035, height: clip, width: clip * CREW_RATIO }}
            />
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dark, night]} />
            <Plate style={styles.plate}>{plate}</Plate>
          </View>
          <View style={styles.below}>{stats}</View>
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>{footer}</View>
        </View>
      </ScrollView>
    </View>
  );
}

/** A finished unit: the new deal toy stands on the learner's desk in front of the city at night. */
export function UnitDone({ unitId, unitTitle, crew, title, sub, stats, footer }: { unitId: string; unitTitle: string; crew: CrewMember; title: string; sub: string; stats: ReactNode; footer: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height, fontScale } = useWindowDimensions();
  const free = height - insets.top - insets.bottom;
  const toy = Math.round(Math.max(170, Math.min(340, free * 0.41)));
  const windowHeight = Math.max(toy * 0.86, free - 420 * Math.max(1, fontScale));
  // A gem ends in a point with no room for the engraving, so its name goes on a plate.
  const pointed = toyFor(unitId).shape === 'gem';
  return (
    <View style={[styles.flex, { backgroundColor: WALLS[3] }]}>
      <ScrollView contentContainerStyle={styles.scroll} bounces={false}>
        <FadeIn style={[styles.head, { paddingTop: insets.top + spacing.xl }]}>
          <Text variant="display" color={LAMP_INK}>
            {title}
          </Text>
          <Text color={LAMP_INK}>{sub}</Text>
        </FadeIn>
        <View style={styles.office}>
          <WindowView height={windowHeight} phase="night" style={styles.officeWindow} />
          <View style={[styles.deskTop, { height: toy * 0.28 }]} />
          <PopIn delay={250} style={[styles.toy, { marginTop: -toy * 1.03 }]}>
            <DealToy unitId={unitId} title={pointed ? undefined : unitTitle} size={toy} crew={crew} />
          </PopIn>
        </View>
        <View style={styles.desk}>
          {pointed && <Plate style={styles.toyPlate}>{unitTitle}</Plate>}
          <View style={styles.deskStats}>{stats}</View>
          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>{footer}</View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1 },
  head: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg, gap: spacing.xs },
  building: { marginTop: 'auto', marginHorizontal: spacing.md, borderWidth: 6, borderBottomWidth: 0, borderColor: skin.stone, backgroundColor: skin.steel },
  above: { flexGrow: 1, minHeight: 28, maxHeight: 84, flexDirection: 'row', justifyContent: 'space-evenly', backgroundColor: skin.steelSoft, borderBottomWidth: 8, borderColor: skin.stone },
  mullion: { width: 2, backgroundColor: skin.steel },
  room: { overflow: 'hidden', backgroundColor: LAMP_ROOM, borderBottomWidth: 8, borderColor: skin.stone },
  roomWindow: { position: 'absolute', left: 16, right: 16, top: 16 },
  plant: { position: 'absolute', right: 14, bottom: 0 },
  roomDesk: { position: 'absolute', left: 14, bottom: 0 },
  monitor: { position: 'absolute', left: 38, width: 50, height: 34, borderRadius: 3, borderWidth: 3, borderColor: skin.stone, backgroundColor: skin.steel },
  dark: { backgroundColor: skin.steelSoft },
  plate: { position: 'absolute', left: 10, top: 10, maxWidth: '80%' },
  below: { padding: spacing.md, gap: spacing.md },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.xs },
  office: { flexGrow: 1, justifyContent: 'flex-end' },
  officeWindow: { marginHorizontal: spacing.xl, flexGrow: 1 },
  deskTop: { marginTop: spacing.lg, backgroundColor: DESK.front, borderTopWidth: 14, borderTopColor: DESK.top },
  toy: { alignSelf: 'center' },
  desk: { backgroundColor: DESK.front, gap: spacing.sm },
  toyPlate: { alignSelf: 'center' },
  deskStats: { paddingHorizontal: spacing.lg, gap: spacing.md },
}));
