// Color themes ("palettes"). The look is always the tower (see DESIGN.md); a palette recolors
// its materials (`skin`) and the interface. Each one recolors the brand tokens and gives every app area its
// own background: a soft vertical gradient (top → bottom) in light mode and a deep tinted one
// in dark mode. Pure data, no React Native imports (contrast is checked in tests).
//
// Contrast rules (tests/palettes.test.ts): body text and muted text reach WCAG AA (4.5:1) on
// both gradient stops of every area. The primary color is readable as text on surfaces
// (4.5:1), and button labels on it (white in light mode, near-black in dark mode via
// onColor()) reach 4.5:1 too.

export type PaletteId = 'tower' | 'aurora' | 'ocean' | 'emerald';
export const PALETTE_IDS: PaletteId[] = ['tower', 'aurora', 'ocean', 'emerald'];
export const DEFAULT_PALETTE: PaletteId = 'tower';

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
  /** Fill of the main button. White text must stay readable on it. */
  cta: string;
  navy: string;
  navySoft: string;
  /** Two accent colors for the ambient glow orbs. */
  glowA: string;
  glowB: string;
};

/** Building materials. The same in light and dark mode: at night the lights stay on. */
export type Skin = {
  /** Dark metal: header bar, name plates, facade, elevator shaft. White text on it. */
  steel: string;
  /** Unlit windows and closed floors. */
  steelSoft: string;
  /** Floor slabs and window frames. */
  stone: string;
  /** Elevator frame and desk tops, and their shadow side. */
  wood: string;
  woodDark: string;
};

export type PaletteDef = {
  id: PaletteId;
  skin: Skin;
  /** Swatch colors shown in the picker. */
  swatch: readonly [string, string, string];
  light: BrandTokens;
  dark: BrandTokens;
  areas: Record<Area, { light: Stops; dark: Stops }>;
  /** Accent per career path (white text must stay readable on it). */
  paths: Record<'foundations' | 'ib' | 'pe' | 'quant' | 'quant-trader' | 'quant-researcher', string>;
};

const tower: PaletteDef = {
  id: 'tower',
  swatch: ['#123C45', '#E58A74', '#FFC45C'],
  skin: { steel: '#123C45', steelSoft: '#1D4E59', stone: '#E9D9C6', wood: '#A9793F', woodDark: '#7A5426' },
  light: {
    bg: '#F6EADA',
    surface: '#FFF9EE',
    surfaceAlt: '#F0E2CD',
    border: '#E3D0B4',
    borderStrong: '#C9AC84',
    textMuted: '#5B4C3B',
    textSubtle: '#64543F',
    primary: '#17606C',
    primaryDark: '#10474F',
    primarySoft: '#DCEBE8',
    cta: '#C6402B',
    navy: '#0C2C33',
    navySoft: '#1D4E59',
    glowA: '#E58A74',
    glowB: '#FFC45C',
  },
  dark: {
    bg: '#08191F',
    surface: '#102D36',
    surfaceAlt: '#173B45',
    border: '#24505B',
    borderStrong: '#386977',
    textMuted: '#A9C3C6',
    textSubtle: '#9DB8BC',
    primary: '#7CC7CC',
    primaryDark: '#B5E2E3',
    primarySoft: '#14424C',
    cta: '#C6402B',
    navy: '#06151B',
    navySoft: '#1D4E59',
    glowA: '#E58A74',
    glowB: '#FFC45C',
  },
  areas: {
    base: { light: ['#F6EADA', '#FBF3E7'], dark: ['#0C252D', '#08191F'] },
    welcome: { light: ['#CFE6DF', '#FFF0CF'], dark: ['#0F3039', '#08191F'] },
    onboarding: { light: ['#D6E9E3', '#FBF0DC'], dark: ['#0F3039', '#08191F'] },
    learn: { light: ['#CFE6DF', '#FFF0CF'], dark: ['#0F3039', '#08191F'] },
    interview: { light: ['#FCE3D2', '#FBF1E3'], dark: ['#123640', '#08191F'] },
    profile: { light: ['#FBE6CF', '#FBF3E7'], dark: ['#123640', '#08191F'] },
    lesson: { light: ['#F2E3CF', '#F6EADA'], dark: ['#102D36', '#08191F'] },
    paywall: { light: ['#FFE3BD', '#FBF1E3'], dark: ['#3A2417', '#08191F'] },
  },
  paths: {
    foundations: '#2B7466',
    ib: '#17606C',
    pe: '#8A4B22',
    quant: '#B03F2C',
    'quant-trader': '#B03F2C',
    'quant-researcher': '#7A4668',
  },
};

const aurora: PaletteDef = {
  id: 'aurora',
  skin: { steel: '#241A5C', steelSoft: '#372B7C', stone: '#E4DCF5', wood: '#8A6BB8', woodDark: '#5A4390' },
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
    cta: '#5B45E0',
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
    cta: '#5B45E0',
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
  skin: { steel: '#0B3A5C', steelSoft: '#164F78', stone: '#DCE8EC', wood: '#5F8796', woodDark: '#3C6272' },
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
    cta: '#0A6F8F',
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
    cta: '#0A6F8F',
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
  skin: { steel: '#123F2E', steelSoft: '#1D5641', stone: '#E8E2C8', wood: '#A8873A', woodDark: '#765C20' },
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
    cta: '#0B7A55',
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
    cta: '#0B7A55',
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

export const PALETTES: Record<PaletteId, PaletteDef> = { tower, aurora, ocean, emerald };
