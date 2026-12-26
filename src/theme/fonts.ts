// Display font of the tower look: Josefin Sans Bold, like old elevator signs (OFL, see
// assets/fonts/JosefinSans-OFL.txt). It has no Cyrillic or Chinese letters, so Russian and
// Chinese use the system font.
import type { TextStyle } from 'react-native';

import { getLocale, type Locale } from '@/i18n';

export const DISPLAY_FONT = 'JosefinSans_700Bold';
export const FONT_FILES = { [DISPLAY_FONT]: require('../../assets/fonts/JosefinSans_700Bold.ttf') };

const NO_GLYPHS: Locale[] = ['ru', 'zh'];

/** Style for display text. The padding centers the font, which sits high in its line. */
export function displayFont(fontSize: number, locale: Locale = getLocale()): TextStyle | null {
  if (NO_GLYPHS.includes(locale)) return null;
  return { fontFamily: DISPLAY_FONT, fontWeight: 'normal', paddingTop: Math.round(fontSize * 0.14) };
}
