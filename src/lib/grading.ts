import type { NumberInput } from '../content/types';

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
    // "1,5" can only be a decimal: a thousands separator is followed by exactly three digits.
    s = single && (decimalComma || !/,\d{3}$/.test(s)) ? s.replace(',', '.') : s.replace(/,/g, '');
  } else if (lastDot >= 0 && decimalComma) {
    // "1.100" is a thousands separator in these languages, "1.5" is still a decimal.
    const single = s.indexOf('.') === lastDot;
    if (!single || /^-?[1-9]\d{0,2}\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  }
  if (!/^-?\d*\.?\d+$/.test(s)) return null;
  return Number(s);
}

/**
 * Every number the typed text can mean. "0,167" and "1.100" can be read as a decimal or as
 * thousands, depending on the writer's habits, so both readings are returned (likeliest first).
 */
export function numberReadings(input: string, decimalComma = false): number[] {
  const first = parseNumber(input, decimalComma);
  if (first === null) return [];
  const m = /^(-?\d{1,3})[.,](\d{3})$/.exec(input.replace(/[\s\u00a0\u202f$%€£'’]/g, ''));
  return m ? [...new Set([first, Number(`${m[1]}.${m[2]}`), Number(m[1] + m[2])])] : [first];
}

/** True when any reading of the typed text is the answer. */
export function isTypedCorrect(e: Pick<NumberInput, 'answer' | 'tolerance'>, input: string, decimalComma = false): boolean {
  return numberReadings(input, decimalComma).some((v) => isNumberCorrect(e, v));
}

export function isNumberCorrect(e: Pick<NumberInput, 'answer' | 'tolerance'>, value: number) {
  return Math.abs(value - e.answer) <= (e.tolerance ?? 0) + 1e-9;
}
