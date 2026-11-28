import type { NumberInput } from '../content/types';

/** Parses "1,100", "1 100", "12.5%" or "-3" into a number. */
export function parseNumber(input: string): number | null {
  const cleaned = input.replace(/[\s,$%€£']/g, '');
  if (!/^-?\d*\.?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function isNumberCorrect(e: Pick<NumberInput, 'answer' | 'tolerance'>, value: number) {
  return Math.abs(value - e.answer) <= (e.tolerance ?? 0) + 1e-9;
}
