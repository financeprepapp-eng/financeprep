// Ambient background for a screen area: two large soft color orbs (radial gradients in the
// palette's glow colors) that drift slowly. Runs on the UI thread via Reanimated, ignores
// touches, hidden from screen readers. Static when the OS reduce-motion setting is on.
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, scheme } from '@/theme';

function orb(color: string, alpha: number) {
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0');
  return `radial-gradient(circle at 50% 50%, ${color}${a} 0%, ${color}00 70%)`;
}

export function Backdrop({ strength = 1 }: { strength?: number }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);
  const enter = useSharedValue(reduced ? 1 : 0);

  useEffect(() => {
    if (reduced) {
      enter.value = 1;
      return;
    }
    enter.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
    t.value = withDelay(300, withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduced, t, enter]);

  const size = Math.max(width, 360) * 1.25;
  const alpha = (scheme === 'dark' ? 0.32 : 0.28) * strength;

  const a = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateX: -size * 0.35 + t.value * size * 0.18 },
      { translateY: -size * 0.45 + t.value * size * 0.08 },
      { scale: 0.92 + enter.value * 0.08 + t.value * 0.06 },
    ],
  }));
  const b = useAnimatedStyle(() => ({
    opacity: enter.value,
    transform: [
      { translateX: width - size * 0.6 - t.value * size * 0.14 },
      { translateY: size * 0.1 + t.value * size * 0.12 },
      { scale: 1.04 - t.value * 0.08 },
    ],
  }));

  return (
    <View pointerEvents="none" style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[styles.orb, { width: size, height: size, backgroundImage: orb(colors.glowA, alpha) }, a]} />
      <Animated.View style={[styles.orb, { width: size, height: size, backgroundImage: orb(colors.glowB, alpha * 0.8) }, b]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  orb: { position: 'absolute', top: 0, left: 0, borderRadius: 9999 },
});
