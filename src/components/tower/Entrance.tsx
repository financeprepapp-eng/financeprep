// The tower seen from the street, for the welcome screen. Fills the height it gets; the lights
// go on from the lobby upwards. Decorative, hidden from screen readers.
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { DESK, LAMP, LAMP_ROOM, WALLS, skin, themed } from '@/theme';

import { Crew } from './Crew';
import { Desk, Plant } from './parts';

/** Lit windows per floor, top to bottom. Most floors are still dark. */
const FLOORS = [[1], [], [0, 3], [2], [1, 4]];
const COLUMNS = 5;

export function Entrance({ floors = 4, small, style }: { floors?: number; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const rows = FLOORS.slice(0, floors);
  // Seconds count from the ground: lobby, then floor by floor.
  const delay = (fromTop: number) => 350 + (rows.length - fromTop) * 220;
  const lobbyH = small ? 104 : 136;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.wrap, style]}>
      <View style={styles.roofSign}>
        <Ionicons name="stats-chart" size={small ? 18 : 24} color="#FFFFFF" />
      </View>
      <View style={styles.posts}>
        <View style={styles.post} />
        <View style={styles.post} />
      </View>
      <View style={styles.cornice} />
      <View style={styles.tower}>
        {rows.map((lit, r) =>
          r === 1 ? (
            <View key={r} style={[styles.floor, styles.room]}>
              <Light delay={delay(r) + 260} style={styles.roomLight}>
                <Crew pose="ava-happy" height={small ? 128 : 178} style={styles.ava} />
                <Desk width={112} height={small ? 18 : 26} style={styles.roomDesk} />
                <Plant style={styles.roomPlant} />
              </Light>
            </View>
          ) : (
            <View key={r} style={[styles.floor, styles.panes]}>
              {Array.from({ length: COLUMNS }, (_, c) => (
                <View key={c} style={styles.pane}>
                  {lit.includes(c) && <Light delay={delay(r) + c * 60} style={styles.lamp} />}
                </View>
              ))}
            </View>
          )
        )}
        <View style={[styles.lobby, { height: lobbyH }]}>
          <Light delay={250} style={styles.lobbyLight}>
            <Crew pose="nova-happy" height={lobbyH * 0.78} style={[styles.nova, { bottom: lobbyH * 0.12 }]} />
            <Desk width={106} height={lobbyH * 0.25} style={styles.lobbyDesk} />
            <View style={[styles.door, { height: lobbyH * 0.74 }]}>
              <View style={styles.doorWing}>
                <View style={[styles.handle, { right: 3 }]} />
              </View>
              <View style={styles.doorWing}>
                <View style={[styles.handle, { left: 3 }]} />
              </View>
            </View>
          </Light>
        </View>
      </View>
      <Plant style={styles.treeLeft} />
      <Plant style={styles.treeRight} />
      <View style={styles.step} />
    </View>
  );
}

function Light({ delay, style, children }: { delay: number; style: StyleProp<ViewStyle>; children?: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.delay(delay).duration(500)} style={[StyleSheet.absoluteFill, style]}>
      {children}
    </Animated.View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { alignSelf: 'center', width: '68%', maxWidth: 320, alignItems: 'stretch' },
  roofSign: {
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 4,
    borderWidth: 4,
    borderColor: skin.stone,
    backgroundColor: skin.steel,
  },
  posts: { alignSelf: 'center', width: 44, height: 10, flexDirection: 'row', justifyContent: 'space-between' },
  post: { width: 5, backgroundColor: skin.stone },
  cornice: { height: 14, marginHorizontal: -10, backgroundColor: skin.stone },
  tower: { flex: 1, borderLeftWidth: 7, borderRightWidth: 7, borderColor: skin.stone, backgroundColor: skin.steel, overflow: 'hidden' },
  floor: { flex: 1, borderBottomWidth: 6, borderColor: skin.stone, overflow: 'hidden' },
  panes: { flexDirection: 'row', gap: 8, padding: 9 },
  pane: { flex: 1, backgroundColor: skin.steelSoft, overflow: 'hidden' },
  lamp: { backgroundColor: LAMP, backgroundImage: 'linear-gradient(180deg, #FFE3AD, #FFB95E)' },
  room: { flex: 2.1, backgroundColor: skin.steelSoft },
  roomLight: { backgroundColor: WALLS[2] },
  ava: { position: 'absolute', right: 38, top: 8 },
  roomDesk: { position: 'absolute', right: 16, bottom: 0 },
  roomPlant: { position: 'absolute', left: 22, bottom: 0 },
  lobby: { backgroundColor: skin.steelSoft },
  lobbyLight: { backgroundColor: LAMP_ROOM },
  nova: { position: 'absolute', left: 20 },
  lobbyDesk: { position: 'absolute', left: 10, bottom: 0 },
  door: {
    position: 'absolute',
    right: 14,
    bottom: 0,
    width: 86,
    flexDirection: 'row',
    borderWidth: 5,
    borderBottomWidth: 0,
    borderColor: skin.steel,
    backgroundColor: LAMP,
  },
  doorWing: { flex: 1, borderWidth: 1.5, borderBottomWidth: 0, borderColor: skin.steel },
  handle: { position: 'absolute', top: '46%', width: 4, height: 18, borderRadius: 2, backgroundColor: DESK.front },
  treeLeft: { position: 'absolute', left: -28, bottom: 8 },
  treeRight: { position: 'absolute', right: -28, bottom: 8 },
  step: { height: 8, marginHorizontal: -18, backgroundColor: skin.stone },
}));
