import type { ReactNode } from 'react';
import { Pressable, type AccessibilityRole, type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { tap, usePressDown } from '@/components/ui';

import { KEY_EDGE, tileBase, tileState, type TileState } from './tile';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** One answer as an elevator key. Goes down while it is pressed. */
export function Key({
  state,
  disabled,
  role = 'button',
  a11yState,
  onPress,
  style,
  children,
}: {
  state: TileState;
  disabled: boolean;
  role?: AccessibilityRole;
  a11yState?: AccessibilityState;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const press = usePressDown(KEY_EDGE);
  return (
    <AnimatedPressable
      accessibilityRole={role}
      accessibilityState={a11yState}
      disabled={disabled}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={() => {
        tap();
        onPress();
      }}
      style={[tileBase, style, tileState[state], press.style]}>
      {children}
    </AnimatedPressable>
  );
}
