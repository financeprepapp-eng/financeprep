import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { Text, nativeDriver, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { useReducedMotion } from '@/lib/motion';
import { colors, shade, shadow, themed, tint } from '@/theme';

export type NodeState = 'done' | 'current' | 'open' | 'locked' | 'known';

/** A round 3D "coin" on the learning trail. The current lesson pulses and shows a START bubble. */
export function LessonNode({
  state,
  color,
  label,
  size = 72,
  offset = 0,
  onPress,
}: {
  state: NodeState;
  color: string;
  label: string;
  size?: number;
  offset?: number;
  onPress: () => void;
}) {
  const t = useT();
  const current = state === 'current';
  const locked = state === 'locked';
  // Known from an earlier career: open, but quiet, because it is optional.
  const known = state === 'known';
  const face = locked || known ? colors.surfaceAlt : state === 'open' ? colors.surface : color;
  const lip = locked || known ? colors.borderStrong : state === 'open' ? tint(color, 0.6) : shade(color, 0.25);
  const ring = state === 'open' ? tint(color, 0.6) : 'transparent';
  const iconName = state === 'done' ? 'checkmark' : locked ? 'lock-closed' : known ? 'checkmark-done' : current ? 'play' : 'star';
  const iconColor = locked || known ? colors.locked : state === 'open' ? color : colors.white;
  const lipH = Math.round(size * 0.09);

  const pulse = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!current || reduced) return;
    const p = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 1600, easing: Easing.out(Easing.quad), useNativeDriver: nativeDriver })
    );
    const b = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
        Animated.timing(bob, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: nativeDriver }),
      ])
    );
    p.start();
    b.start();
    return () => {
      p.stop();
      b.stop();
    };
  }, [current, reduced, pulse, bob]);

  const halo = size + 22;

  return (
    <View style={[styles.wrap, { transform: [{ translateX: offset }] }]}>
      {current && (
        <Animated.View
          style={[
            styles.bubble,
            { borderColor: tint(color, 0.7), transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] },
          ]}>
          <Text variant="overline" color={color}>
            {t('node.start')}
          </Text>
          <View style={[styles.bubbleTail, { borderTopColor: colors.surface }]} />
        </Animated.View>
      )}
      <View style={{ width: halo, height: halo, alignItems: 'center', justifyContent: 'center' }}>
        {current && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: halo / 2,
                backgroundColor: color,
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.15] }) }],
              },
            ]}
          />
        )}
        {current && <View pointerEvents="none" style={[styles.ring, { width: halo, height: halo, borderRadius: halo / 2, borderColor: tint(color, 0.75) }]} />}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${t(`node.${state}`)}`}
          disabled={locked}
          onPress={() => {
            tap();
            onPress();
          }}
          style={({ pressed }) => [
            styles.node,
            !locked && shadow(1, color),
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: face,
              borderColor: ring,
              borderWidth: state === 'open' ? 3 : 0,
              borderBottomColor: lip,
              borderBottomWidth: pressed ? 2 : lipH,
              marginTop: pressed ? lipH - 2 : 0,
            },
          ]}>
          <Ionicons name={iconName} size={size * 0.4} color={iconColor} />
        </Pressable>
      </View>
      <Text
        variant="caption"
        color={locked || known ? colors.textSubtle : colors.text}
        numberOfLines={2}
        style={[styles.label, { width: size + 64 }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  wrap: { alignItems: 'center', gap: 4 },
  node: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', borderWidth: 3 },
  label: { textAlign: 'center' },
  bubble: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 2,
    alignItems: 'center',
  },
  bubbleTail: {
    position: 'absolute',
    bottom: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 8,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
}));
