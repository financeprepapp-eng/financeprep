// WCAG 2.x contrast helpers. Pure functions, no React Native imports (used in tests).

/** Mixes a hex color with black (amount > 0) or white (amount < 0). */
function mixHex(hex: string, amount: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const target = amount > 0 ? 0 : 255;
  const a = Math.abs(amount);
  const mix = (c: number) => Math.round(c + (target - c) * a);
  return `#${((1 << 24) | (mix((n >> 16) & 255) << 16) | (mix((n >> 8) & 255) << 8) | mix(n & 255)).toString(16).slice(1)}`;
}

function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio between two hex colors (1 to 21). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Darkest-needed version of an accent color for text: darkens it until it reaches
 * WCAG AA (4.5:1) on the given background. Icons and shapes can keep the raw color (3:1).
 */
export function ink(hex: string, bg = '#FFFFFF', min = 4.5): string {
  for (let a = 0; a <= 0.9; a += 0.05) {
    const c = a === 0 ? hex : mixHex(hex, a);
    if (contrast(c, bg) >= min) return c;
  }
  return '#000000';
}


/** Near-black used for labels on light accent fills. */
export const ON_LIGHT = '#0B0F1A';

/** Label color for text on a solid fill: white when it reaches 4.5:1, otherwise near-black. */
export function onColor(fill: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(fill)) return '#FFFFFF';
  return contrast('#FFFFFF', fill) >= 4.5 ? '#FFFFFF' : ON_LIGHT;
}
