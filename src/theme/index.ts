// Design tokens. Light mode first (see vault 03-Design). Professional, not cartoonish.
// Duolingo-like feel: chunky 3D buttons and tiles (a darker "lip" under each surface),
// soft shadows, rounded shapes, one bold accent per career path.
import { Platform, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF0F6',
  border: '#E1E6EF',
  borderStrong: '#CDD4E0',
  text: '#0D1B2E',
  textMuted: '#5E6B7E',
  // Text colors meet WCAG AA (4.5:1) on bg and surface. Use ink() for accent-colored text.
  textSubtle: '#637083',
  primary: '#2456F5',
  primaryDark: '#163CC0',
  primarySoft: '#E6EDFF',
  navy: '#0F1F3D',
  navySoft: '#1C2F55',
  success: '#15803D',
  successDark: '#0F7A37',
  successSoft: '#E4F7EA',
  danger: '#C92A2A',
  dangerDark: '#B02828',
  dangerSoft: '#FDECEC',
  warning: '#F5A524',
  warningSoft: '#FFF4DE',
  streak: '#FF7A1A',
  streakSoft: '#FFEEDF',
  xp: '#7C4DFF',
  xpSoft: '#EFE9FF',
  gold: '#F2B705',
  locked: '#B5BECB',
  white: '#FFFFFF',
} as const;

// One accent color per career path.
export const pathColors: Record<string, string> = {
  foundations: '#0EA5A4',
  ib: '#2456F5',
  pe: '#7C4DFF',
  quant: '#E8590C',
  'quant-trader': '#E8590C',
  'quant-researcher': '#C2255C',
};

/** Mixes a hex color with black (amount > 0) or white (amount < 0). */
export function shade(hex: string, amount = 0.22): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const target = amount > 0 ? 0 : 255;
  const a = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * a);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export { contrast, ink } from './contrast';

/** Very light tint of a color, for soft backgrounds. */
export const tint = (hex: string, amount = 0.88) => shade(hex, -amount);

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

// Type ramp aligned with Apple's iOS text styles (HIG > Typography): Large Title 34,
// Title 1 28, Title 2 22, Title 3 20, Headline/Body 17, Subheadline 15, Caption 12.
// Weights stay heavier than system defaults for the playful look. Nothing goes below 11 pt.
export const type = {
  display: { fontSize: 34, fontWeight: '900' as const, lineHeight: 41, letterSpacing: -0.4 },
  title: { fontSize: 28, fontWeight: '800' as const, lineHeight: 34, letterSpacing: -0.3 },
  h2: { fontSize: 22, fontWeight: '800' as const, lineHeight: 28, letterSpacing: -0.2 },
  h3: { fontSize: 20, fontWeight: '700' as const, lineHeight: 25, letterSpacing: -0.1 },
  body: { fontSize: 17, fontWeight: '400' as const, lineHeight: 24 },
  bodyBold: { fontSize: 17, fontWeight: '700' as const, lineHeight: 22 },
  small: { fontSize: 15, fontWeight: '500' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '700' as const, lineHeight: 16 },
  overline: { fontSize: 12, fontWeight: '800' as const, lineHeight: 16, letterSpacing: 1.2 },
};

/**
 * Dynamic Type: how far each style may grow with the iOS text size setting.
 * Body text may reach 200% (HIG accessibility minimum); large titles grow less so they
 * still fit on one or two lines.
 */
export const maxFontScale: Record<keyof typeof type, number> = {
  display: 1.4,
  title: 1.5,
  h2: 1.6,
  h3: 1.8,
  body: 2,
  bodyBold: 2,
  small: 2,
  caption: 1.8,
  overline: 1.6,
};

/** Apple's minimum comfortable hit target (HIG > Accessibility): 44 x 44 pt. */
export const minTouch = 44;

/** Soft elevation. Uses boxShadow on web, shadow props on iOS, elevation on Android. */
export function shadow(level: 1 | 2 | 3 = 1, color = '#0D1B2E'): ViewStyle {
  const y = level * 2;
  const blur = level * 6;
  const opacity = 0.05 + level * 0.025;
  if (Platform.OS === 'android') return { elevation: level * 2, shadowColor: color };
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur,
  };
}
