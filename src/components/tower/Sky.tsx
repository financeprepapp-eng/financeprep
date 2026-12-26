// The sky over the city. Follows the learner's clock, dark mode is always night.
// Decorative: ignores touches and is hidden from screen readers.
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { SKY, scheme, skyPhase, type SkyPhase } from '@/theme';

const FAR = require('../../../assets/tower/city-far.webp');
const NEAR = require('../../../assets/tower/city-near.webp');
const WINDOWS = require('../../../assets/tower/city-windows.webp');

/** Current time of day in the tower. Checked again when the app comes back to the front. */
export function useSkyPhase(): SkyPhase {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && setHour(new Date().getHours()));
    return () => sub.remove();
  }, []);
  return skyPhase(hour, scheme === 'dark');
}

export function skyBackground(phase: SkyPhase): ViewStyle {
  const [a, b, c] = SKY[phase].stops;
  return { backgroundColor: b, backgroundImage: `linear-gradient(180deg, ${a} 0%, ${b} 68%, ${c} 100%)` };
}

export function Sky({
  phase,
  city = true,
  cityHeight = 300,
  climb,
  style,
}: {
  /** Fixed time of day. Default: the learner's clock. */
  phase?: SkyPhase;
  city?: boolean;
  /** Height of the skyline at the bottom, in points. */
  cityHeight?: number;
  /** How far up we are, in points: the houses sink by this much, the far row by half. */
  climb?: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
}) {
  const now = useSkyPhase();
  const p = phase ?? now;
  const c = SKY[p];
  const near = useAnimatedStyle(() => ({ transform: [{ translateY: climb ? climb.value : 0 }] }));
  const far = useAnimatedStyle(() => ({ transform: [{ translateY: climb ? climb.value * 0.5 : 0 }] }));
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.clip, skyBackground(p), style]}>
      {city && (
        <>
          <Animated.View style={[styles.row, { height: cityHeight }, far]}>
            <Image source={FAR} tintColor={c.far} style={styles.fill} contentFit="cover" contentPosition="top" />
          </Animated.View>
          <Animated.View style={[styles.row, { height: cityHeight }, near]}>
            <Image source={NEAR} tintColor={c.near} style={styles.fill} contentFit="cover" contentPosition="top" />
            <Image source={WINDOWS} tintColor={c.windows} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
          </Animated.View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  row: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  fill: { flex: 1 },
});
