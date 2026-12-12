// Apple "Liquid Glass" surfaces where they are real, solid surfaces everywhere else.
// - iOS 26+: native glass via expo-glass-effect.
// - Web (preview): CSS backdrop blur, a close approximation.
// - Android and older iOS: the solid fallback colour (Android blur is costly and doesn't look like glass).
// Reduce transparency (iOS setting) always gives the solid fallback.
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useReducedTransparency } from '@/lib/motion';
import { scheme, themed } from '@/theme';

const nativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();

/** Whether glass is drawn at all on this device (ignores the reduce-transparency setting). */
export const glassSupported = nativeGlass || Platform.OS === 'web';

export function useGlass(): boolean {
  const reduced = useReducedTransparency();
  return glassSupported && !reduced;
}

export function Glass({
  children,
  style,
  fallback,
  tint,
  interactive,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Solid colour used where glass isn't available. */
  fallback: string;
  /** Optional colour wash over the glass (e.g. green for a correct answer). */
  tint?: string;
  interactive?: boolean;
}) {
  const glass = useGlass();
  if (glass && nativeGlass) {
    return (
      <GlassView style={style} glassEffectStyle="regular" tintColor={tint} isInteractive={interactive} colorScheme={scheme}>
        {children}
      </GlassView>
    );
  }
  if (glass) {
    return (
      <View style={[style, styles.web, tint ? { backgroundColor: withAlpha(tint, 0.55) } : null]}>
        <View pointerEvents="none" style={styles.webHighlight} />
        {children}
      </View>
    );
  }
  return <View style={[style, { backgroundColor: fallback }]}>{children}</View>;
}

/** #RRGGBB + alpha → rgba(). */
function withAlpha(hex: string, a: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

// Rebuilt per light/dark scheme: a light frosted pane, or a dark smoked one.
const styles = themed(() => {
  const dark = scheme === 'dark';
  return StyleSheet.create({
    web: {
      backgroundColor: dark ? 'rgba(18, 24, 33, 0.66)' : 'rgba(255, 255, 255, 0.62)',
      // react-native-web passes these through to CSS.
      backdropFilter: 'blur(24px) saturate(180%)',
      borderColor: dark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.7)',
      borderWidth: StyleSheet.hairlineWidth,
      overflow: 'hidden',
    } as ViewStyle,
    // Soft specular highlight along the top edge, like light catching glass.
    webHighlight: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 1,
      backgroundColor: dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.9)',
    },
  });
});
