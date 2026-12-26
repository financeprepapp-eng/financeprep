// A deal toy: the acrylic block bankers get for a closed deal. One per finished unit.
// Built from stacked flat layers that shift sideways, which looks like thick cast acrylic
// and works without SVG or 3D. Turns slowly on its own and follows the finger.
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { toyFor, type CrewMember, type ToyShape } from '@/theme';

import { Crew, type CrewPose } from './Crew';

const FILL: Record<ToyShape, number> = {
  house: require('../../../assets/tower/toy-house-fill.webp'),
  hex: require('../../../assets/tower/toy-hex-fill.webp'),
  slab: require('../../../assets/tower/toy-slab-fill.webp'),
  gem: require('../../../assets/tower/toy-gem-fill.webp'),
  tower: require('../../../assets/tower/toy-tower-fill.webp'),
};
const LINE: Record<ToyShape, number> = {
  house: require('../../../assets/tower/toy-house-line.webp'),
  hex: require('../../../assets/tower/toy-hex-line.webp'),
  slab: require('../../../assets/tower/toy-slab-line.webp'),
  gem: require('../../../assets/tower/toy-gem-line.webp'),
  tower: require('../../../assets/tower/toy-tower-line.webp'),
};
const RATIO = 600 / 720;
const LAYERS = 9;
/** Enough layers for toys the size of a coin. */
const SMALL_LAYERS = 4;

export function DealToy({
  unitId,
  title,
  size,
  crew,
  still,
  style,
}: {
  unitId: string;
  /** Engraved on the front. Left out on small toys. */
  title?: string;
  /** Height in points. */
  size: number;
  crew?: CrewMember;
  /** No motion and no touch, for small toys on a shelf. */
  still?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { shape, color } = toyFor(unitId);
  const reduced = useReducedMotion();
  // -1 (turned left) to 1 (turned right)
  const turn = useSharedValue(-0.7);
  const start = useSharedValue(0);
  const moving = !still && !reduced;
  useEffect(() => {
    if (!moving) return;
    turn.value = withRepeat(withTiming(0.7, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [moving, turn]);

  const pan = usePanGesture({
    enabled: !still,
    activeOffsetX: [-6, 6],
    onActivate: () => {
      start.value = turn.value;
    },
    onUpdate: (e) => {
      turn.value = Math.max(-1, Math.min(1, start.value + e.translationX / size));
    },
    onDeactivate: () => {
      turn.value = withSpring(turn.value > 0 ? 0.5 : -0.5, { damping: 14, stiffness: 90 });
    },
  });

  const w = size * RATIO;
  const depth = size * 0.17;
  const layers = still ? SMALL_LAYERS : LAYERS;
  const front = layers - 1;
  const inside = Math.round(front * 0.75);
  const block = (
    <View
      accessible={!!title}
      accessibilityRole={title ? 'image' : undefined}
      accessibilityLabel={title}
      style={[{ width: w + depth, height: size, alignItems: 'center' }, style]}>
      {Array.from({ length: layers }, (_, i) => (
        <Layer key={i} turn={turn} z={i / (front) - 0.5} depth={depth} style={{ width: w, height: size }}>
          <Image
            source={FILL[shape]}
            tintColor={color}
            style={[StyleSheet.absoluteFill, { opacity: i === 0 ? (still ? 0.8 : 0.5) : 0.16 }]}
            contentFit="fill"
          />
          <Image source={LINE[shape]} tintColor={i === front ? '#FFFFFF' : color} style={[StyleSheet.absoluteFill, { opacity: i === front ? 1 : 0.45 }]} contentFit="fill" />
          {i === inside && crew && (
            <Crew pose={`${crew}-${crew === 'theo' ? 'happy' : 'party'}` as CrewPose} height={size * 0.5} style={{ marginTop: size * 0.22 }} />
          )}
          {i === front && title && (
            <View style={[styles.engraving, { bottom: size * 0.07, width: w * 0.72 }]}>
              <Text variant="caption" color="#2B1A0B" numberOfLines={2} maxFontSizeMultiplier={1.1} style={[styles.engraved, { fontSize: Math.max(11, size * 0.055), lineHeight: Math.max(13, size * 0.066) }]}>
                {title}
              </Text>
            </View>
          )}
        </Layer>
      ))}
    </View>
  );
  if (still) return block;
  return (
    <GestureHandlerRootView style={styles.root}>
      <GestureDetector gesture={pan}>{block}</GestureDetector>
    </GestureHandlerRootView>
  );
}

function Layer({ turn, z, depth, style, children }: { turn: SharedValue<number>; z: number; depth: number; style: ViewStyle; children: React.ReactNode }) {
  const a = useAnimatedStyle(() => ({
    transform: [{ translateX: turn.value * z * depth }, { scaleX: 1 - Math.abs(turn.value) * 0.12 }],
  }));
  return <Animated.View style={[styles.layer, style, a]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  root: { alignSelf: 'center' },
  layer: { position: 'absolute', top: 0, alignItems: 'center' },
  engraving: { position: 'absolute', alignItems: 'center' },
  engraved: { textAlign: 'center', fontWeight: '700' },
});
