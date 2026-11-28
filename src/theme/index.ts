// Design tokens. Light mode first (see vault 03-Design). Professional, not cartoonish.
export const colors = {
  bg: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF1F5',
  border: '#DDE2EA',
  text: '#0F1B2D',
  textMuted: '#5B6778',
  primary: '#1B4DFF',
  primaryDark: '#1239C4',
  primarySoft: '#E5ECFF',
  success: '#12A150',
  successSoft: '#E3F6EA',
  danger: '#D93636',
  dangerSoft: '#FCE8E8',
  warning: '#F5A524',
  streak: '#FF7A1A',
  xp: '#7C4DFF',
  locked: '#B8C0CC',
  white: '#FFFFFF',
} as const;

// One accent color per career path.
export const pathColors: Record<string, string> = {
  foundations: '#0EA5A4',
  ib: '#1B4DFF',
  pe: '#7C4DFF',
  quant: '#E8590C',
  'quant-trader': '#E8590C',
  'quant-researcher': '#C2255C',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const type = {
  title: { fontSize: 28, fontWeight: '800' as const, lineHeight: 34 },
  h2: { fontSize: 22, fontWeight: '700' as const, lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: '700' as const, lineHeight: 24 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  small: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16 },
};
