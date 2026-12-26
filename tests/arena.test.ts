// Arena: question templates, server logic and app side. The database rules are tested in
// supabase/tests/arena_test.sql.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { FLAGS } from '../src/config/flags';
import { DICTIONARIES } from '../src/i18n/ui';
import { ARENA_ITEMS, ARENA_QUIZZES, arenaErrorKey, bannerParts, beatenPercent, lookName, QUESTION_COUNT, QUESTION_MS, timeLeft } from '../src/lib/arenaUi';
import { buildQuestion, formatter, QUIZ_IDS, type RandomInt } from '../supabase/functions/_shared/arena/lib';
import { rollName } from '../supabase/functions/_shared/arena/names';
import { ArenaError, createArena, PER_MINUTE, type ArenaDb } from '../supabase/functions/_shared/arena/service';
import { drawTemplates, MIX, QUESTIONS, TEMPLATES } from '../supabase/functions/_shared/arena/templates';

/** Repeatable random numbers (mulberry32), so a failure can be found again. */
function seeded(seed: number): RandomInt {
  let s = seed;
  return (max) => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return Math.floor((((x ^ (x >>> 14)) >>> 0) / 4294967296) * max);
  };
}
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
/** Reads a number out of "$1,200m", "1’200 Mio.", "12.5 %" or "−3x". */
const value = (s: string) => Number(s.replace('−', '-').replace(/[^\d.-]/g, '').replace(/\.$/, ''));

describe('arena templates', () => {
  const all = QUIZ_IDS.flatMap((quiz) => TEMPLATES[quiz]);

  it('has 25 per quiz with unique ids and enough of each level to never repeat in two weeks', () => {
    assert.equal(new Set(all.map((t) => t.id)).size, 100);
    for (const quiz of QUIZ_IDS) {
      assert.equal(TEMPLATES[quiz].length, 25, quiz);
      for (const level of [1, 2, 3] as const) assert.ok(TEMPLATES[quiz].filter((t) => t.level === level).length >= 2 * MIX[level], `${quiz} ${level}`);
    }
  });

  it('always gives four different, clean options and a full text in both languages', () => {
    const rand = seeded(1);
    for (const t of all)
      for (const lang of ['en', 'de'] as const)
        for (let i = 0; i < 400; i++) {
          const q = buildQuestion(t, lang, rand);
          const everything = [q.prompt, q.why, ...q.options].join(' | ');
          assert.equal(new Set(q.options).size, 4, everything);
          assert.ok(q.prompt.length > 5 && q.prompt.length < 260, `${t.id}: ${q.prompt}`);
          assert.ok(q.why.length > 3 && q.options.every((o) => o.length > 0 && o.length < 60), everything);
          assert.ok(!/NaN|undefined|Infinity|\.\d{5,}/.test(everything), `${t.id}: ${everything}`);
          const percents = q.options.filter((o) => /%$/.test(o)).map(value);
          assert.equal(new Set(percents).size, percents.length, everything);
          assert.ok(q.answer >= 0 && q.answer < 4);
          if (lang === 'de') assert.ok(!/ß|\$|\.\./.test(everything), `${t.id}: ${everything}`);
        }
  });

  it('gives at least four different questions per template', () => {
    const rand = seeded(2);
    for (const t of all) {
      const seen = new Set(Array.from({ length: 200 }, () => buildQuestion(t, 'en', rand)).map((q) => q.prompt + q.options[q.answer]));
      assert.ok(seen.size >= 4, `${t.id}: ${seen.size}`);
    }
  });

  it('puts the right answer in every position', () => {
    const rand = seeded(3);
    const count = [0, 0, 0, 0];
    for (let i = 0; i < 4000; i++) count[buildQuestion(all[i % all.length], 'en', rand).answer]++;
    for (const c of count) assert.ok(c > 850 && c < 1150, String(count));
  });

  // Independent recalculation from the text of the question.
  const recalc: Record<string, (n: number[]) => number> = {
    'gen-recover': ([x]) => (100 / (100 - x) - 1) * 100,
    'gen-rise': ([p, a]) => p * (1 + a / 100),
    'gen-pe': ([p, e]) => p / e,
    'gen-fx': ([, x, e]) => e * x,
    'gen-two-moves': ([a, b]) => ((1 + a / 100) * (1 - b / 100) - 1) * 100,
    'gen-average': ([q1, p1, q2, p2]) => (q1 * p1 + q2 * p2) / (q1 + q2),
    'gen-perpetuity': ([c, i]) => c / (i / 100),
    'gen-vat': ([g, v]) => g / (1 + v / 100),
    'ib-ev': ([e, d, c]) => e + d - c,
    'ib-equity': ([v, d, c]) => v - d + c,
    'ib-comps': ([b, k, d]) => b * k - d,
    'ib-goodwill': ([p, a, l]) => p - (a - l),
    'ib-implied': ([b, k, d, s]) => (b * k - d) / s,
    'ib-gordon': ([c, w, g]) => c / ((w - g) / 100),
    'ib-capm': ([rf, b, e]) => rf + b * e,
    'ib-proforma': ([a, s, b, n]) => (a + b) / (s + n),
    'ib-synergy': ([s, t, k, p]) => s * (1 - t / 100) * k - p,
    'pe-moic': ([i, b]) => b / i,
    'pe-exit': ([b, k, d]) => b * k - d,
    'pe-cheque': ([k, b, l]) => b * (k - l),
    'pe-carry': ([i, b, c]) => (b - i) * (c / 100),
    'pe-coverage': ([d, i, e]) => e / (d * (i / 100)),
    'pe-lbo': ([k, b, l, g, pay, x]) => (b * (1 + g / 100) * x - (b * l - pay)) / (b * (k - l)),
    'pe-max-price': ([x, k, d]) => x / k + d,
    'pe-premoney': ([i, s]) => i / (s / 100) - i,
    'pe-rollover': ([q, e, roll, n]) => (((e * q) / 100) * (roll / 100) * 100) / n,
    'q-coin-ev': ([a, b]) => (a - b) / 2,
    'q-times': ([a, b]) => a * b,
    'q-percent': ([p, x]) => (p * x) / 100,
    'q-beta': ([c, a, m]) => (c * a) / m,
    'q-parity': ([s, k, c]) => c - s + k,
    'q-kelly': ([p, b]) => p - (100 - p) / b,
  };
  it('agrees with a second calculation from the question text', () => {
    const rand = seeded(4);
    for (const [id, solve] of Object.entries(recalc)) {
      const t = all.find((x) => x.id === id)!;
      for (let i = 0; i < 100; i++) {
        const q = buildQuestion(t, 'en', rand);
        const numbers = (q.prompt.replace(/,(?=\d{3})/g, '').match(/\d+(\.\d+)?/g) ?? []).map(Number);
        const shown = value(q.options[q.answer]);
        assert.ok(Math.abs(solve(numbers) - shown) <= 0.051 + Math.abs(shown) * 0.002, `${id}: ${q.prompt} -> ${q.options[q.answer]}, expected ${solve(numbers)}`);
      }
    }
  });

  it('draws 3 easy, 4 medium and 3 hard questions and avoids last week’s', () => {
    const rand = seeded(5);
    for (const quiz of QUIZ_IDS) {
      let last: string[] = [];
      for (let week = 0; week < 50; week++) {
        const now = drawTemplates(quiz, last, rand);
        assert.equal(now.length, QUESTIONS);
        assert.equal(new Set(now).size, QUESTIONS);
        assert.deepEqual(now.map((id) => TEMPLATES[quiz].find((t) => t.id === id)!.level), [1, 1, 1, 2, 2, 2, 2, 3, 3, 3]);
        assert.ok(!now.some((id) => last.includes(id)));
        last = now;
      }
    }
  });

  it('writes numbers in the style of the language', () => {
    assert.deepEqual([formatter('en').m(1234.5), formatter('de').m(1234.5), formatter('de').c(-20), formatter('en').c(-1500, 0)], ['$1,234.5m', '1’234.5 Mio.', '−20 CHF', '−$1,500']);
  });
});

/** A stand-in for the database that follows arena_next and records every call. */
function fakeDb(over: Partial<ArenaDb> = {}, rpc: Record<string, (args: Record<string, unknown>) => unknown> = {}) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const db: ArenaDb = {
    async rpc(fn, args) {
      calls.push({ fn, args });
      if (rpc[fn]) return rpc[fn](args);
      if (fn === 'arena_hit') return true;
      return {};
    },
    hasPlayer: async () => true,
    savePlayer: async () => 'ok',
    lastTemplates: async () => [],
    quizOf: async () => 'ib',
    markSeen: async () => {},
    ...over,
  };
  return { db, calls };
}
const ATTEMPT = '11111111-2222-3333-4444-555555555555';
const code = async (p: Promise<unknown>) =>
  p.then(
    () => 'ok',
    (e) => (e instanceof ArenaError ? e.code : String(e))
  );

describe('arena service', () => {
  it('stores the solution but never sends it with the question', async () => {
    const { db, calls } = fakeDb({}, {
      arena_next: (a) => {
        const q = a.p_question as Record<string, unknown> | undefined;
        return q ? { status: 'ok', idx: 0, prompt: q.prompt, options: q.options, msLeft: 25000, score: 0, answer: q.answer, why: q.why } : { status: 'need', template: 'ib-ev' };
      },
    });
    const r = await createArena(db)('u', { action: 'next', attemptId: ATTEMPT, lang: 'de' });
    assert.deepEqual(Object.keys(r).sort(), ['done', 'idx', 'msLeft', 'options', 'prompt', 'score']);
    assert.match(String(r.prompt), /Schulden/);
    const stored = calls.at(-1)!.args.p_question as Record<string, unknown>;
    assert.equal(typeof stored.answer, 'number');
  });

  it('creates a player with a rolled name on the first start, also when names are taken', async () => {
    let player = false;
    let saves = 0;
    const { db } = fakeDb(
      { savePlayer: async (_u, p, create) => { assert.ok(create && p.name); if (++saves < 3) return 'taken'; player = true; return 'ok'; } },
      { arena_start: () => [player ? { status: 'ok', attempt_id: ATTEMPT } : { status: 'no_player', attempt_id: null }] }
    );
    assert.deepEqual(await createArena(db)('u', { action: 'start', quiz: 'ib' }), { attemptId: ATTEMPT, finished: false });
    assert.equal(saves, 3);
  });

  it('refuses bad input before it reaches the database', async () => {
    const { db, calls } = fakeDb();
    const arena = createArena(db);
    for (const body of [
      { action: 'nope' },
      { action: 'start', quiz: 'poker' },
      { action: 'next', attemptId: "x' or 1=1" },
      { action: 'answer', attemptId: ATTEMPT, idx: 10, choice: 0 },
      { action: 'answer', attemptId: ATTEMPT, idx: 0, choice: 4 },
      { action: 'answer', attemptId: ATTEMPT, idx: 0 },
      { action: 'answer', attemptId: ATTEMPT, idx: 0.5, choice: 1 },
      { action: 'board', quiz: 'ib', period: 'year' },
      { action: 'profile', figure: '../x' },
      { action: 'profile', visible: 'yes' },
      { action: 'equip', kind: 'score', item: 'gold' },
      { action: 'proof' },
      { action: 'proof', name: 'x'.repeat(41) },
      { action: 'equip', kind: 'frame', item: { a: 1 } },
    ])
      assert.equal(await code(arena('u', body)), 'bad_request', JSON.stringify(body));
    assert.ok(calls.every((c) => c.fn === 'arena_hit'));
  });

  it('never lets the client choose a name', async () => {
    const saved: unknown[] = [];
    const { db } = fakeDb({ savePlayer: async (_u, p) => (saved.push(p), 'ok') });
    await createArena(db)('u', { action: 'profile', name: 'Bad Name', visible: true });
    assert.deepEqual(saved, [{ visible: true }]);
  });

  it('passes on limits and refusals as codes', async () => {
    assert.equal(await code(createArena(fakeDb({}, { arena_hit: () => false }).db)('u', { action: 'state' })), 'rate_minute');
    assert.equal(await code(createArena(fakeDb({}, { arena_start: () => [{ status: 'age' }] }).db)('u', { action: 'start', quiz: 'pe' })), 'age');
    assert.equal(await code(createArena(fakeDb({}, { arena_equip: () => false }).db)('u', { action: 'equip', kind: 'frame', item: 'gold' })), 'not_won');
    assert.equal(await code(createArena(fakeDb({}, { arena_proof: () => null }).db)('u', { action: 'proof', name: 'Vega Fox 28' })), 'not_found');
    assert.ok(PER_MINUTE >= 2 * QUESTIONS + 10);
  });

  it('rolls names that fit the column', () => {
    const rand = seeded(6);
    for (let i = 0; i < 500; i++) assert.match(rollName(rand, i % 5), /^[A-Z][a-z]+ [A-Z][a-z]+ \d{2,4}$/);
  });
});

describe('arena app side', () => {
  const sql = read('../supabase/migrations/20261226040000_arena.sql');

  it('ships switched off, in the app and on the server', () => {
    assert.equal(FLAGS.arena, false);
    assert.match(read('../supabase/functions/arena/index.ts'), /env\('ARENA_ENABLED'\) === 'true'/);
    assert.match(read('../src/app/(tabs)/_layout.tsx'), /isEnabled\('arena'\) \? undefined : null/);
    for (const f of ['(tabs)/arena', 'arena/[quiz]', 'arena/ranking', 'arena/player']) assert.match(read(`../src/app/${f}.tsx`), /if \(!FLAGS\.arena/, f);
  });

  it('keeps templates and solutions out of the app', () => {
    for (const f of readdirSync(new URL('../src', import.meta.url), { recursive: true }) as string[])
      if (/\.tsx?$/.test(f)) assert.ok(!/_shared\/arena/.test(read(`../src/${f}`)), f);
  });

  it('uses the same quizzes, time and rewards as the server', () => {
    assert.deepEqual([...ARENA_QUIZZES], QUIZ_IDS);
    assert.equal(QUESTION_COUNT, QUESTIONS);
    assert.ok(sql.includes(`${QUESTION_MS} -`));
    for (const x of ARENA_ITEMS) assert.ok(x.kind === 'title' ? QUIZ_IDS.includes(x.item as never) : sql.includes(`'${x.item}'`), x.item);
    // Every look that the server can hand out has its three pictures in this app version.
    const looks = [...sql.match(/insert into public\.arena_looks \(look\) values ([^;]+);/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
    assert.ok(looks.length >= 3);
    for (const look of looks) {
      for (const n of [1, 2, 3]) assert.ok(existsSync(new URL(`../assets/arena/${look}-${n}.webp`, import.meta.url)), `${look}-${n}`);
      assert.notEqual(lookName(look, (k) => k), look, look);
    }
    assert.equal(lookName('ocean', (k) => k), 'Ocean');
    assert.deepEqual(bannerParts('cosmos-1'), { look: 'cosmos', place: 1 });
  });

  it('translates the error codes a player can run into', () => {
    for (const c of ['auth', 'email_unconfirmed', 'coming_soon', 'rate_minute', 'busy', 'network', 'age', 'closed']) assert.ok(arenaErrorKey(c), c);
    assert.equal(arenaErrorKey('server'), undefined);
  });

  it('keeps the placeholders in every language', () => {
    const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [lang, dict] of Object.entries(DICTIONARIES))
      for (const key of Object.keys(DICTIONARIES.en) as (keyof typeof DICTIONARIES.en)[])
        if (key.startsWith('arena.')) {
          assert.ok(dict[key].trim(), `${lang} ${key}`);
          assert.equal(slots(dict[key]), slots(DICTIONARIES.en[key]), `${lang} ${key}`);
        }
  });

  it('counts down and compares fairly', () => {
    const now = Date.parse('2026-12-26T00:00:00Z');
    assert.deepEqual(timeLeft('2026-12-28T00:00:00Z', now), { days: 2, hours: 0 });
    assert.deepEqual(timeLeft('2026-12-26T00:10:00Z', now), { days: 0, hours: 1 });
    assert.equal(beatenPercent(1, 19), null);
    assert.equal(beatenPercent(1, 21), 100);
    assert.equal(beatenPercent(21, 21), 0);
  });
});
