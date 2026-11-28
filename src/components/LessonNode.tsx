import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import { colors } from '@/theme';

export type NodeState = 'done' | 'current' | 'open' | 'locked';

export function LessonNode({
  state,
  color,
  label,
  size = 68,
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
  const bg = state === 'locked' ? colors.surfaceAlt : state === 'done' ? color : state === 'current' ? color : colors.surface;
  const border = state === 'locked' ? colors.border : color;
  const iconName =
    state === 'done' ? 'checkmark' : state === 'locked' ? 'lock-closed' : state === 'current' ? 'play' : 'star';
  const iconColor = state === 'locked' ? colors.locked : state === 'open' ? color : colors.white;

  return (
    <View style={[styles.wrap, { transform: [{ translateX: offset }] }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${state}`}
        disabled={state === 'locked'}
        onPress={() => {
          tap();
          onPress();
        }}
        style={({ pressed }) => [
          styles.node,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bg,
            borderColor: border,
            opacity: pressed ? 0.8 : 1,
            transform: [{ scale: state === 'current' ? 1.08 : 1 }],
          },
        ]}>
        <Ionicons name={iconName} size={size * 0.42} color={iconColor} />
      </Pressable>
      <Text
        variant="caption"
        color={state === 'locked' ? colors.locked : colors.text}
        numberOfLines={2}
        style={[styles.label, { width: size + 56 }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  node: { alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderBottomWidth: 7 },
  label: { textAlign: 'center' },
});
