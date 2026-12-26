// Building blocks of the Arena question templates. No Deno or npm imports, so Node can test them.
//
// A template is a question with random numbers. `make` draws the numbers once and returns a
// function that writes the question in one language. The first option is always the right one;
// buildQuestion() shuffles them. Templates and answers exist only on the server: never import
// this folder from src/ (checked in tests/arena.test.ts).

export type Lang = 'en' | 'de';
export type QuizId = 'general' | 'quant' | 'ib' | 'pe';
export const QUIZ_IDS: QuizId[] = ['general', 'quant', 'ib', 'pe'];

/** 1 easy, 2 medium, 3 hard. */
export type Difficulty = 1 | 2 | 3;

export type Fmt = {
  /** Picks the text of the current language. */
  t: (en: string, de: string) => string;
  /** Number with thousands separators. Without `d`: up to 2 decimals, no trailing zeros. */
  n: (x: number, d?: number) => string;
  /** Percent. */
  p: (x: number, d?: number) => string;
  /** Amount of money in millions. */
  m: (x: number, d?: number) => string;
  /** Amount of money. */
  c: (x: number, d?: number) => string;
  /** Multiple, e.g. 2.5x. */
  x: (x: number, d?: number) => string;
};

/** [question, [right, wrong, wrong, wrong], why the right answer is right] */
export type Written = [text: string, options: [string, string, string, string], why: string];

export type Rng = {
  pick: <T>(items: readonly T[]) => T;
};

export type Template = { id: string; level: Difficulty; make: (r: Rng) => (f: Fmt) => Written };

export const tpl = (id: string, level: Difficulty, make: Template['make']): Template => ({ id, level, make });

type Pair = readonly [en: string, de: string];
type Fact = { q: Pair; o: readonly [Pair, Pair, Pair, Pair]; why: Pair };

/** A knowledge question without numbers: one of several facts is drawn. */
export const facts = (id: string, level: Difficulty, items: readonly Fact[]): Template =>
  tpl(id, level, (r) => {
    const x = r.pick(items);
    return (f) => [f.t(...x.q), x.o.map((o) => f.t(...o)) as Written[1], f.t(...x.why)];
  });

function group(x: number, d: number | undefined, sep: string): string {
  const fixed = d === undefined ? String(Number(Math.abs(x).toFixed(2))) : Math.abs(x).toFixed(d);
  const [int, dec] = fixed.split('.');
  const body = int.replace(/\B(?=(\d{3})+$)/g, sep) + (dec ? `.${dec}` : '');
  return (x < 0 && Number(fixed) !== 0 ? '−' : '') + body;
}

/** Swiss number style in German (1’000.50), as in the lessons. */
export function formatter(lang: Lang): Fmt {
  const de = lang === 'de';
  const n: Fmt['n'] = (x, d) => group(x, d, de ? '’' : ',');
  const minus = (x: number, money: (abs: string) => string, d?: number) => {
    const s = n(x, d);
    return s.startsWith('−') ? `−${money(s.slice(1))}` : money(s);
  };
  return {
    t: (en, deText) => (de ? deText : en),
    n,
    p: (x, d) => (de ? `${n(x, d)} %` : `${n(x, d)}%`),
    m: (x, d) => minus(x, (s) => (de ? `${s} Mio.` : `$${s}m`), d),
    c: (x, d) => minus(x, (s) => (de ? `${s} CHF` : `$${s}`), d),
    x: (x, d = 1) => `${n(x, d)}x`,
  };
}

export type Question = { templateId: string; prompt: string; options: string[]; answer: number; why: string };

/** Random integer in [0, max). Injected so tests can be repeated. */
export type RandomInt = (max: number) => number;

/** Unbiased random integers from the system's secure source, so nobody can predict a question. */
export const secureInt: RandomInt = (max) => {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
};

export function shuffled<T>(items: readonly T[], rand: RandomInt): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "70 Mio." at the end of a sentence already brings its dot. */
const oneDot = (s: string) => s.replace(/Mio\.\./g, 'Mio.');

/** Draws numbers, writes the question and shuffles the options. Draws again if two options look the same. */
export function buildQuestion(t: Template, lang: Lang, rand: RandomInt = secureInt): Question {
  const r: Rng = { pick: (items) => items[rand(items.length)] };
  for (let tries = 0; tries < 50; tries++) {
    const [prompt, options, why] = t.make(r)(formatter(lang));
    if (new Set(options).size !== 4) continue;
    const order = shuffled([0, 1, 2, 3], rand);
    return { templateId: t.id, prompt: oneDot(prompt), options: order.map((i) => options[i]), answer: order.indexOf(0), why: oneDot(why) };
  }
  throw new Error(`Arena template ${t.id} gives no four different options`);
}
