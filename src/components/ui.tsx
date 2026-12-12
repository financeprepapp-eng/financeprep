import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { colors, ink, maxFontScale, minTouch, radius, shade, shadow, spacing, tint, type } from '@/theme';

type Variant = keyof typeof type;
export type IconName = keyof typeof Ionicons.glyphMap;

export function Text({
  variant = 'body',
  color = colors.text,
  style,
  ...props
}: TextProps & { variant?: Variant; color?: string }) {
  // Scales with the iOS text size setting (Dynamic Type), capped per style.
  // Big titles are announced as headings, so VoiceOver users can jump between sections.
  const heading = variant === 'display' || variant === 'title' || variant === 'h2';
  return (
    <RNText
      accessibilityRole={heading ? 'header' : undefined}
      maxFontSizeMultiplier={maxFontScale[variant]}
      {...props}       style={[type[variant], { color }, style]}
    />
  );
}

export function Screen({
  children,
  style,
  edges = ['top', 'bottom'],
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  return (
    <SafeAreaView edges={edges} style={[styles.screen, style]}>
      {children}
    </SafeAreaView>
  );
}

/** Selection haptic: a choice changed (answer tile, language, toggle). */
export function tap() {
  haptics.selection();
}

// Native driver is not available on web.
export const nativeDriver = Platform.OS !== 'web';

type ButtonKind = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger';

/** Chunky 3D button: the face sits on a darker lip and sinks into it on press. */
export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  style,
  color,
  icon,
}: {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  color?: string;
  icon?: IconName;
}) {
  const solid = kind === 'primary' || kind === 'success' || kind === 'danger';
  const base =
    kind === 'success' ? colors.success : kind === 'danger' ? colors.danger : (color ?? colors.primary);
  const inactive = disabled && solid;
  const bg = inactive ? colors.surfaceAlt : solid ? base : kind === 'secondary' ? colors.surface : 'transparent';
  const lip = inactive ? colors.border : solid ? shade(base) : kind === 'secondary' ? colors.borderStrong : 'transparent';
  const fg = inactive ? colors.locked : solid ? colors.white : ink(color ?? colors.primary, colors.surface);
  const lipHeight = kind === 'ghost' ? 0 : 4;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      disabled={disabled || loading}
      accessibilityLabel={title}
      onPress={() => {
        // The 3D face physically sinks into its lip, so it gets a light impact.
        // Ghost buttons are plain text actions and stay silent, like system buttons.
        if (lipHeight > 0) haptics.impact('light');
        onPress?.();
      }}
      style={({ pressed }) => {
        const down = pressed && lipHeight > 0;
        return [
          styles.button,
          {
            backgroundColor: bg,
            borderBottomColor: lip,
            borderBottomWidth: down ? 0 : lipHeight,
            marginTop: down ? lipHeight : 0,
            opacity: disabled && !solid ? 0.45 : kind === 'ghost' && pressed ? 0.6 : 1,
          },
          kind === 'secondary' && styles.buttonOutline,
          style,
        ];
      }}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon && <Ionicons name={icon} size={20} color={fg} />}
          <Text variant="bodyBold" color={fg} style={styles.buttonLabel}>
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Rounded square with an icon, used for list rows and headers. */
export function IconBadge({
  name,
  color,
  size = 44,
  soft,
}: {
  name: IconName;
  color: string;
  size?: number;
  soft?: boolean;
}) {
  return (
    <View
      style={[
        styles.iconBadge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.3,
          backgroundColor: soft ? tint(color) : color,
          borderBottomColor: soft ? tint(color, 0.7) : shade(color),
        },
      ]}>
      <Ionicons name={name} size={size * 0.5} color={soft ? color : colors.white} />
    </View>
  );
}

/** Animated progress bar with a light highlight stripe, like a glossy pill. */
export function ProgressBar({
  value,
  color = colors.success,
  height = 14,
  trackColor = colors.surfaceAlt,
}: {
  value: number;
  color?: string;
  height?: number;
  trackColor?: string;
}) {
  const pct = Math.max(0, Math.min(1, value));
  const anim = useRef(new Animated.Value(pct)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: pct,
      duration: 450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [anim, pct]);

  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }]}>
      <Animated.View style={[styles.fill, { width, borderRadius: height / 2, backgroundColor: color }]}>
        {height >= 10 && (
          <View
            style={[
              styles.shine,
              { top: height * 0.22, height: Math.max(2, height * 0.22), borderRadius: height },
            ]}
          />
        )}
      </Animated.View>
    </View>
  );
}

export function Chip({
  label,
  color = colors.textMuted,
  icon,
  style,
}: {
  label: string;
  color?: string;
  icon?: IconName;
  style?: StyleProp<TextStyle>;
}) {
  return (
    <View style={[styles.chip, { backgroundColor: tint(color, 0.85) }]}>
      {icon && <Ionicons name={icon} size={12} color={color} />}
      <Text variant="caption" color={ink(shade(color, 0.15), tint(color, 0.85))} style={style}>
        {label}
      </Text>
    </View>
  );
}

/** Small pill showing a stat with an icon (streak, XP, goal). */
export function StatPill({
  icon,
  value,
  color,
  active = true,
  label,
}: {
  icon: IconName;
  value: string | number;
  color: string;
  active?: boolean;
  label: string;
}) {
  const c = active ? color : colors.locked;
  return (
    <View accessibilityLabel={label} style={[styles.pill, { backgroundColor: active ? tint(color, 0.88) : colors.surfaceAlt }]}>
      <Ionicons name={icon} size={18} color={c} />
      <Text variant="bodyBold" color={active ? ink(shade(color, 0.1), tint(color, 0.88)) : colors.textMuted}>
        {value}
      </Text>
    </View>
  );
}

/** Fades and slides children in on mount. Use `delay` to stagger lists. */
export function FadeIn({
  children,
  delay = 0,
  from = 12,
  style,
}: {
  children: ReactNode;
  delay?: number;
  from?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 380,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, [v, delay]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Springs children from small to full size on mount. */
export function PopIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 5, tension: 120, useNativeDriver: nativeDriver }),
    ]).start();
  }, [v, delay]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const opacity = v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  button: {
    minHeight: 54, // well above the 44 pt HIG minimum
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttonLabel: { fontSize: 17, letterSpacing: 0.2 },
  buttonOutline: { borderWidth: 2, borderColor: colors.border },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow(1),
  },
  iconBadge: { alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3 },
  track: { overflow: 'hidden', width: '100%' },
  fill: { height: '100%', overflow: 'hidden' },
  shine: { position: 'absolute', left: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.35)' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  divider: { height: 1, backgroundColor: colors.border },
});
