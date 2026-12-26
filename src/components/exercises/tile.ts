import type { ViewStyle } from 'react-native';

import { LAMP, LAMP_INK, colors, minTouch, onColor, skin, spacing, themed } from '@/theme';

export type TileState = 'idle' | 'selected' | 'right' | 'wrong' | 'done';

/** Height of the visible lower edge of an answer key. */
export const KEY_EDGE = 6;

/** Shared look of all answers: a cream elevator key with a wooden rim and a lower edge. */
export const tileBase: ViewStyle = themed(() => ({
  borderRadius: 24,
  borderWidth: 3,
  borderBottomWidth: KEY_EDGE,
  borderColor: skin.wood,
  borderBottomColor: skin.woodDark,
  backgroundColor: colors.surface,
  paddingHorizontal: spacing.lg,
  paddingVertical: spacing.md,
  minHeight: minTouch,
}));

/** A pressed key lights up like in an elevator. Right and wrong are solid green and red. */
export const tileState: Record<TileState, ViewStyle> = themed(() => ({
  idle: {},
  selected: { borderColor: skin.woodDark, borderBottomColor: skin.woodDark, backgroundColor: LAMP },
  right: { borderColor: colors.success, borderBottomColor: colors.success, backgroundColor: colors.successDark },
  wrong: { borderColor: colors.danger, borderBottomColor: colors.danger, backgroundColor: colors.dangerDark },
  done: { borderColor: colors.success, borderBottomColor: colors.success, backgroundColor: colors.successSoft },
}));

export const tileText: Record<TileState, string> = themed(() => ({
  idle: colors.text,
  selected: LAMP_INK,
  right: onColor(colors.successDark),
  wrong: onColor(colors.dangerDark),
  done: colors.successDark,
}));
