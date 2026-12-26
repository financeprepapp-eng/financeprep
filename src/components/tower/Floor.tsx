// One lesson = one floor of the tower.
//   done     room with light on, a crew member at the desk
//   current  taller room, warm light, "keep learning" button
//   open     light on, nobody there yet
//   known    dim room, optional (known from an earlier career)
//   locked   dark windows, no name plate background
import { Ionicons } from '@expo/vector-icons';
import { memo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { Text, nativeDriver, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { useReducedMotion } from '@/lib/motion';
import { LAMP_ROOM, WALLS, colors, crewFor, radius, skin, themed } from '@/theme';

import { Crew, type CrewPose } from './Crew';
import { Desk, Plant, Plate } from './parts';

export type FloorState = 'done' | 'current' | 'open' | 'locked' | 'known';

export const FLOOR_H = 84;
export const CURRENT_H = 124;
/** Narrow floors stack the name plate and the crew member instead of putting them side by side. */
export const floorHeight = (state: FloorState, narrow = false) => (state === 'current' ? CURRENT_H + (narrow ? 36 : 0) : FLOOR_H);

export const Floor = memo(function Floor({
  id,
  number,
  label,
  state,
  narrow,
  onOpen,
}: {
  id: string;
  number: number;
  label: string;
  state: FloorState;
  /** Half-width floor in one of the two role towers. */
  narrow?: boolean;
  onOpen: (id: string) => void;
}) {
  const t = useT();
  const reduced = useReducedMotion();
  const shake = useRef(new Animated.Value(0)).current;
  const locked = state === 'locked';
  const current = state === 'current';
  const crew = crewFor(number);
  // Bix is wide, the others are cut off by the desk.
  const pose = `${crew}-happy` as CrewPose;
  const crewH = (crew === 'bix' ? 92 : crew === 'nova' ? 70 : 116) * (current ? 1.24 : 1);
  const wall = current ? LAMP_ROOM : locked ? skin.steelSoft : state === 'known' ? skin.steel : WALLS[number % WALLS.length];

  const press = () => {
    tap();
    if (!locked) return onOpen(id);
    // A closed floor rattles instead of doing nothing.
    if (reduced) return;
    shake.setValue(0);
    Animated.sequence(
      [6, -5, 3, 0].map((x) => Animated.timing(shake, { toValue: x, duration: 60, useNativeDriver: nativeDriver }))
    ).start();
  };

  return (
    <Animated.View style={{ transform: [{ translateX: shake }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('tower.floor', { n: number })}, ${label}, ${t(`node.${state}`)}`}
        accessibilityState={{ disabled: locked }}
        onPress={press}
        style={({ pressed }) => [styles.floor, { height: floorHeight(state, narrow), backgroundColor: wall }, pressed && !locked && styles.pressed]}>
        {locked && <Mullions />}
        {(current || (state === 'done' && !narrow)) && (
          <>
            <Crew
              pose={pose}
              height={crewH}
              style={[styles.crew, { top: (crew === 'nova' ? (current ? 26 : 10) : 8) + (narrow ? 40 : 0), right: narrow ? 6 : crew === 'bix' ? 30 : 46 }]}
            />
            {!narrow && !current && label.length < 24 && <Plant style={styles.plant} />}
          </>
        )}
        {!locked && state !== 'known' && <Desk width={narrow ? 64 : 108} height={current ? 30 : 22} style={styles.desk} />}
        {!locked && !narrow && state !== 'known' && <View style={[styles.monitor, { bottom: current ? 34 : 26 }]} />}

        <View style={[styles.sign, narrow && styles.signNarrow]}>
          {locked || state === 'known' ? (
            <View style={styles.lockedSign}>
              <Ionicons name={locked ? 'lock-closed' : 'checkmark-done'} size={13} color="#FFFFFF" />
              <Text variant="caption" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.4} style={styles.lockedText}>
                {number} {label}
              </Text>
            </View>
          ) : (
            <Plate>
              {number} {label}
            </Plate>
          )}
        </View>
        {state === 'done' && (
          <View style={[styles.check, narrow && styles.checkNarrow]}>
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          </View>
        )}
        {current && (
          <View style={[styles.go, narrow && styles.goNarrow]}>
            <Ionicons name="play" size={14} color="#FFFFFF" />
            {!narrow && (
              <Text variant="bodyBold" color="#FFFFFF" maxFontSizeMultiplier={1.2} style={styles.goText}>
                {t('tower.keepGoing')}
              </Text>
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
});

/** Vertical bars of a dark window front. */
function Mullions() {
  return (
    <View pointerEvents="none" style={styles.mullions}>
      {Array.from({ length: 7 }, (_, i) => (
        <View key={i} style={styles.mullion} />
      ))}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  floor: { borderBottomWidth: 6, borderColor: skin.stone, overflow: 'hidden' },
  pressed: { opacity: 0.86 },
  sign: { position: 'absolute', left: 8, top: 8, maxWidth: '56%', zIndex: 3 },
  signNarrow: { left: 5, top: 5, maxWidth: '88%' },
  lockedSign: { flexDirection: 'row', gap: 5, paddingHorizontal: 4, paddingVertical: 4 },
  lockedText: { flexShrink: 1, fontSize: 13, lineHeight: 16 },
  crew: { position: 'absolute' },
  plant: { position: 'absolute', left: 14, bottom: 0 },
  desk: { position: 'absolute', right: 10, bottom: 0 },
  monitor: { position: 'absolute', right: 16, width: 26, height: 18, borderRadius: 2, borderWidth: 2, borderColor: '#F7E9D8', backgroundColor: skin.steel },
  check: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E7A4E',
  },
  checkNarrow: { top: undefined, right: undefined, left: 6, bottom: 6 },
  go: {
    position: 'absolute',
    left: 8,
    bottom: 10,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.cta,
  },
  goNarrow: { width: 40, paddingHorizontal: 0, justifyContent: 'center' },
  goText: { fontSize: 15, color: '#FFFFFF' },
  mullions: { ...StyleSheet.absoluteFill, flexDirection: 'row', justifyContent: 'space-evenly' },
  mullion: { width: 2, backgroundColor: skin.steel },
}));
