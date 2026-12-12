import type { ViewStyle } from 'react-native';

import { colors, minTouch, radius, spacing } from '@/theme';

export type TileState = 'idle' | 'selected' | 'right' | 'wrong' | 'done';

/** Shared 3D tile look for all exercise types: a surface with a darker bottom lip. */
export const tileBase: ViewStyle = {
  borderRadius: radius.lg,
  borderWidth: 2,
  borderBottomWidth: 5,
  borderColor: colors.border,
  borderBottomColor: colors.borderStrong,
  backgroundColor: colors.surface,
  padding: spacing.lg,
  minHeight: minTouch,
};

export const tileState: Record<TileState, ViewStyle> = {
  idle: {},
  selected: { borderColor: colors.primary, borderBottomColor: colors.primaryDark, backgroundColor: colors.primarySoft },
  right: { borderColor: colors.success, borderBottomColor: colors.successDark, backgroundColor: colors.successSoft },
  wrong: { borderColor: colors.danger, borderBottomColor: colors.dangerDark, backgroundColor: colors.dangerSoft },
  done: { borderColor: colors.successSoft, borderBottomColor: colors.successSoft, backgroundColor: colors.successSoft, opacity: 0.55 },
};

export const tileText: Record<TileState, string> = {
  idle: colors.text,
  selected: colors.primaryDark,
  right: colors.successDark,
  wrong: colors.dangerDark,
  done: colors.successDark,
};

/** Pressed tiles sink into their lip. */
export const pressedTile: ViewStyle = { borderBottomWidth: 2, marginTop: 3 };
