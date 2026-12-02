// Recomputes numeric answers from their formulas, independent of the lesson text.
// Run: npm run verify-answers. Every number exercise in a checked unit needs an entry here.
import { UNITS } from '../src/content/units';

/** Units whose number exercises must all be recomputed. */
const CHECKED_UNITS = ['ib4', 'ib5', 'ib6', 'ib7', 'ib8', 'ib9', 'ib10'];

const pv = (cf: number, r: number, t: number) => cf / (1 + r) ** t;
const annuity = (r: number, n: number) => (1 - (1 + r) ** -n) / r;
/** IRR of yearly cash flows starting at t = 0, by bisection. */
function irr(cfs: number[]): number {
  let lo = -0.99;
  let hi = 10;
  const npv = (r: number) => cfs.reduce((s, c, t) => s + pv(c, r, t), 0);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
const pct = (x: number) => x * 100;
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;

// Shared cases
const t25 = 0.25;
const ma = { ni: 500, shares: 100, price: 100, tNi: 60, cost: 900 }; // merger case from research round 2
const eps0 = ma.ni / ma.shares;
const epsStock = (ma.ni + ma.tNi) / (ma.shares + ma.cost / ma.price);
const epsDebt = (ma.ni + ma.tNi - ma.cost * 0.06 * (1 - t25)) / ma.shares;
const lbo = { ebitda5: 100 * 1.05 ** 5 };
const exitEq10 = lbo.ebitda5 * 10 - 300;
const tv = (fcf: number, w: number, g: number) => fcf / (w - g);

const CHECKS: Record<string, number> = {
  // ib4
  'ib4-l1-e1': -10 * (1 - t25),
  'ib4-l1-e2': -10 * (1 - t25) + 10,
  'ib4-l1-e4': 100 * (1 - t25) - 100,
  'ib4-l1-e5': -40 * (1 - t25),
  'ib4-l1-e6': -40 * (1 - t25) + 40,
  'ib4-l1-e7': -100 * 0.05 * (1 - t25),
  'ib4-l2-e1': 150 - 120 - (80 - 70) - (75 - 60),
  'ib4-l2-e2': (100 / 730) * 365,
  'ib4-l2-e3': 45 + 60 - 40,
  'ib4-l2-e5': (30 - 20) * t25,
  'ib4-l2-e7': Math.min(200, 0.8 * 100) * 0.21,
  'ib4-l2-e8': 500 * 0.035,
  'ib4-l2-e9': 120 / 30,
  'ib4-l3-e2': 12,
  'ib4-l3-e4': 20 - 4,
  'ib4-l3-e5': 500 + 80 - 60 - 10,
  'ib4-l3-e7': 30,
  // ib5
  'ib5-l1-e1': 200 * (1 - t25) + 40 - 60 - 10,
  'ib5-l1-e3': (300 - 50) * 0.8 + 50 - 70 + 5,
  'ib5-l1-e4': 1000 * 1.1 * 0.15 * (1 - t25),
  'ib5-l1-e5': pct(0.04 / 0.16),
  'ib5-l1-e6': 200 * (1 - 0.03 / 0.12),
  'ib5-l2-e1': pct(0.04 + 1.2 * 0.05),
  'ib5-l2-e2': pct(0.06 * (1 - t25)),
  'ib5-l2-e3': pct(0.6 * 0.1 + 0.4 * 0.045),
  'ib5-l2-e4': 1.3 / (1 + (1 - t25) * 0.5),
  'ib5-l2-e5': 0.9 * (1 + (1 - t25) * 1),
  'ib5-l2-e7': pct(0.08 + (0.08 - 0.04) * 1),
  'ib5-l2-e8': 1000 + t25 * 400,
  'ib5-l3-e1': tv(105, 0.09, 0.02),
  'ib5-l3-e2': tv(100 * 1.03, 0.08, 0.03),
  'ib5-l3-e3': pv(tv(100 * 1.03, 0.08, 0.03), 0.08, 5),
  'ib5-l3-e4': tv(100 * 1.03, 0.08, 0.03) / 206,
  'ib5-l3-e5': pct((2000 * 0.09 - 120) / (2000 + 120)),
  'ib5-l3-e7': pct(tv(100, 0.09, 0.02) / tv(100, 0.08, 0.02) - 1),
  'ib5-l3-e8': (2000 - 500 - 50) / 100,
  // ib6
  'ib6-l1-e1': 100 + 10 - (10 * 10) / 20,
  'ib6-l1-e2': 100,
  'ib6-l1-e3': 200 + (4 - (4 * 10) / 30) + (6 - (6 * 25) / 30),
  'ib6-l1-e5': 1000 / 50,
  'ib6-l1-e6': pct(1000 / (20 * 40) - 1),
  'ib6-l1-e7': (50 + 200 * 0.03 * (1 - t25)) / (100 + 200 / 40),
  'ib6-l1-e9': (100 * 10 + 25 * 6) / 125,
  'ib6-l1-e10': ((100 * 10 + 25 * 6) / 125 - 6) / 4,
  'ib6-l2-e1': 5000 - 1500 + 300 - 200 - 150 + 100,
  'ib6-l2-e2': 200 * (1 - t25),
  'ib6-l2-e4': 0.3 * 8 * 50,
  'ib6-l2-e5': 1000 - (400 - 100),
  'ib6-l2-e7': pct(26 / 20 - 1),
  'ib6-l2-e9': 2200 / 110,
  'ib6-l3-e2': (50 * 8 + 10 * 5) / 60,
  'ib6-l3-e3': ((50 * 8 + 10 * 5) / 60 - 5) / 5,
  'ib6-l3-e4': 0.15 * 10,
  'ib6-l3-e5': 20 * 15 * (1 - 0.05),
  'ib6-l3-e7': 500 * (1 - 0.015),
  'ib6-l3-e9': pct(100 / (100 + 200 / 20)),
  // ib7
  'ib7-l1-e1': ma.cost / ma.price,
  'ib7-l1-e2': epsStock,
  'ib7-l1-e3': pct(epsStock / eps0 - 1),
  'ib7-l1-e4': ma.cost * 0.06 * (1 - t25),
  'ib7-l1-e5': epsDebt,
  'ib7-l1-e6': pct(epsDebt / eps0 - 1),
  'ib7-l1-e8': (eps0 * (ma.shares + 9) - (ma.ni + 30)) / (1 - t25),
  'ib7-l1-e9': (ma.ni + ma.tNi - 450 * 0.02 * (1 - t25)) / (ma.shares + 450 / ma.price),
  'ib7-l2-e1': 1000 - (400 + 200 - 200 * 0.2),
  'ib7-l2-e2': 200 * 0.2,
  'ib7-l2-e3': (200 / 10) * (1 - 0.2),
  'ib7-l2-e4': 1200 - (500 - 100 + 150 - 150 * t25),
  'ib7-l2-e8': 800 - 0.8 * 600,
  'ib7-l2-e9': 800 / 0.8 - 600,
  'ib7-l3-e1': 30 / 60,
  'ib7-l3-e2': pct((40 * 0.5) / (80 + 40 * 0.5)),
  'ib7-l3-e4': pct(100 / 500),
  'ib7-l3-e6': (300 / 15) * t25,
  'ib7-l3-e7': 5 * annuity(0.08, 15),
  'ib7-l3-e8': 40 * (1 - t25) * 10,
  // ib8
  'ib8-l1-e1': 1000 + 30 + 20 - 500,
  'ib8-l1-e2': 100 - 40 - 20 - 15 - 5,
  'ib8-l1-e3': (120 - 20 - 30) * t25,
  'ib8-l1-e4': 450 / 110,
  'ib8-l1-e5': 100 * 1.12 ** 3,
  'ib8-l1-e8': (0.02 * 500) / 5,
  'ib8-l1-e9': 110 / 40,
  'ib8-l2-e1': 1000 - 500,
  'ib8-l2-e2': lbo.ebitda5,
  'ib8-l2-e3': exitEq10,
  'ib8-l2-e4': exitEq10 / 500,
  'ib8-l2-e5': pct((exitEq10 / 500) ** (1 / 5) - 1),
  'ib8-l2-e6': pct((lbo.ebitda5 * 10 - 1000) / (exitEq10 - 500)),
  'ib8-l2-e7': (lbo.ebitda5 * 11 - 300) / 500,
  'ib8-l2-e9': pct(irr([-500, 0, 200, 0, 0, 800])),
  'ib8-l3-e1': 35 * 10 - (20 * 10 + 3 * 5 * 6),
  'ib8-l3-e3': 1000 / 1.2 ** 5,
  'ib8-l3-e4': 1000 / 1.2 ** 5 + 400,
  'ib8-l3-e5': pct(1 - 540 / 6 / 100),
  'ib8-l3-e7': (0.9 * 1000) / 500,
  'ib8-l3-e8': 500 * 0.01,
  // ib9
  'ib9-l1-e1': 600 / 120,
  'ib9-l1-e2': (600 - 60) / 120,
  'ib9-l1-e3': (120 - 30) / 36,
  'ib9-l1-e5': 400 + ((100 - 98) / 4) * 100,
  'ib9-l1-e6': [1, 2, 3, 4, 5].reduce((s, t) => s + pv(6, 0.08, t), 0) + pv(100, 0.08, 5),
  'ib9-l1-e8': 0.02 * (1 - 0.4) * 10000,
  'ib9-l1-e9': pct(1 - Math.exp(-0.02 * 5)),
  'ib9-l2-e1': pct(Math.min(400, Math.max(0, 800 - 500)) / 400),
  'ib9-l2-e2': pct(Math.min(200, Math.max(0, 800 - 500 - 400)) / 200),
  'ib9-l2-e8': 75,
  'ib9-l3-e1': pct((700 - 500) / 400),
  'ib9-l3-e2': pct(55 / 40 - 1),
  'ib9-l3-e3': 0.6 * 70 + 0.4 * 30,
  'ib9-l3-e4': 100 - 60,
  'ib9-l3-e6': 100 * 0.08 - 70 * 0.1,
  'ib9-l3-e8': 100 * 0.8 + 200 * 0.5 + 300 * 0.4,
  'ib9-l3-e10': 100 / (1000 * (0.05 + 0.02)),
  // ib10
  'ib10-l1-e1': (0.15 - 0.04) / (0.1 - 0.04),
  'ib10-l1-e2': (0.08 - 0.03) / (0.1 - 0.03),
  'ib10-l1-e4': pct(60 / 500),
  'ib10-l1-e5': 4.5 + 2.5,
  'ib10-l1-e6': 70 - 0.13 * 500,
  'ib10-l1-e7': pct(50 / 1500),
  'ib10-l1-e8': 72.5,
  'ib10-l1-e9': 2 / (0.1 - 0.04),
  'ib10-l2-e1': 25 + 12,
  'ib10-l2-e2': 100 + 20 - 8 - 2,
  'ib10-l2-e3': 1200 / 150,
  'ib10-l2-e4': 50 / 0.05,
  'ib10-l2-e5': 40 + 30 - 10,
  'ib10-l2-e6': pct(0.3 * 0.6 * 0.9),
  'ib10-l2-e7': 500 * 0.3 * 0.6 * 0.9 - 40,
  'ib10-l2-e9': 9000 / (1500 - 600),
  'ib10-l3-e1': 1200 / 120,
  'ib10-l3-e2': 0.25 * 100 + 0.75 * 140,
  'ib10-l3-e4': 1500 / 125,
  'ib10-l3-e5': 80 * 10 + 40 * 6 - 10 * 8,
};

// Multiple-choice answers that state a number: the correct option must contain it (rounded).
const MC_CHECKS: Record<string, { value: number; decimals: number }> = {
  'ib8-l2-e8': { value: pct(3 ** (1 / 5) - 1), decimals: 0 }, // "About 25%"
};

const errors: string[] = [];
let checked = 0;
for (const u of UNITS) {
  if (!CHECKED_UNITS.includes(u.id)) continue;
  for (const l of u.lessons)
    for (const e of l.exercises) {
      if (e.type === 'number') {
        const want = CHECKS[e.id];
        if (want === undefined) {
          errors.push(`${e.id}: no check ("${e.prompt.slice(0, 60)}")`);
          continue;
        }
        const tol = Math.max(e.tolerance ?? 0, 1e-9);
        if (Math.abs(want - e.answer) > tol) errors.push(`${e.id}: answer ${e.answer}, computed ${round(want, 4)} (tolerance ${tol})`);
        checked++;
      }
      if (e.type === 'mc' && MC_CHECKS[e.id]) {
        const { value, decimals } = MC_CHECKS[e.id];
        const shown = String(round(value, decimals));
        if (!e.options[e.answer].includes(shown)) errors.push(`${e.id}: correct option "${e.options[e.answer]}" lacks ${shown}`);
        checked++;
      }
    }
}
for (const id of [...Object.keys(CHECKS), ...Object.keys(MC_CHECKS)])
  if (!UNITS.some((u) => u.lessons.some((l) => l.exercises.some((e) => e.id === id)))) errors.push(`${id}: check for a missing exercise`);

console.log(`${checked} answers recomputed`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('Answers OK');
