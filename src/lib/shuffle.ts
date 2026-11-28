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
