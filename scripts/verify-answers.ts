// Recomputes numeric answers from their formulas, independent of the lesson text.
// Run: npm run verify-answers. Every number exercise in a checked unit needs an entry here.
import { UNITS } from '../src/content/units';

/** Units whose number exercises must all be recomputed. */
const CHECKED_UNITS = ['ib4', 'ib5', 'ib6', 'ib7', 'ib8', 'ib9', 'ib10', 'pe4', 'pe5', 'pe6', 'pe7', 'pe8',
  'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'qt3', 'qt4', 'qr3', 'qr4'];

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

// Private equity: European waterfall with compounded pref, full catch-up, 20% carry.
function waterfall(paidIn: number, back: number, years: number, pref = 0.08, carry = 0.2) {
  let left = back;
  const cap = Math.min(left, paidIn);
  left -= cap;
  const p = Math.min(left, paidIn * ((1 + pref) ** years - 1));
  left -= p;
  const catchUp = Math.min(left, (p * carry) / (1 - carry));
  left -= catchUp;
  return { pref: p, catchUp, rest: left, gp: catchUp + carry * left, lp: cap + p + (1 - carry) * left };
}
const wf = waterfall(100, 200, 5);
const peLbo = { eq: 450 + 15 - 250, exit5: 50 * 1.06 ** 5 * 9 - 150 };
const loan5 = 280 * 1.1 ** 5;
const bbwa = 2 * (10 + 3 / 2) / (10 + 3 / 1.5);
const PE_CHECKS: Record<string, number> = {
  'pe4-l1-e1': wf.pref,
  'pe4-l1-e2': 100 * 0.08 * 5,
  'pe4-l1-e3': wf.catchUp,
  'pe4-l1-e4': wf.rest,
  'pe4-l1-e5': wf.gp,
  'pe4-l1-e6': wf.lp,
  'pe4-l1-e7': (30 * 0.25) / 0.75,
  'pe4-l1-e8': waterfall(100, 150, 5).gp,
  'pe4-l2-e1': 500 * 0.02 * 5 + 300 * 0.015 * 5,
  'pe4-l2-e2': 4 * 0.8,
  'pe4-l2-e3': (200 - 0.2 * (200 - 115)) / 115,
  'pe4-l2-e4': 0.2 * (200 - 100) - 0.2 * (250 - 200),
  'pe4-l2-e9': 600 * 0.2,
  'pe4-l3-e1': (1000 * 0.1) / 0.6,
  'pe4-l3-e2': pct(100 / (900 * 0.8 + 100)),
  'pe4-l3-e4': 200 - 120,
  'pe4-l3-e5': 90 / 120,
  'pe4-l3-e6': 110 / 120,
  'pe4-l3-e7': (90 + 110) / 120,
  'pe5-l1-e1': pct(2 ** (1 / 4) - 1),
  'pe5-l1-e2': pct(2 ** (1 / 7) - 1),
  'pe5-l1-e4': pct(irr([0, -100, 0, 0, 0, 200])),
  'pe5-l1-e7': pct(irr([-100, 60, 60])),
  'pe5-l1-e8': 120 / 100,
  'pe5-l1-e10': pct(((60 * 1.05 + 60) / 100) ** 0.5 - 1),
  'pe5-l2-e1': 180 / ((100 * 150) / 100),
  'pe5-l2-e2': pct((180 / 150) ** (1 / 5) - 1),
  'pe5-l2-e4': 300 / (100 * (150 / 100) + 50 * (150 / 120)),
  'pe5-l2-e5': ((60 * 150) / 125 + 90) / ((100 * 150) / 100),
  'pe5-l2-e8': pct((1.8 - 0.4) / 1.8),
  'pe5-l3-e3': 0.8 * (50 * 12 * 0.85 - 200),
  'pe5-l3-e4': pct(1 - 12 / 14),
  'pe5-l3-e5': ((15 * 12) / 14) * 52,
  'pe5-l3-e8': 100 * 1.15,
  'pe5-l3-e9': (100 + 500 - 40) / 400,
  'pe6-l1-e1': peLbo.eq,
  'pe6-l1-e2': 50 * 1.06 ** 5,
  'pe6-l1-e3': 50 * 1.06 ** 5 * 9,
  'pe6-l1-e4': peLbo.exit5,
  'pe6-l1-e5': peLbo.exit5 / peLbo.eq,
  'pe6-l1-e6': pct((peLbo.exit5 / peLbo.eq) ** (1 / 5) - 1),
  'pe6-l1-e7': peLbo.exit5 / 200,
  'pe6-l1-e9': pct(((50 * 1.06 ** 4 * 9 - 175) / peLbo.eq) ** (1 / 4) - 1),
  'pe6-l2-e1': 300 - 30,
  'pe6-l2-e2': loan5,
  'pe6-l2-e3': 0.25 * (700 - loan5),
  'pe6-l2-e4': (0.25 * (700 - loan5)) / 5,
  'pe6-l2-e5': (loan5 + 0.75 * (700 - loan5)) / 295,
  'pe6-l2-e7': 0.1 * (800 - 300),
  'pe6-l2-e9': 50 * 0.2,
  'pe6-l3-e2': 1000 * 0.3 * 0.9,
  'pe6-l3-e4': 1000 / 1.15,
  'pe6-l3-e5': (0.4 * 100) / 1.1 ** 2,
  'pe6-l3-e7': 800 * 0.1,
  'pe6-l3-e9': 12 - 3,
  'pe7-l1-e1': 200 / 10,
  'pe7-l1-e2': pct(5 / 20),
  'pe7-l1-e3': pct(0.25 / 0.7),
  'pe7-l1-e4': 5 / (0.25 / 0.7),
  'pe7-l1-e5': 5 / (0.25 / 0.7) - 5,
  'pe7-l1-e6': pct(10 ** (1 / 5) - 1),
  'pe7-l1-e8': pct(3 / 15),
  'pe7-l1-e9': 12 - 0.1 * 15,
  'pe7-l1-e10': 12 / 6,
  'pe7-l2-e1': Math.max(10, 0.25 * 30),
  'pe7-l2-e2': Math.max(10, 0.25 * 60),
  'pe7-l2-e3': 10 / 0.25,
  'pe7-l2-e4': 10 + 0.25 * (30 - 10),
  'pe7-l2-e5': 30 - (10 + 0.25 * (30 - 10)),
  'pe7-l2-e6': bbwa,
  'pe7-l2-e7': 1.5,
  'pe7-l2-e8': 4 / bbwa,
  'pe7-l3-e1': Math.min(8 / 10, 1.6),
  'pe7-l3-e2': 1 / (8 / 10),
  'pe7-l3-e3': Math.min(8 / 10, 1.6 * 0.8),
  'pe7-l3-e4': 2 * (1 + 0.06 * 1.5),
  'pe7-l3-e5': (2 * (1 + 0.06 * 1.5)) / (10 / 10),
  'pe7-l3-e7': pct(0.8 * 0.75 * 0.8),
  'pe7-l3-e8': pct(120 / (600 + 120)),
  'pe7-l3-e10': (7 * 0 + 2 * 1 + 20) / 10,
  'pe8-l1-e1': 100 * 0.85,
  'pe8-l1-e2': 85 + 20,
  'pe8-l1-e3': 100 / 85,
  'pe8-l1-e4': pct((100 / 85) ** 0.5 - 1),
  'pe8-l1-e5': 42.5 + 42.5 / 1.1,
  'pe8-l1-e6': pct(120 / 1.15 ** 2 / 100),
  'pe8-l1-e10': 1000 * 0.1,
  'pe8-l2-e1': 4 + 6 + 2 / 3,
  'pe8-l2-e2': pct(0.03 * 0.6),
  'pe8-l2-e3': 10 - 1.8,
  'pe8-l2-e4': 150 - 100,
  'pe8-l2-e7': 30 / (150 * 0.1),
  'pe8-l2-e8': 100 * 1.12 ** 2,
  'pe8-l2-e10': 80 / 2 / 0.08,
  'pe8-l3-e2': 240 / 300,
  'pe8-l3-e3': 0.5 * 2.5 + 0.2 * 3.5 + 0.3 * 0.8,
  'pe8-l3-e4': pct(35 / 140),
  'pe8-l3-e7': 12 - 15,
  'pe8-l3-e9': (200 + 90) / (20 + 15),
};
Object.assign(CHECKS, PE_CHECKS);

// Quant helpers: normal distribution (Abramowitz-Stegun erf, error < 1.5e-7) and inverse by bisection.
function erf(x: number): number {
  const s = Math.sign(x);
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
const Phi = (x: number) => 0.5 * (1 + erf(x / Math.SQRT2));
const phi = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
function invPhi(p: number): number {
  let lo = -10;
  let hi = 10;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (Phi(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
/** Optimal stopping value of a die with `faces` sides and `rolls` rolls. */
function stopValue(faces: number, rolls: number): number {
  let v = (faces + 1) / 2;
  for (let r = 2; r <= rolls; r++) {
    let s = 0;
    for (let k = 1; k <= faces; k++) s += Math.max(k, v);
    v = s / faces;
  }
  return v;
}
/** Probability a walk (up p) from i hits n before 0. */
const gambler = (p: number, i: number, n: number) => (p === 0.5 ? i / n : (1 - ((1 - p) / p) ** i) / (1 - ((1 - p) / p) ** n));
const bond3 = (y: number) => [1, 2, 3].reduce((s, t) => s + (t === 3 ? 105 : 5) / (1 + y) ** t, 0);
const mac3 = [1, 2, 3].reduce((s, t) => s + (t * (t === 3 ? 105 : 5)) / 1.05 ** t, 0) / bond3(0.05);
const mod3 = mac3 / 1.05;
const df1 = 1 / 1.04;
const df2 = (1 - 0.045 * df1) / 1.045;
const risky = (0.97 * 100 + 0.03 * 40) / 1.04;
const kellyGrowth = (f: number, mu: number, s2: number) => f * mu - 0.5 * f * f * s2;
const dieVar = 35 / 12;
let maxTwo = 0;
for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) maxTwo += Math.max(a, b) / 36;
let birthday = 1;
for (let k = 0; k < 23; k++) birthday *= (365 - k) / 365;
const gm = { up: 0.2 + 0.8 * 0.5, down: 0.8 * 0.5 };

const QUANT_CHECKS: Record<string, number> = {
  'q4-l1-e1': pct((0.02 * 0.9) / (0.02 * 0.9 + 0.98 * 0.05)),
  'q4-l1-e2': pct(1 / 3),
  'q4-l1-e3': pct(2 / 3),
  'q4-l1-e4': pct(1 - (5 / 6) ** 4),
  'q4-l1-e5': pct(1 - birthday),
  'q4-l1-e7': pct(0.5 / (0.5 + 0.5 * 0.5)),
  'q4-l1-e8': pct(0.5 / (0.5 + 0.5 * 0.25)),
  'q4-l1-e9': pct((4 / 52) * (3 / 51)),
  'q4-l1-e10': pct(1 / 6),
  'q4-l2-e1': stopValue(8, 2),
  'q4-l2-e2': stopValue(6, 3),
  'q4-l2-e3': (5 + 1) / (2 + 1),
  'q4-l2-e4': 2 ** 3 - 2,
  'q4-l2-e5': 4,
  'q4-l2-e6': [1, 2, 3, 4, 5, 6].reduce((s, k) => s + 6 / k, 0),
  'q4-l2-e7': 10 * (1 / 10),
  'q4-l2-e8': maxTwo,
  'q4-l2-e10': 6 + 36,
  'q4-l3-e1': pct(gambler(0.5, 3, 10)),
  'q4-l3-e2': 3 * (10 - 3),
  'q4-l3-e3': pct(gambler(0.6, 1, 3)),
  'q4-l3-e4': pct(0.3 / (0.2 + 0.3)),
  'q4-l3-e6': Math.sqrt(100),
  'q4-l3-e7': pct(2 / 4),
  'q4-l3-e9': 0.5 / 0.5,
  'q5-l1-e1': bond3(0.05),
  'q5-l1-e2': mac3,
  'q5-l1-e3': mod3,
  'q5-l1-e4': pct(-2.7232 * 0.01 + 0.5 * 10.21 * 0.01 ** 2),
  'q5-l1-e5': bond3(0.06),
  'q5-l1-e6': 10e6 * 2.7232 * 0.0001,
  'q5-l1-e7': 10,
  'q5-l1-e8': 0.6 * 2 + 0.4 * 7,
  'q5-l2-e1': df1,
  'q5-l2-e2': df2,
  'q5-l2-e3': pct(df2 ** -0.5 - 1),
  'q5-l2-e4': pct(df1 / df2 - 1),
  'q5-l2-e5': pct((1 - df2) / (df1 + df2)),
  'q5-l2-e6': 100 - 95.75,
  'q5-l2-e7': 1e6 * 0.0001 * 0.25,
  'q5-l2-e10': 100 * (0.04 - 0.035),
  'q5-l3-e1': pct(0.012 / (1 - 0.4)),
  'q5-l3-e2': pct(Math.exp(-0.02 * 5)),
  'q5-l3-e4': 10_000 * 0.02 * 0.6,
  'q5-l3-e5': risky,
  'q5-l3-e6': pct(100 / risky - 1),
  'q5-l3-e7': (100 - 70) / 15,
  'q5-l3-e10': pct(1 - Math.exp(-0.02 * 5)),
  'q6-l1-e1': 10_000 * 0.01 * invPhi(0.99),
  'q6-l1-e2': 232.6 * Math.sqrt(10),
  'q6-l1-e3': (100 * phi(invPhi(0.975))) / 0.025,
  'q6-l1-e6': pct(Math.sqrt(0.25 * 0.04 + 0.25 * 0.01 + 2 * 0.25 * 0.5 * 0.2 * 0.1)),
  'q6-l1-e7': pct(0.1 / (0.2 + 0.1)),
  'q6-l1-e8': (0.12 - 0.04) / 0.16,
  'q6-l1-e9': 0.1 * Math.sqrt(252),
  'q6-l1-e10': pct((150 - 90) / 150),
  'q6-l2-e1': pct(0.6 - 0.4),
  'q6-l2-e2': pct((2 * 0.4 - 0.6) / 2),
  'q6-l2-e3': 0.08 / 0.2 ** 2,
  'q6-l2-e4': pct(kellyGrowth(2, 0.08, 0.04)),
  'q6-l2-e5': pct(kellyGrowth(1, 0.08, 0.04)),
  'q6-l2-e8': Math.sqrt(1 + 1),
  'q6-l2-e9': 3 / 6,
  'q6-l2-e10': 0.05 * Math.sqrt(400),
  'q6-l3-e1': 0.5 * Math.sqrt(16),
  'q6-l3-e2': (2 / 1) ** 2,
  'q6-l3-e3': pct(0.05 / 20),
  'q6-l3-e4': pct(1 - 0.95 ** 20),
  'q6-l3-e6': 0.006 / (0.1 * 0.2),
  'q6-l3-e7': 0.012 / 0.01,
  'q6-l3-e8': 20 / Math.sqrt(100),
  'q6-l3-e9': pct(0.3 ** 2),
  'qt3-l1-e1': 3 * 3.5,
  'qt3-l1-e2': Math.sqrt(3 * dieVar),
  'qt3-l1-e4': 100 - 5 * 0.1 * 0.04 * 1,
  'qt3-l1-e5': 0.1 * 0.04 * 1 + (2 / 0.1) * Math.log(1 + 0.1 / 1.5),
  'qt3-l1-e7': 1000 * (100 - 99.9),
  'qt3-l1-e8': (gm.up * 100) / (gm.up + gm.down),
  'qt3-l1-e9': (gm.up * 100) / (gm.up + gm.down) - (gm.down * 100) / (gm.up + gm.down),
  'qt3-l2-e3': 3 * 10,
  'qt3-l2-e4': 200 - 8 * 10,
  'qt3-l2-e5': 5.5 - 3,
  'qt3-l2-e6': 2 / 3,
  'qt3-l2-e7': Math.sqrt(100 * 0.25),
  'qt3-l2-e8': Array.from({ length: 10 }, (_, i) => 2 ** (i + 1) / 2 ** (i + 1)).reduce((a, b) => a + b),
  'qt3-l2-e9': pct(0.55 - 0.45),
  'qt3-l3-e1': (100 * 10 + 300 * 10.2 + 100 * 10.5) / 500,
  'qt3-l3-e2': ((50.1 - 50) / 50) * 1e4,
  'qt3-l3-e3': 0.02 * Math.sqrt(0.04) * 1e4,
  'qt3-l3-e5': (99 * 100 + 101 * 300) / 400,
  'qt3-l3-e7': (0.02 / 50) * 1e4,
  'qt3-l3-e8': 1000 * 100 * 0.02 * Math.sqrt(1 / 6.5),
  'qt4-l1-e1': 0.4 * 0.2 * 1 * 100,
  'qt4-l1-e2': 0.4 * 0.2 * Math.sqrt(0.25) * 100,
  'qt4-l1-e3': 100 * Math.exp(-0.02) - 100 * Math.exp(-0.05),
  'qt4-l1-e5': Phi((Math.log(1) + 0.5 * 0.04) / 0.2),
  'qt4-l1-e6': (100 * phi(0.1) * 1) / 100,
  'qt4-l1-e8': 0.8 * 0.2 * 1 * 100,
  'qt4-l1-e9': 20 / Math.sqrt(252),
  'qt4-l2-e1': 0.5 * 0.05 * 2 ** 2,
  'qt4-l2-e2': (0.5 * 0.05 * 100 ** 2 * 0.04) / 252,
  'qt4-l2-e3': 0.1 - 0.0397,
  'qt4-l2-e5': 20 / Math.sqrt(252),
  'qt4-l2-e6': 10 * 100 * 0.6,
  'qt4-l2-e7': 10 * 100 * (0.65 - 0.6),
  'qt4-l2-e9': 400 * 2,
  'qt4-l3-e1': 100_000 / (2 * 20),
  'qt4-l3-e2': 2500 * (25 ** 2 - 20 ** 2),
  'qt4-l3-e3': 100_000 * (25 - 20),
  'qt4-l3-e4': 2500 * (15 ** 2 - 20 ** 2),
  'qt4-l3-e6': 1.5 * Math.sqrt(252),
  'qt4-l3-e7': 1 / 50 ** 2 / (1 / 100 ** 2),
  'qt4-l3-e8': Math.sqrt(2 * 25 ** 2 - 20 ** 2),
  'qr3-l1-e3': 20 * 0.05,
  'qr3-l1-e4': 1 * Math.sqrt(9),
  'qr3-l1-e7': 1000 / 5,
  'qr3-l1-e9': 2 / (1 + 1),
  'qr3-l1-e10': Math.sign(2) * Math.max(Math.abs(2) - 0.5, 0),
  'qr3-l2-e1': 0.02 / 0.04,
  'qr3-l2-e2': 0.5 / 0.2,
  'qr3-l2-e3': pct(1 - 30 / 120),
  'qr3-l2-e4': 1 - ((1 - 0.75) * (50 - 1)) / (50 - 4 - 1),
  'qr3-l2-e7': (100 * (1 - 0.5)) / (1 + 0.5),
  'qr3-l2-e8': Math.log(0.5) / Math.log(0.9),
  'qr3-l2-e9': 1 / (1 - 0.5 ** 2),
  'qr3-l2-e10': pct(6 / (6 + 3 + 1)),
  'qr3-l3-e1': 0.05 * Math.sqrt(100),
  'qr3-l3-e2': 10 * 0.1,
  'qr3-l3-e3': (6 - 1) / 10,
  'qr3-l3-e5': pct(1 / (1 + 1.5)),
  'qr3-l3-e6': 0.55 - 0.45,
  'qr3-l3-e7': (12 - 10) / 4,
  'qr3-l3-e8': (0.5 + 0.5) / Math.sqrt(1 + 1 + 2 * 0.5),
  'qr4-l1-e1': pct(0.1 ** 2 / (0.2 ** 2 + 0.1 ** 2)),
  'qr4-l1-e2': pct(Math.sqrt(0.2 ** 2 * 0.2 ** 2 + 0.8 ** 2 * 0.1 ** 2)),
  'qr4-l1-e3': pct(0.06 / (3 * 0.2 ** 2)),
  'qr4-l1-e5': pct(1 / 0.2 / (1 / 0.2 + 1 / 0.05)),
  'qr4-l1-e6': 0.1 / 0.05,
  'qr4-l1-e8': pct(3 * 0.04 * 1),
  'qr4-l1-e9': pct((0.25 * 0.04) / (0.25 * 0.04 + 0.25 * 0.01)),
  'qr4-l2-e1': 12 - (4 + 1.2 * (10 - 4)),
  'qr4-l2-e2': 1 * 6 + 0.5 * 4,
  'qr4-l2-e3': Math.sqrt(20 ** 2 - 16 ** 2),
  'qr4-l2-e4': pct(16 ** 2 / 20 ** 2),
  'qr4-l2-e5': (10e6 * 1.2) / 250_000,
  'qr4-l2-e7': 1 * 1.5 - 1.5 * 1,
  'qr4-l2-e9': Math.sqrt(2 * (5 * 0.3) ** 2),
  'qr4-l3-e1': 100 * 5 * 0.1,
  'qr4-l3-e2': 5 - 4 * 0.5,
  'qr4-l3-e3': 3 / 6,
  'qr4-l3-e5': 10_000 * 0.02,
  'qr4-l3-e6': (1.5 * 10 - 3) / 10,
  'qr4-l3-e7': pct(Phi(-2)),
};
Object.assign(CHECKS, QUANT_CHECKS);

// q7-q9: computed from the formulas, independent of the lesson text.
const sd = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
};
const pVol = (w: number, s1: number, s2: number, rho: number) =>
  Math.sqrt(w * w * s1 * s1 + (1 - w) ** 2 * s2 * s2 + 2 * w * (1 - w) * rho * s1 * s2);
const minVarW = (s1: number, s2: number, rho: number) => (s2 * s2 - rho * s1 * s2) / (s1 * s1 + s2 * s2 - 2 * rho * s1 * s2);
const eqVol = (n: number, s: number, rho: number) => s * Math.sqrt(1 / n + (1 - 1 / n) * rho);
const growth = (mu: number, s: number) => mu - (s * s) / 2;
const ROADMAP_CHECKS: Record<string, number> = {
  'q7-l1-e1': pct(92 / 80 - 1),
  'q7-l1-e2': pct(Math.log(92 / 80)),
  'q7-l1-e4': pct(1.25 * 0.8 - 1),
  'q7-l1-e5': 5 - 3 + 4,
  'q7-l1-e6': pct(Math.exp(0.06) - 1),
  'q7-l1-e7': pv(2000, 0.06, 3),
  'q7-l1-e8': 5000 * (1 + 0.04 / 12) ** 24,
  'q7-l1-e9': 1000 * Math.exp(0.05 * 4),
  'q7-l2-e1': 3.5 - 3,
  'q7-l2-e2': 100 * ((1 / 38) * 35 - 37 / 38),
  'q7-l2-e4': 100 * (0.5 - 0.5),
  'q7-l2-e5': Math.sqrt(100),
  'q7-l2-e6': 200 * (0.55 - 0.45),
  'q7-l2-e7': Math.sqrt(200 * (1 - 0.1 ** 2)),
  'q7-l2-e8': 1.2 * Math.sqrt(21),
  'q7-l2-e9': 2 ** 2,
  'q7-l3-e1': sd([1, -1, 2, -2]),
  'q7-l3-e2': 1.5 * Math.sqrt(252),
  'q7-l3-e3': 32 / Math.sqrt(52),
  'q7-l3-e4': pct(growth(0.1, 0.3)),
  'q7-l3-e5': 100 * 1.5 * 0.5,
  'q7-l3-e6': pct(Math.sqrt(1.5 * 0.5) - 1),
  'q7-l3-e8': pct(Math.sqrt(2 * 0.125)),
  'q7-l3-e9': pct(growth(3 * 0.08, 3 * 0.2)),
  'q8-l1-e1': 0.006 / (0.2 * 0.15),
  'q8-l1-e2': 0.6 * 0.25 * 0.1,
  'q8-l1-e3': pct(pVol(0.5, 0.3, 0.3, 0)),
  'q8-l1-e4': pct(pVol(0.5, 0.3, 0.3, 1)),
  'q8-l1-e5': pct(eqVol(10, 0.2, 0)),
  'q8-l1-e6': pct(eqVol(4, 0.2, 0.5)),
  'q8-l1-e7': pct(eqVol(1e9, 0.2, 0.25)),
  'q8-l2-e2': pct(minVarW(0.3, 0.15, 0)),
  'q8-l2-e3': pct(minVarW(0.2, 0.1, 0.5)),
  'q8-l2-e4': pct(minVarW(0.2, 0.1, 0.8)),
  'q8-l2-e7': 2 + (8 / 16) * (10 - 2),
  'q8-l2-e8': (10 - 2) / 16,
  'q8-l2-e9': pct((14 - 2) / (10 - 2)),
  'q8-l3-e1': 0.03 / 0.2 ** 2,
  'q8-l3-e2': (0.5 * 0.36) / 0.15,
  'q8-l3-e3': 3 + ((0.5 * 0.36) / 0.15) * (8 - 3),
  'q8-l3-e4': 11 - (3 + 1.2 * (8 - 3)),
  'q8-l3-e5': 0.6 * 1.5 + 0.4 * 0.5,
  'q8-l3-e6': 5 * 1.4,
  'q8-l3-e7': pct((1.2 ** 2 * 0.15 ** 2) / 0.36 ** 2),
  'q9-l1-e2': 20 / Math.sqrt(10_000),
  'q9-l1-e3': 10_000 * (0.2 / 0.05) ** 2,
  'q9-l1-e5': (4 * 7850) / 10_000,
  'q9-l1-e6': pct(Math.sqrt((0.02 * 0.98) / 5000)),
  'q9-l1-e8': 100 * Math.exp(-0.02 + 0.2),
  'q9-l1-e9': 100 * Math.exp(-0.02 - 0.2),
  'q9-l2-e1': pct(2 * Phi(-3)),
  'q9-l2-e2': 3,
  'q9-l2-e3': 9 - 3,
  'q9-l2-e5': 1 / Phi(-3),
  'q9-l2-e6': 6 / (6 - 4),
  'q9-l2-e7': 4 / (4 - 2),
  'q9-l3-e1': 0.01 * 500,
  'q9-l3-e2': invPhi(0.95) * 0.015 * 4000,
  'q9-l3-e3': 0.01 * 250,
  'q9-l3-e5': Math.sqrt(3 ** 2 + 3 ** 2),
  'q9-l3-e6': Math.sqrt(3 ** 2 + 3 ** 2 + 2 * 3 * 3),
  'q9-l3-e8': (12 + 9 + 8 + 7 + 4) / 5,
  'q9-l3-e9': 2 * Math.sqrt(10),
};
Object.assign(CHECKS, ROADMAP_CHECKS);

// Facts stated in multiple-choice options, checked directly.
const npv = (cfs: number[], r: number) => cfs.reduce((s, c, t) => s + pv(c, r, t), 0);
const FACTS: [string, boolean][] = [
  ['pe5-l1-e6: −100, +230, −132 has IRRs 10% and 20%', Math.abs(npv([-100, 230, -132], 0.1)) < 1e-9 && Math.abs(npv([-100, 230, -132], 0.2)) < 1e-9],
];

// Multiple-choice answers that state a number: the correct option must contain it (rounded).
const MC_CHECKS: Record<string, { value: number; decimals: number }> = {
  'q9-l1-e10': { value: 5 - 1.96 * 0.1, decimals: 1 }, // "About 4.8 to 5.2"
  'ib8-l2-e8': { value: pct(3 ** (1 / 5) - 1), decimals: 0 }, // "About 25%"
};

const errors: string[] = [];
let checked = 0;
for (const [name, ok] of FACTS) {
  if (!ok) errors.push(`fact failed: ${name}`);
  checked++;
}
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
