// Celebration effects: confetti, sparkle burst, count-up numbers, soft disc.
// All use RN Animated with the native driver where possible and do nothing fancy when
// the OS reduce-motion setting is on (static end state, no particles).
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { nativeDriver } from '@/components/ui';
import { useReducedMotion } from '@/lib/motion';
import { LAMP, PLANT, WALLS, colors, skin } from '@/theme';

/** Paper from the building: lamp light, room walls, brass and the main button color. */
const confettiColors = () => [colors.cta, LAMP, WALLS[2], skin.stone, PLANT.leaf, WALLS[3]];

/** One-shot confetti burst from the top centre of its parent. Fills the parent, ignores touches. */
export function Confetti({ count = 36, delay = 150 }: { count?: number; delay?: number }) {
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const [t] = useState(() => new Animated.Value(0));
  const pieces = useMemo(
    () => {
      const CONFETTI_COLORS = confettiColors();
      return Array.from({ length: count }, (_, i) => {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
        const speed = 0.35 + Math.random() * 0.45;
        return {
          dx: Math.cos(angle) * width * speed,
          up: Math.sin(angle) * height * 0.22 * speed,
          fall: height * (0.4 + Math.random() * 0.3),
          spin: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 540),
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          w: 6 + Math.random() * 5,
          h: 10 + Math.random() * 8,
          round: Math.random() > 0.85,
        };
      });
    },
    [count, width, height],
  );

  useEffect(() => {
    if (reduced) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 2600, delay, easing: Easing.linear, useNativeDriver: nativeDriver }).start();
  }, [reduced, t, delay]);

  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {pieces.map((p, i) => {
        // Fast burst out and up, then gravity pulls it down.
        const translateX = t.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, p.dx * 0.8, p.dx] });
        const translateY = t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, p.up, p.fall] });
        const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] });
        const opacity = t.interpolate({ inputRange: [0, 0.05, 0.75, 1], outputRange: [0, 1, 1, 0] });
        return (
          <Animated.View
            key={i}
            style={[
              styles.piece,
              {
                left: width / 2 - p.w / 2,
                width: p.w,
                height: p.round ? p.w : p.h,
                borderRadius: p.round ? p.w / 2 : 1,
                backgroundColor: p.color,
                opacity,
                transform: [{ translateX }, { translateY }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

/** Ring of small paper squares that bursts out from the centre of its children (e.g. a correct-answer icon). */
export function SparkleBurst({ children, color = colors.success, play = true }: { children: ReactNode; color?: string; play?: boolean }) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced || !play) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 650, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [reduced, play, t]);
  const dots = 6;
  return (
    <View style={styles.burstWrap}>
      {!reduced &&
        play &&
        Array.from({ length: dots }, (_, i) => {
          const a = (i / dots) * Math.PI * 2;
          const r = i % 2 ? 24 : 29;
          return (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[
                styles.dot,
                {
                  backgroundColor: color,
                  opacity: t.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
                  transform: [
                    { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * r] }) },
                    { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * r] }) },
                    { scale: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 0.4] }) },
                  ],
                },
              ]}
            />
          );
        })}
      {children}
    </View>
  );
}

/** Number that counts up from 0 to `value`. Shows the final value at once with reduce motion. */
export function CountUp({
  value,
  prefix = '',
  suffix = '',
  delay = 0,
  duration = 900,
  render,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  duration?: number;
  render: (text: string) => ReactNode;
}) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);
  useEffect(() => {
    if (reduced || value === 0) {
      setShown(value);
      return;
    }
    const v = new Animated.Value(0);
    const id = v.addListener(({ value: x }) => setShown(Math.round(x)));
    // JS driver: we read the value every frame to update the text.
    Animated.timing(v, { toValue: value, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => {
      v.stopAnimation();
      v.removeListener(id);
    };
  }, [value, reduced, delay, duration]);
  return <>{render(`${prefix}${shown}${suffix}`)}</>;
}

/** Flat, quiet disc behind its children. Opens once and then stays still. */
export function GlowPulse({ children, color, size, style }: { children: ReactNode; color: string; size: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced) {
      t.setValue(1);
      return;
    }
    Animated.timing(t, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: nativeDriver }).start();
  }, [reduced, t]);
  return (
    <View style={[styles.glowWrap, { width: size, height: size }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0, 0.2] }),
            transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
          },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute', top: '22%' },
  burstWrap: { alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', width: 6, height: 6, borderRadius: 1 },
  glowWrap: { alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute' },
});
