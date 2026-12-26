// The elevator cabin on top of a lesson. A right answer takes it one step up: a floor slab passes
// the windows, the city sinks and the display counts on. It folds down to a slim bar when the
// screen is short or the keyboard is open.
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated as RNAnimated, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { ProgressBar } from '@/components/ui';
import { DISPLAY_BG, DISPLAY_INK, LAMP, minTouch, radius, skin, spacing, themed, type CrewMember } from '@/theme';

import { Crew, type CrewPose } from './Crew';
import { FloorDisplay } from './parts';
import { Sky } from './Sky';

const RIDE_MS = 1100;
const SILL = 10;
const SLAB = 12;

export type Mood = 'happy' | 'party' | 'think';

export function Cabin({
  windowHeight,
  open,
  top,
  done,
  total,
  crew,
  mood,
  shake,
  closeLabel,
  onClose,
  children,
}: {
  /** Height of the windows when the cabin is unfolded. 0 = always slim. */
  windowHeight: number;
  open: boolean;
  /** Safe area above the cabin. */
  top: number;
  done: number;
  total: number;
  crew: CrewMember;
  mood: Mood;
  shake: RNAnimated.Value;
  closeLabel: string;
  onClose: () => void;
  /** Right side of the top row, e.g. the combo. */
  children?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const share = total > 0 ? done / total : 0;
  const climb = useSharedValue(share * windowHeight * 0.85);
  const pass = useSharedValue(1);
  const full = open && windowHeight > 0 ? windowHeight + SILL : 0;
  const height = useSharedValue(full);
  const [riding, setRiding] = useState(false);
  const before = useRef(done);

  useEffect(() => {
    height.value = reduced ? full : withTiming(full, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [full, reduced, height]);

  useEffect(() => {
    const goal = share * windowHeight * 0.85;
    const up = done > before.current;
    before.current = done;
    if (reduced || !up) {
      climb.value = goal;
      return;
    }
    const ease = { duration: RIDE_MS, easing: Easing.inOut(Easing.cubic) };
    climb.value = withTiming(goal, ease);
    pass.value = 0;
    pass.value = withTiming(1, ease);
    setRiding(true);
    const id = setTimeout(() => setRiding(false), RIDE_MS);
    return () => {
      clearTimeout(id);
      setRiding(false);
    };
  }, [done, share, windowHeight, reduced, climb, pass]);

  const fold = useAnimatedStyle(() => ({ height: height.value }));
  const slab = useAnimatedStyle(() => ({ transform: [{ translateY: -SLAB + pass.value * (windowHeight + SLAB) }] }));

  // Bix and Nova are short and wide, Theo is cut at the hip, the others are cut off by the sill.
  const crewHeight = windowHeight * (crew === 'bix' ? 1.08 : crew === 'nova' ? 0.98 : crew === 'theo' && mood !== 'think' ? 1.15 : mood === 'party' ? 1.35 : 1.55);

  return (
    <View style={[styles.cabin, { paddingTop: Math.max(top + spacing.xs, spacing.sm) }]}>
      <RNAnimated.View style={{ transform: [{ translateX: shake }] }}>
        <View style={styles.head}>
          <View style={styles.side}>
            <Pressable accessibilityRole="button" accessibilityLabel={closeLabel} onPress={onClose} hitSlop={8} style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </Pressable>
          </View>
          <View>
            <FloorDisplay value={`${done}/${total}`} style={styles.display} />
            {riding && (
              <View pointerEvents="none" style={styles.arrow}>
                <Ionicons name="caret-up" size={24} color={DISPLAY_INK} />
              </View>
            )}
          </View>
          <View style={[styles.side, styles.sideRight]}>{children}</View>
        </View>
        {windowHeight > 0 && (
          <Animated.View style={[styles.fold, fold]}>
            <View style={{ height: windowHeight + SILL }}>
              <View style={[styles.view, { height: windowHeight }]}>
                <Sky climb={climb} cityHeight={windowHeight + 56} />
                <Animated.View style={[styles.slab, slab]} />
                <View style={styles.post} />
              </View>
              <Crew
                pose={`${crew}-${mood}` as CrewPose}
                height={crewHeight}
                style={[styles.crew, { top: windowHeight * (crew === 'bix' ? 0.04 : crew === 'nova' ? 0.14 : 0.1) }]}
              />
            </View>
          </Animated.View>
        )}
      </RNAnimated.View>
      <View style={styles.progress}>
        <ProgressBar value={share} height={8} color={LAMP} trackColor={DISPLAY_BG} />
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  cabin: { backgroundColor: skin.wood, borderBottomWidth: 6, borderBottomColor: skin.woodDark, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  side: { flex: 1, alignItems: 'flex-start' },
  sideRight: { alignItems: 'flex-end' },
  close: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.woodDark },
  pressed: { opacity: 0.8 },
  display: { minWidth: 104 },
  arrow: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: DISPLAY_BG, borderRadius: radius.sm },
  fold: { overflow: 'hidden', justifyContent: 'flex-end' },
  view: { marginHorizontal: spacing.lg, borderWidth: 4, borderColor: skin.woodDark, overflow: 'hidden' },
  slab: { position: 'absolute', left: 0, right: 0, top: 0, height: SLAB, backgroundColor: skin.stone },
  // The bar between the two window halves.
  post: { position: 'absolute', top: 0, bottom: 0, left: '50%', width: 16, marginLeft: -8, backgroundColor: skin.wood, borderLeftWidth: 4, borderRightWidth: 4, borderColor: skin.woodDark },
  crew: { position: 'absolute', left: 38 },
  progress: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
}));
