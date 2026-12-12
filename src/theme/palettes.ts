// Color themes ("palettes"). Each one recolors the brand tokens and gives every app area its
// own background: a soft vertical gradient (top → bottom) in light mode and a deep tinted one
// in dark mode. Pure data, no React Native imports (contrast is checked in tests).
//
// Contrast rules (tests/palettes.test.ts): body text and muted text reach WCAG AA (4.5:1) on
// both gradient stops of every area. The primary color is readable as text on surfaces
// (4.5:1), and button labels on it (white in light mode, near-black in dark mode via
// onColor()) reach 4.5:1 too.

export type PaletteId = 'aurora' | 'ocean' | 'emerald';
export const PALETTE_IDS: PaletteId[] = ['aurora', 'ocean', 'emerald'];
export const DEFAULT_PALETTE: PaletteId = 'aurora';

/** Screen groups that get their own background. */
export type Area = 'base' | 'welcome' | 'onboarding' | 'learn' | 'interview' | 'profile' | 'lesson' | 'paywall';
export const AREAS: Area[] = ['base', 'welcome', 'onboarding', 'learn', 'interview', 'profile', 'lesson', 'paywall'];

/** Gradient stops, top to bottom. */
export type Stops = readonly [string, string];

/** Brand tokens a palette may replace. Everything else (success, danger, streak …) stays. */
export type BrandTokens = {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderStrong: string;
  textMuted: string;
  textSubtle: string;
  primary: string;
  primaryDark: string;
  primarySoft: string;
  navy: string;
  navySoft: string;
  /** Two accent colors for the ambient glow orbs. */
  glowA: string;
  glowB: string;
};

export type PaletteDef = {
  id: PaletteId;
  /** Swatch colors shown in the picker. */
  swatch: readonly [string, string, string];
  light: BrandTokens;
  dark: BrandTokens;
  areas: Record<Area, { light: Stops; dark: Stops }>;
  /** Accent per career path (white text must stay readable on it). */
  paths: Record<'foundations' | 'ib' | 'pe' | 'quant' | 'quant-trader' | 'quant-researcher', string>;
};

const aurora: PaletteDef = {
  id: 'aurora',
  swatch: ['#5B45E0', '#E86AA6', '#F2B544'],
  light: {
    bg: '#F6F4FE',
    surface: '#FFFFFF',
    surfaceAlt: '#EFECFB',
    border: '#E4E0F5',
    borderStrong: '#CBC4EA',
    textMuted: '#57536E',
    textSubtle: '#615C7A',
    primary: '#5B45E0',
    primaryDark: '#3E2BB0',
    primarySoft: '#EEEBFD',
    navy: '#1A1240',
    navySoft: '#2E2466',
    glowA: '#8B6CFF',
    glowB: '#FF7DB8',
  },
  dark: {
    bg: '#0C0A1A',
    surface: '#16122C',
    surfaceAlt: '#1F1A3A',
    border: '#2B2549',
    borderStrong: '#3B3462',
    textMuted: '#ABA6C6',
    textSubtle: '#9690B5',
    primary: '#9A88FF',
    primaryDark: '#C4BAFF',
    primarySoft: '#241D4D',
    navy: '#120D2C',
    navySoft: '#2A2258',
    glowA: '#6C4CFF',
    glowB: '#E0479A',
  },
  areas: {
    base: { light: ['#F2EFFF', '#F8F7FD'], dark: ['#15102E', '#0C0A1A'] },
    welcome: { light: ['#E6E0FF', '#FCE8F2'], dark: ['#251A5C', '#0C0A1A'] },
    onboarding: { light: ['#E9E3FF', '#FDEEF5'], dark: ['#24195A', '#0E0B1E'] },
    learn: { light: ['#ECE7FF', '#F8F7FD'], dark: ['#1C1546', '#0C0A1A'] },
    interview: { light: ['#E0F0FF', '#F5F8FD'], dark: ['#0D2346', '#0A0D1C'] },
    profile: { light: ['#FFE9DE', '#FBF8F6'], dark: ['#3A1B1E', '#100B14'] },
    lesson: { light: ['#F3F0FF', '#FFFFFF'], dark: ['#171233', '#0C0A1A'] },
    paywall: { light: ['#FFEFD2', '#F6F1FF'], dark: ['#3A2A0A', '#0C0A1A'] },
  },
  paths: {
    foundations: '#127D78',
    ib: '#4A55DB',
    pe: '#A3409A',
    quant: '#B54E1C',
    'quant-trader': '#B54E1C',
    'quant-researcher': '#C23A63',
  },
};

const ocean: PaletteDef = {
  id: 'ocean',
  swatch: ['#0A6F8F', '#2BB3C0', '#7FA7FF'],
  light: {
    bg: '#F2F8FA',
    surface: '#FFFFFF',
    surfaceAlt: '#E7F1F4',
    border: '#D7E5EA',
    borderStrong: '#B9D0D8',
    textMuted: '#4D616A',
    textSubtle: '#566A73',
    primary: '#0A6F8F',
    primaryDark: '#06526A',
    primarySoft: '#E1F2F7',
    navy: '#062530',
    navySoft: '#0E3A48',
    glowA: '#2BB3C0',
    glowB: '#6F9BFF',
  },
  dark: {
    bg: '#061418',
    surface: '#0D1F25',
    surfaceAlt: '#142A31',
    border: '#1E3740',
    borderStrong: '#2B4A55',
    textMuted: '#9DB5BD',
    textSubtle: '#88A1AA',
    primary: '#35B3D1',
    primaryDark: '#9EDCEE',
    primarySoft: '#0F2F3A',
    navy: '#04161C',
    navySoft: '#0F3440',
    glowA: '#1AA6B5',
    glowB: '#3E6FE0',
  },
  areas: {
    base: { light: ['#E4F3F7', '#F4F9FB'], dark: ['#08252D', '#061418'] },
    welcome: { light: ['#D3EFF4', '#E6ECFF'], dark: ['#063947', '#061418'] },
    onboarding: { light: ['#D6F0F5', '#E9EEFF'], dark: ['#07384A', '#07121C'] },
    learn: { light: ['#DCF2F6', '#F4F9FB'], dark: ['#072F3C', '#061418'] },
    interview: { light: ['#E2EAFF', '#F5F7FD'], dark: ['#0F2252', '#070F1C'] },
    profile: { light: ['#DDF5EA', '#F5FAF8'], dark: ['#07392A', '#05140F'] },
    lesson: { light: ['#EBF6F9', '#FFFFFF'], dark: ['#0A232B', '#061418'] },
    paywall: { light: ['#FFF0D6', '#E8F5F8'], dark: ['#3A2A08', '#061418'] },
  },
  paths: {
    foundations: '#147D66',
    ib: '#1F63C4',
    pe: '#6150CC',
    quant: '#B5511B',
    'quant-trader': '#B5511B',
    'quant-researcher': '#B83A66',
  },
};

const emerald: PaletteDef = {
  id: 'emerald',
  swatch: ['#0B7A55', '#D9A520', '#1F3B33'],
  light: {
    bg: '#F4F8F5',
    surface: '#FFFFFF',
    surfaceAlt: '#E9F1EC',
    border: '#DAE6DE',
    borderStrong: '#BDD1C4',
    textMuted: '#4E6157',
    textSubtle: '#57695F',
    primary: '#0B7A55',
    primaryDark: '#075A3E',
    primarySoft: '#E2F4EB',
    navy: '#0B2219',
    navySoft: '#163A2C',
    glowA: '#24B47E',
    glowB: '#F0C24A',
  },
  dark: {
    bg: '#07120D',
    surface: '#0F1D17',
    surfaceAlt: '#162820',
    border: '#20372C',
    borderStrong: '#2D4B3C',
    textMuted: '#A0B8AB',
    textSubtle: '#8BA597',
    primary: '#2FB383',
    primaryDark: '#96E0BF',
    primarySoft: '#0F2F22',
    navy: '#06130D',
    navySoft: '#123526',
    glowA: '#169C6B',
    glowB: '#C99A1E',
  },
  areas: {
    base: { light: ['#E6F4EC', '#F6FAF7'], dark: ['#0B271B', '#07120D'] },
    welcome: { light: ['#DAF2E4', '#FFF3D6'], dark: ['#0C3A27', '#07120D'] },
    onboarding: { light: ['#DCF3E6', '#FFF4DA'], dark: ['#0B3826', '#0A120B'] },
    learn: { light: ['#E0F4E9', '#F6FAF7'], dark: ['#0A3122', '#07120D'] },
    interview: { light: ['#E3ECF9', '#F5F8FC'], dark: ['#0D2238', '#070E14'] },
    profile: { light: ['#FFF1D6', '#FAF8F2'], dark: ['#3A2C0A', '#100D06'] },
    lesson: { light: ['#EDF8F2', '#FFFFFF'], dark: ['#0C2219', '#07120D'] },
    paywall: { light: ['#FFEBC2', '#EEF8F2'], dark: ['#3D2E06', '#07120D'] },
  },
  paths: {
    foundations: '#2A7A3B',
    ib: '#2459B8',
    pe: '#8A5418',
    quant: '#B8501C',
    'quant-trader': '#B8501C',
    'quant-researcher': '#A33A62',
  },
};

export const PALETTES: Record<PaletteId, PaletteDef> = { aurora, ocean, emerald };
