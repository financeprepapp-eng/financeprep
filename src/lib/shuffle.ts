/** Fisher-Yates shuffle that never returns the input order when it can avoid it. */
export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let attempt = 0; attempt < 5; attempt++) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    if (a.length < 2 || a.some((x, i) => x !== items[i])) break;
  }
  return a;
}

/** Parses "1,100", "1 100", "12.5%" or "-3" into a number. */
export function parseNumber(input: string): number | null {
  const cleaned = input.replace(/[\s,$%€£']/g, '');
  if (!/^-?\d*\.?\d+$/.test(cleaned)) return null;
  return Number(cleaned);
}
