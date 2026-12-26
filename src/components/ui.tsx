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
import Reanimated, {
  useAnimatedStyle,
  useReducedMotion as useReducedMotionUI,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { useReducedMotion } from '@/lib/motion';
import { Backdrop } from '@/components/Backdrop';
import { areaBackground, colors, ink, onColor, maxFontScale, radius, shadow, spacing, themed, tint, type, type Area } from '@/theme';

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

const GLOW_AREAS: Area[] = ['welcome', 'onboarding', 'learn', 'interview', 'profile', 'paywall'];

/**
 * Full-screen container. `area` picks the background of that part of the app (each area has
 * its own gradient per color theme); areas like onboarding and learn also get drifting glow orbs.
 */
export function Screen({
  children,
  style,
  edges = ['top', 'bottom'],
  area = 'base',
  glow,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  area?: Area;
  /** Ambient glow orbs. Defaults to on for the main areas. */
  glow?: boolean;
}) {
  const showGlow = glow ?? GLOW_AREAS.includes(area);
  return (
    <SafeAreaView edges={edges} style={[styles.screen, areaBackground(area), style]}>
      {showGlow && <Backdrop />}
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

/** Flat button with a subtle press state. */
export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  loading,
  style,
  color,
  textColor,
  icon,
}: {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  color?: string;
  /** Overrides the label color, e.g. for a light button on a colored hero. */
  textColor?: string;
  icon?: IconName;
}) {
  const solid = kind === 'primary' || kind === 'success' || kind === 'danger';
  const base =
    kind === 'success' ? colors.success : kind === 'danger' ? colors.danger : (color ?? colors.primary);
  const inactive = disabled && solid;
  const bg = inactive ? colors.surfaceAlt : solid ? base : kind === 'secondary' ? colors.surface : 'transparent';
  const fg = textColor ?? (inactive ? colors.locked : solid ? onColor(base) : color ? ink(color) : colors.primary);

  const press = usePressScale(kind === 'ghost' ? 1 : 0.96, kind === 'ghost' ? 0.6 : 0.92);
  // Solid buttons get a soft top-to-bottom sheen when enabled.
  const sheenBg = solid && !inactive ? { backgroundImage: `linear-gradient(180deg, ${shadeLight(bg)} 0%, ${bg} 100%)` } : null;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || loading) }}
      disabled={disabled || loading}
      accessibilityLabel={title}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={() => {
        // Filled and outlined buttons press in with a light impact.
        // Ghost buttons are plain text actions and stay silent, like system buttons.
        if (kind !== 'ghost') haptics.impact('light');
        onPress?.();
      }}
      style={[
        styles.button,
        { backgroundColor: bg },
        sheenBg,
        kind === 'secondary' && styles.buttonOutline,
        style,
        press.style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={[styles.buttonInner, disabled && !solid && { opacity: 0.45 }]}>
          {icon && <Ionicons name={icon} size={19} color={fg} />}
          <Text variant="bodyBold" color={fg} style={styles.buttonLabel}>
            {title}
          </Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

const AnimatedPressable = Reanimated.createAnimatedComponent(Pressable);

/** Lightens a hex color a little (button sheen). */
function shadeLight(hex: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  const n = parseInt(hex.slice(1), 16);
  const up = (c: number) => Math.round(c + (255 - c) * 0.14);
  return `#${((1 << 24) | (up((n >> 16) & 255) << 16) | (up((n >> 8) & 255) << 8) | up(n & 255)).toString(16).slice(1)}`;
}

/**
 * Springy press feedback for any pressable: shrinks to `to` on press-in and springs back on
 * release. Runs on the UI thread. No scaling when the OS reduce-motion setting is on.
 */
export function usePressScale(to = 0.96, pressedOpacity = 1) {
  const scale = useSharedValue(1);
  const dim = useSharedValue(1);
  const reduced = useReducedMotionUI();
  const style = useAnimatedStyle(() =>
    pressedOpacity === 1 ? { transform: [{ scale: scale.value }] } : { opacity: dim.value, transform: [{ scale: scale.value }] },
  );
  return {
    style,
    onPressIn: () => {
      dim.value = withTiming(pressedOpacity, { duration: 80 });
      if (!reduced && to !== 1) scale.value = withSpring(to, { damping: 18, stiffness: 420 });
    },
    onPressOut: () => {
      dim.value = withTiming(1, { duration: 160 });
      if (!reduced && to !== 1) scale.value = withSpring(1, { damping: 12, stiffness: 260 });
    },
  };
}

/** A short "pop" (scale up, settle) to play when something gets selected. */
export function usePop() {
  const scale = useSharedValue(1);
  const reduced = useReducedMotionUI();
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const pop = () => {
    if (reduced) return;
    scale.value = withSequence(withTiming(1.035, { duration: 110 }), withSpring(1, { damping: 10, stiffness: 240 }));
  };
  return { style, pop };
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
          borderRadius: size * 0.28,
          backgroundColor: soft ? tint(color) : color,
        },
      ]}>
      <Ionicons name={name} size={size * 0.46} color={soft ? ink(color) : colors.white} />
    </View>
  );
}

/** Animated progress bar. */
export function ProgressBar({
  value,
  color = colors.success,
  height = 8,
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
      <Animated.View style={[styles.fill, { width, borderRadius: height / 2, backgroundColor: color }]} />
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
    <View style={[styles.chip, { backgroundColor: tint(color, 0.88) }]}>
      {icon && <Ionicons name={icon} size={12} color={ink(color)} />}
      <Text variant="caption" color={ink(color)} style={style}>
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
      <Ionicons name={icon} size={16} color={c} />
      <Text variant="bodyBold" color={active ? ink(color) : colors.textMuted}>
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
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    Animated.timing(v, {
      toValue: 1,
      duration: 380,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, [v, delay, reduced]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Springs children from small to full size on mount. */
export function PopIn({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const v = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(v, { toValue: 1, friction: 5, tension: 120, useNativeDriver: nativeDriver }),
    ]).start();
  }, [v, delay, reduced]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const opacity = v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  button: {
    minHeight: 50, // above the 44 pt HIG minimum
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  buttonInner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buttonLabel: { fontSize: 16, letterSpacing: 0.1 },
  buttonOutline: { borderWidth: 1, borderColor: colors.borderStrong },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow(1),
  },
  iconBadge: { alignItems: 'center', justifyContent: 'center' },
  track: { overflow: 'hidden', width: '100%' },
  fill: { height: '100%', overflow: 'hidden' },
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
}));
