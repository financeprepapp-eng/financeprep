import type { Path } from './types';

/** Shared foundations come before every path. */
export const FOUNDATION_UNIT_IDS = ['f1', 'f2', 'f3'];

export const PATHS: Path[] = [
  {
    id: 'ib',
    title: 'Investment Banking',
    short: 'IB',
    subtitle: 'Valuation, M&A and LBOs for banking interviews',
    icon: 'briefcase-outline',
    unitIds: ['ib1', 'ib2', 'ib3', 'ib4', 'ib5', 'ib6', 'ib7', 'ib8', 'ib9', 'ib10'],
  },
  {
    id: 'pe',
    title: 'Private Equity',
    short: 'PE',
    subtitle: 'Fund economics, LBOs and deal evaluation',
    icon: 'trending-up-outline',
    unitIds: ['pe1', 'pe2', 'pe3', 'pe4', 'pe5', 'pe6', 'pe7', 'pe8'],
  },
  {
    id: 'quant',
    title: 'Quant',
    short: 'Quant',
    subtitle: 'Probability, statistics and markets, then pick a role',
    icon: 'calculator-outline',
    unitIds: ['q1', 'q2', 'q3', 'q7', 'q4', 'q5', 'q6', 'q8', 'q9'],
    branches: [
      {
        id: 'quant-trader',
        title: 'Quant Trader',
        subtitle: 'Market making, expected value, options',
        unitIds: ['qt1', 'qt2', 'qt3', 'qt4'],
      },
      {
        id: 'quant-researcher',
        title: 'Quant Researcher',
        subtitle: 'Regression, time series, backtesting',
        unitIds: ['qr1', 'qr2', 'qr3', 'qr4'],
      },
    ],
  },
];
