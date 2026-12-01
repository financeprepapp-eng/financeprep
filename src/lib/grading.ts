import type { NumberInput } from '../content/types';

/** Parses "1,100", "1 100", "12.5%" or "-3" into a number. */
/**
 * Reads a typed number. Accepts "1,100", "1 100", "12.5%" and, with decimalComma
 * (German, French, ...), "1,5" and "1.100". When both separators appear, the last one is the decimal point.
 */
export function parseNumber(input: string, decimalComma = false): number | null {
  let s = input.replace(/[\s\u00a0\u202f$%€£'’]/g, '');
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    s = lastComma > lastDot ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lastComma >= 0) {
    const single = s.indexOf(',') === lastComma;
    s = decimalComma && single ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (lastDot >= 0 && decimalComma) {
    // "1.100" is a thousands separator in these languages, "1.5" is still a decimal.
    const single = s.indexOf('.') === lastDot;
    if (!single || /^-?\d{1,3}\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  }
  if (!/^-?\d*\.?\d+$/.test(s)) return null;
  return Number(s);
}

export function isNumberCorrect(e: Pick<NumberInput, 'answer' | 'tolerance'>, value: number) {
  return Math.abs(value - e.answer) <= (e.tolerance ?? 0) + 1e-9;
}
