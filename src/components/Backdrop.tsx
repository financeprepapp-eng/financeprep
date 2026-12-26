// Ambient background for a screen area: the city as a quiet silhouette at the bottom of the
// screen. Drawn in the panel color, so text on top keeps its contrast. Ignores touches and is
// hidden from screen readers. For the full sky use <Sky> from components/tower.
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme';

const NEAR = require('../../assets/tower/city-near.webp');

export function Backdrop({ height = 220 }: { height?: number }) {
  return (
    <View pointerEvents="none" style={[styles.wrap, { height }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={NEAR} tintColor={colors.surfaceAlt} style={styles.fill} contentFit="cover" contentPosition="top" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  fill: { flex: 1 },
});
