// One small tower per career path, in the path's color. Its windows light up when it is chosen.
// Decorative, hidden from screen readers.
import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import type { IconName } from '@/components/ui';
import { LAMP, shade, skin, themed } from '@/theme';

export function PathTower({
  color,
  icon,
  on,
  width,
  height,
  style,
}: {
  color: string;
  icon: IconName;
  on: boolean;
  width: number;
  height: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const light = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    light.value = reduced ? (on ? 1 : 0) : withTiming(on ? 1 : 0, { duration: 500 });
  }, [on, reduced, light]);
  const lit = useAnimatedStyle(() => ({ opacity: light.value }));

  const small = width < 80;
  const frame = small ? 3 : 5;
  const columns = 3;
  const gap = small ? 4 : 7;
  const signH = small ? 24 : 38;
  const pane = (width - frame * 2 - gap * (columns + 1)) / columns;
  // Whole rows that fill the front down to the street.
  const front = height - signH - frame - 2 - gap;
  const rows = Math.max(1, Math.round(front / (pane * 1.15 + gap)));
  const paneH = front / rows - gap;
  const windows = (background: string) =>
    Array.from({ length: rows * columns }, (_, i) => <View key={i} style={{ width: pane, height: paneH, backgroundColor: background }} />);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ width, height }, style]}>
      <View style={[styles.cornice, { height: frame + 2, marginHorizontal: small ? -3 : -5 }]} />
      <View style={[styles.body, { borderLeftWidth: frame, borderRightWidth: frame, backgroundColor: color }]}>
        <View style={[styles.sign, { height: signH, backgroundColor: shade(color, 0.3) }]}>
          <Ionicons name={icon} size={small ? 14 : 22} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <View style={[styles.windows, { gap, padding: gap }]}>{windows(shade(color, 0.42))}</View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.windows, { gap, padding: gap }, lit]}>{windows(LAMP)}</Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  cornice: { backgroundColor: skin.stone },
  body: { flex: 1, borderColor: skin.stone, overflow: 'hidden' },
  sign: { alignItems: 'center', justifyContent: 'center' },
  windows: { flexDirection: 'row', flexWrap: 'wrap' },
}));
