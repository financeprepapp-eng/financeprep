import type { ViewStyle } from 'react-native';

import { colors, minTouch, radius, spacing, themed } from '@/theme';

export type TileState = 'idle' | 'selected' | 'right' | 'wrong' | 'done';

/** Shared flat tile look for all exercise types: a surface with a thin border. */
export const tileBase: ViewStyle = themed(() => ({
  borderRadius: radius.lg,
  borderWidth: 1.5,
  borderColor: colors.border,
  backgroundColor: colors.surface,
  padding: spacing.lg,
  minHeight: minTouch,
}));

export const tileState: Record<TileState, ViewStyle> = themed(() => ({
  idle: {},
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  right: { borderColor: colors.success, backgroundColor: colors.successSoft },
  wrong: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
  done: { borderColor: colors.successSoft, backgroundColor: colors.successSoft, opacity: 0.55 },
}));

export const tileText: Record<TileState, string> = themed(() => ({
  idle: colors.text,
  selected: colors.primaryDark,
  right: colors.successDark,
  wrong: colors.dangerDark,
  done: colors.successDark,
}));

/** Pressed tiles dim slightly. */
export const pressedTile: ViewStyle = { opacity: 0.8 };
