// Answer and choice tiles of the entry screens: a solid plate with a visible lower edge.
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { Text, usePop, usePressDown } from '@/components/ui';
import { colors, onColor, radius, spacing, themed, tint } from '@/theme';

/** Selectable tile. Shows a round mark unless `mark` is off. */
export function Choice({
  on,
  onPress,
  color = colors.primary,
  role = 'radio',
  mark = role !== 'button',
  style,
  tileStyle,
  index,
  children,
}: {
  on: boolean;
  onPress: () => void;
  color?: string;
  role?: 'radio' | 'checkbox' | 'button';
  mark?: boolean;
  style?: StyleProp<ViewStyle>;
  tileStyle?: StyleProp<ViewStyle>;
  /** Position in the list: tiles come in one after another. Leave out for no entrance. */
  index?: number;
  children: ReactNode;
}) {
  const press = usePressDown(4);
  const reduced = useReducedMotion();
  const { style: popStyle, pop } = usePop();
  return (
    <Animated.View
      entering={index === undefined || reduced ? undefined : FadeInDown.delay(80 + index * 50).duration(260)}
      style={style}>
      <Animated.View style={[styles.grow, popStyle]}>
        <AnimatedPressable
          accessibilityRole={role}
          accessibilityState={role === 'button' ? { selected: on } : { checked: on }}
          onPress={() => {
            if (!on) pop();
            onPress();
          }}
          onPressIn={press.onPressIn}
          onPressOut={press.onPressOut}
          style={[styles.tile, on && { borderColor: color, backgroundColor: tint(color, 0.86) }, tileStyle, press.style]}>
          {children}
          {mark && (
            <View style={[styles.mark, on && { borderColor: color, backgroundColor: color }]}>
              {on && <Ionicons name="checkmark" size={16} color={onColor(color)} />}
            </View>
          )}
        </AnimatedPressable>
      </Animated.View>
    </Animated.View>
  );
}

export function ChoiceLabel({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={styles.label}>
      <Text variant="bodyBold">{title}</Text>
      {sub && (
        <Text variant="small" color={colors.textMuted}>
          {sub}
        </Text>
      )}
    </View>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const styles = themed(() => StyleSheet.create({
  grow: { flexGrow: 1 },
  tile: {
    flexGrow: 1,
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  label: { flex: 1, gap: 2 },
  mark: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
}));
