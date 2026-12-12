// Paper LBO cases. The numbers the interviewer reads out and the reference answer both come
// from the same function, so the model never has to do the arithmetic itself.
// All companies are made up. Amounts are in millions of the stated currency.

export type PaperLboCase = {
  id: string;
  company: string;
  currency: string;
  entryEbitda: number;
  entryMultiple: number;
  /** Debt at entry as a multiple of entry EBITDA. */
  leverage: number;
  years: number;
  exitEbitda: number;
  exitMultiple: number;
  /** Total debt repaid from free cash flow over the holding period. */
  debtPaydown: number;
};

export type PaperLboSolution = {
  entryEv: number;
  entryDebt: number;
  entryEquity: number;
  exitEv: number;
  exitDebt: number;
  exitEquity: number;
  moic: number;
  irr: number;
  /** Share of the equity gain from each driver. Sums to 1. */
  drivers: { ebitdaGrowth: number; multiple: number; debtPaydown: number };
};

export function solvePaperLbo(c: PaperLboCase): PaperLboSolution {
  const entryEv = c.entryEbitda * c.entryMultiple;
  const entryDebt = c.entryEbitda * c.leverage;
  const entryEquity = entryEv - entryDebt;
  const exitEv = c.exitEbitda * c.exitMultiple;
  const exitDebt = entryDebt - c.debtPaydown;
  const exitEquity = exitEv - exitDebt;
  const moic = exitEquity / entryEquity;
  const irr = Math.pow(moic, 1 / c.years) - 1;
  const gain = exitEquity - entryEquity;
  // Standard attribution: growth at the entry multiple, then the multiple change on exit EBITDA.
  const fromGrowth = (c.exitEbitda - c.entryEbitda) * c.entryMultiple;
  const fromMultiple = (c.exitMultiple - c.entryMultiple) * c.exitEbitda;
  return {
    entryEv,
    entryDebt,
    entryEquity,
    exitEv,
    exitDebt,
    exitEquity,
    moic,
    irr,
    drivers: { ebitdaGrowth: fromGrowth / gain, multiple: fromMultiple / gain, debtPaydown: c.debtPaydown / gain },
  };
}

export const PAPER_LBO_CASES: PaperLboCase[] = [
  {
    id: 'plbo-packaging',
    company: 'a made-up packaging manufacturer',
    currency: 'USD',
    entryEbitda: 100,
    entryMultiple: 10,
    leverage: 5,
    years: 5,
    exitEbitda: 150,
    exitMultiple: 10,
    debtPaydown: 250,
  },
  {
    id: 'plbo-software',
    company: 'a made-up payroll software company',
    currency: 'EUR',
    entryEbitda: 50,
    entryMultiple: 8,
    leverage: 4,
    years: 5,
    exitEbitda: 80,
    exitMultiple: 8,
    debtPaydown: 100,
  },
  {
    id: 'plbo-clinics',
    company: 'a made-up chain of dental clinics',
    currency: 'CHF',
    entryEbitda: 40,
    entryMultiple: 12,
    leverage: 6,
    years: 4,
    exitEbitda: 60,
    exitMultiple: 11,
    debtPaydown: 60,
  },
  {
    id: 'plbo-distribution',
    company: 'a made-up industrial distributor',
    currency: 'USD',
    entryEbitda: 80,
    entryMultiple: 9,
    leverage: 5,
    years: 3,
    exitEbitda: 100,
    exitMultiple: 10,
    debtPaydown: 120,
  },
  {
    id: 'plbo-food',
    company: 'a made-up speciality food producer',
    currency: 'EUR',
    entryEbitda: 40,
    entryMultiple: 9,
    leverage: 5,
    years: 5,
    exitEbitda: 60,
    exitMultiple: 9,
    debtPaydown: 100,
  },
];

const pct = (x: number) => `${Math.round(x * 100)}%`;
const x1 = (x: number) => `${Math.round(x * 10) / 10}x`;

/** The case as the interviewer should read it out. */
export function paperLboPrompt(c: PaperLboCase): string {
  return (
    `Paper LBO, no calculator. A fund buys ${c.company} with ${c.entryEbitda} million ${c.currency} of EBITDA ` +
    `at ${c.entryMultiple}x EBITDA, financed with ${c.leverage}x EBITDA of debt and the rest equity. ` +
    `Over ${c.years} years EBITDA grows to ${c.exitEbitda} million, the company repays ${c.debtPaydown} million of debt in total, ` +
    `and the fund sells at ${c.exitMultiple}x. Ignore fees. What are the MOIC and the approximate IRR?`
  );
}

/** Worked solution for the interviewer and the grader. */
export function paperLboReference(c: PaperLboCase): string {
  const s = solvePaperLbo(c);
  return (
    `Entry EV ${s.entryEv}, debt ${s.entryDebt}, equity ${s.entryEquity}. ` +
    `Exit EV ${s.exitEv}, remaining debt ${s.exitDebt}, exit equity ${s.exitEquity}. ` +
    `MOIC ${x1(s.moic)}, IRR about ${pct(s.irr)} over ${c.years} years (accept within 2 points). ` +
    `Value creation: about ${pct(s.drivers.ebitdaGrowth)} EBITDA growth, ${pct(s.drivers.multiple)} multiple change, ${pct(s.drivers.debtPaydown)} debt paydown.`
  );
}

/** Rule-of-thumb table strong candidates know by heart. Recomputed in tests. */
export const IRR_RULES: { moic: number; years: number; irr: number }[] = [
  { moic: 2, years: 3, irr: 0.26 },
  { moic: 2, years: 5, irr: 0.15 },
  { moic: 2.5, years: 5, irr: 0.2 },
  { moic: 3, years: 5, irr: 0.25 },
  { moic: 3, years: 3, irr: 0.44 },
];
