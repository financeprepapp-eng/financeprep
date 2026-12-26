import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

import { nativeDriver } from '@/components/ui';
import { useReducedMotion } from '@/lib/motion';
import { palette, PALETTES } from '@/theme';

/** Background colours the artwork is drawn for (always dark), from the current color theme. */
export function horizonColors() {
  const p = PALETTES[palette];
  const [top, bottom] = p.areas.welcome.dark;
  return { top, bottom, planet: bottom, glow: p.dark.glowA };
}


const rgb = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// Many faint stacked rings above the rim. Their overlap adds up to a soft gradient glow,
// from a wide haze in the theme's glow color to a tight, near-white edge.
function halos(glow: string) {
  const [r0, g0, b0] = rgb(glow);
  return Array.from({ length: 18 }, (_, i) => {
    const k = i / 17; // 0 = outermost, 1 = closest to the rim
    const lift = Math.round(64 * (1 - k) ** 1.6) + 1;
    const mix = (c: number, to: number) => Math.round(c + (to - c) * k * 0.85);
    return { lift, color: `rgba(${mix(r0, 225)}, ${mix(g0, 230)}, ${mix(b0, 255)}, ${(0.035 + 0.05 * k).toFixed(3)})` };
  });
}

// Sunrise flare at the top of the rim: stacked ellipses, wide and faint to small and bright.
const FLARE = Array.from({ length: 16 }, (_, i) => {
  const k = i / 15;
  return { w: Math.round(360 - 310 * k), h: Math.round(48 - 40 * k), a: (0.025 + 0.045 * k).toFixed(3) };
});

/**
 * Dark "planet horizon" artwork: a huge dark circle whose rim glows, with a slow breathing
 * light. Pure Views (no images, no SVG), so it is cheap and looks the same on iOS, Android, web.
 * Static when the OS reduce-motion setting is on.
 */
export function HorizonGlow({ height = 280 }: { height?: number }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const breathe = useRef(new Animated.Value(1)).current;
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      breathe.setValue(1);
      rise.setValue(1);
      return;
    }
    rise.setValue(0);
    Animated.timing(rise, {
      toValue: 1,
      duration: 1400,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 0.55, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
        Animated.timing(breathe, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, breathe, rise]);

  const { planet, glow } = horizonColors();
  const HALOS = halos(glow);
  const size = Math.max(width, 360) * 2.6;
  const top = height * 0.5; // where the rim sits
  const circle = (lift: number) => ({
    width: size + lift * 2,
    height: size + lift * 2,
    borderRadius: (size + lift * 2) / 2,
    top: top - lift,
    left: (width - size) / 2 - lift,
  });
  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  const flare = breathe.interpolate({ inputRange: [0.55, 1], outputRange: [0.75, 1.1] });

  return (
    <View pointerEvents="none" style={[styles.wrap, { height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: rise, transform: [{ translateY }] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: breathe }]}>
          {HALOS.map((h) => (
            <View key={h.lift} style={[styles.abs, circle(h.lift), { backgroundColor: h.color }]} />
          ))}
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: breathe, transform: [{ scaleX: flare }] }]}>
          {FLARE.map((f) => (
            <View
              key={f.w}
              style={[
                styles.abs,
                { width: f.w, height: f.h, borderRadius: f.h / 2, top: top - f.h / 2, left: width / 2 - f.w / 2 },
                { backgroundColor: `rgba(235, 240, 255, ${f.a})` },
              ]}
            />
          ))}
        </Animated.View>
        <View style={[styles.abs, circle(0), styles.planet, { backgroundColor: planet }]} />
        <View style={[styles.spark, { top: top - 1, left: width / 2 - 22 }]} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  abs: { position: 'absolute' },
  planet: {
    borderTopWidth: 1.5,
    borderColor: 'rgba(225, 233, 255, 0.85)',
  },
  spark: {
    position: 'absolute',
    width: 44,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
});
