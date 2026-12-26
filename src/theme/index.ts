// Design tokens of the tower look. The rules are in DESIGN.md. Light, dark and the color theme
// are chosen in Profile.
//
// How theming works: `colors` is a live palette. `applyScheme()` swaps its values in place and
// the root layout remounts the tree, so every render reads the new values. Module-level styles
// must be wrapped in `themed(() => StyleSheet.create({...}))`, which rebuilds them per scheme.
import { Platform, type ViewStyle } from 'react-native';

import { contrast, ink as darkInk } from './contrast';
import { DEFAULT_PALETTE, PALETTES, type Area, type PaletteId, type Skin } from './palettes';

export { AREAS, PALETTE_IDS, PALETTES, type Area, type PaletteId, type Skin } from './palettes';
export * from './tower';

export type Scheme = 'light' | 'dark';

const light = {
  bg: '#F5F6F8',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF0F4',
  border: '#E2E5EA',
  borderStrong: '#CBD1DA',
  text: '#0E1726',
  textMuted: '#566173',
  textSubtle: '#646E7E', // 4.5:1 on bg (WCAG AA)
  primary: '#2A5BD7',
  primaryDark: '#1D449F',
  primarySoft: '#EAF0FC',
  cta: '#2A5BD7',
  navy: '#0E1A2E',
  navySoft: '#1F304D',
  success: '#1E8E5A',
  successDark: '#166B44',
  successSoft: '#E7F5EE',
  danger: '#D0453F',
  dangerDark: '#A8322D',
  dangerSoft: '#FBEDEC',
  warning: '#C98A14',
  warningSoft: '#FBF3E2',
  streak: '#D96C24',
  streakSoft: '#FBEEE4',
  xp: '#6656C9',
  xpSoft: '#EFEDFA',
  gold: '#C29A1B',
  locked: '#B3BAC5',
  white: '#FFFFFF',
  glowA: '#8B6CFF',
  glowB: '#FF7DB8',
};

export type Palette = typeof light;

// In dark mode the "*Dark" tokens are used as readable text on soft fills, so they get lighter.
const dark: Palette = {
  bg: '#0A0E14',
  surface: '#121821',
  surfaceAlt: '#1A222D',
  border: '#232D3A',
  borderStrong: '#313D4D',
  text: '#E6EAF0',
  textMuted: '#9AA5B5',
  textSubtle: '#808A9B', // 4.5:1 on surface (WCAG AA)
  primary: '#5A8BEF',
  primaryDark: '#A3BEF7',
  primarySoft: '#15233D',
  cta: '#2A5BD7',
  navy: '#0F1A2C',
  navySoft: '#2A3B58',
  success: '#3DBE81',
  successDark: '#86DBB0',
  successSoft: '#10281D',
  danger: '#EF6A64',
  dangerDark: '#F6A7A2',
  dangerSoft: '#2D1717',
  warning: '#E5A93A',
  warningSoft: '#2A2111',
  streak: '#F08A45',
  streakSoft: '#2B1C10',
  xp: '#9184EA',
  xpSoft: '#1E1B36',
  gold: '#D9B23A',
  locked: '#4A5566',
  white: '#FFFFFF',
  glowA: '#6C4CFF',
  glowB: '#E0479A',
};

const build = (s: Scheme, p: PaletteId): Palette => ({ ...(s === 'dark' ? dark : light), ...PALETTES[p][s] });

/** Live palette. Read it during render or inside `themed()`, never copy values at module load. */
export const colors: Palette = build('light', DEFAULT_PALETTE);

/** Building materials of the current color theme. Live like `colors`. */
export const skin: Skin = { ...PALETTES[DEFAULT_PALETTE].skin };

/** Current scheme and color theme, outside React. */
export let scheme: Scheme = 'light';
export let palette: PaletteId = DEFAULT_PALETTE;
let version = 0;

/** Switches the live palette (light/dark and color theme). Returns true when something changed. */
export function applyTheme(next: Scheme, nextPalette: PaletteId = palette): boolean {
  if (next === scheme && nextPalette === palette) return false;
  scheme = next;
  palette = PALETTES[nextPalette] ? nextPalette : DEFAULT_PALETTE;
  Object.assign(colors, build(scheme, palette));
  Object.assign(pathColors, PALETTES[palette].paths);
  Object.assign(skin, PALETTES[palette].skin);
  version++;
  return true;
}

/** @deprecated use applyTheme */
export const applyScheme = (next: Scheme) => applyTheme(next);

/** Gradient stops (top, bottom) of an area's background in the current theme. */
export function areaStops(area: Area): readonly [string, string] {
  return PALETTES[palette].areas[area][scheme];
}

/**
 * Background style for a screen of the given area: a vertical gradient where supported
 * (iOS/Android new architecture and web), the bottom color as solid fallback.
 */
export function areaBackground(area: Area): ViewStyle {
  const [top, bottom] = areaStops(area);
  return { backgroundColor: bottom, backgroundImage: `linear-gradient(180deg, ${top} 0%, ${bottom} 62%)` };
}

/**
 * Lazily builds an object (usually a StyleSheet) from the live palette and rebuilds it after a
 * scheme change. Use for every module-level value that reads `colors`.
 */
export function themed<T extends object>(make: () => T): T {
  let cache: T | null = null;
  let builtFor = -1;
  const current = () => {
    if (builtFor !== version || !cache) {
      cache = make();
      builtFor = version;
    }
    return cache;
  };
  return new Proxy({} as T, {
    get: (_, key) => Reflect.get(current(), key),
    has: (_, key) => Reflect.has(current(), key),
    ownKeys: () => Reflect.ownKeys(current()),
    getOwnPropertyDescriptor: (_, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
}

// One accent per career path, from the color theme. Live like `colors`: read during render.
export const pathColors: Record<string, string> = { ...PALETTES[DEFAULT_PALETTE].paths };

/** Subtle diagonal sheen for a solid colored block (hero cards, unit banners). */
export function sheen(hex: string): string {
  return `linear-gradient(135deg, ${shade(hex, -0.12)} 0%, ${hex} 55%, ${shade(hex, 0.12)} 100%)`;
}

function mix(hex: string, target: string, amount: number): string {
  const a = parseInt(hex.replace('#', ''), 16);
  const b = parseInt(target.replace('#', ''), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  const m = (s: number) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * amount);
  return `#${((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1)}`;
}

/** Mixes a hex color with black (amount > 0) or white (amount < 0). */
export function shade(hex: string, amount = 0.22): string {
  return mix(hex, amount > 0 ? '#000000' : '#FFFFFF', Math.abs(amount));
}

/** Soft background of a color: towards white in light mode, towards the surface in dark mode. */
export const tint = (hex: string, amount = 0.88) =>
  mix(hex, scheme === 'dark' ? colors.surface : '#FFFFFF', scheme === 'dark' ? Math.min(amount, 0.82) : amount);

export { contrast, onColor } from './contrast';

/**
 * Readable text version of an accent (WCAG AA, 4.5:1) on `bg`: darkened in light mode,
 * lightened in dark mode. `bg` defaults to the surface color.
 */
export function ink(hex: string, bg?: string): string {
  if (scheme !== 'dark') return darkInk(hex, bg ?? '#FFFFFF');
  const back = bg ?? colors.surface;
  for (let a = 0.2; a <= 0.9; a += 0.05) {
    const c = shade(hex, -a);
    if (contrast(c, back) >= 4.5) return c;
  }
  return '#FFFFFF';
}

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 4, md: 6, lg: 8, xl: 10, pill: 999 } as const;

// Type ramp aligned with Apple's iOS text styles (HIG > Typography): Large Title 34,
// Title 1 28, Title 2 22, Title 3 20, Headline/Body 17, Subheadline 15, Caption 12.
// Nothing goes below 11 pt.
export const type = {
  display: { fontSize: 34, fontWeight: '700' as const, lineHeight: 41, letterSpacing: -0.6 },
  title: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34, letterSpacing: -0.4 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28, letterSpacing: -0.2 },
  h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 25 },
  body: { fontSize: 17, fontWeight: '400' as const, lineHeight: 24 },
  bodyBold: { fontSize: 17, fontWeight: '600' as const, lineHeight: 22 },
  small: { fontSize: 15, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16 },
  overline: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16, letterSpacing: 1 },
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

/** Soft elevation in light mode; dark mode relies on borders instead. */
export function shadow(level: 1 | 2 | 3 = 1, color = '#0E1726'): ViewStyle {
  if (scheme === 'dark') return {};
  const y = level;
  const blur = level * 6;
  const opacity = 0.04 + level * 0.02;
  if (Platform.OS === 'android') return { elevation: level, shadowColor: color };
  return {
    shadowColor: color,
    shadowOffset: { width: 0, height: y },
    shadowOpacity: opacity,
    shadowRadius: blur,
  };
}
