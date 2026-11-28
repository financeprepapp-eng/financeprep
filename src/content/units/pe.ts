import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const PE_UNITS: Unit[] = [
  {
    id: 'pe1',
    title: 'The PE business model',
    description: 'Funds, fees, carry and performance metrics',
    draft: true,
    lessons: [
      lesson('pe1-l1', 'Fund structure', [
        match(
          'Match each fund term',
          [
            ['GP (general partner)', 'The PE firm that manages the fund'],
            ['LP (limited partner)', 'Investors such as pensions and endowments'],
            ['Management fee', 'Yearly fee, often about 2% of commitments'],
            ['Carried interest', 'GP’s share of profits, often 20%'],
          ],
          'GPs also commit their own money, usually 1 to 5% of the fund.'
        ),
        mc(
          'What does “2 and 20” mean?',
          [
            '2% management fee and 20% carried interest',
            '2 years to invest, 20 years to exit',
            '2x target return in 20 months',
            '2% hurdle and 20% fee',
          ],
          0,
          'It is the classic fee model, though large funds often charge less today.'
        ),
        num('A $500m fund charges a 2% management fee. How much is that per year, in $m?', 10, '500 × 2% = 10.', { unit: '$m' }),
        mc(
          'What is a typical life of a buyout fund?',
          ['About 10 years', 'About 1 year', 'About 3 years', 'Forever'],
          0,
          'Roughly 5 years to invest and another 5 to exit, often with extensions.'
        ),
      ]),
      lesson('pe1-l2', 'The distribution waterfall', [
        order(
          'Put the standard waterfall in order',
          [
            'Return LPs’ contributed capital',
            'Pay the preferred return (hurdle)',
            'GP catch-up',
            'Split remaining profits, e.g. 80/20',
          ],
          'This is a European (whole-fund) waterfall. American waterfalls work deal by deal.'
        ),
        num(
          'LPs invest 100 with an 8% preferred return. How much hurdle is owed after one year?',
          8,
          '100 × 8% = 8. LPs get this before the GP earns carry.'
        ),
        num('Ignoring the hurdle, the fund makes 100 of profit and carry is 20%. How much carry does the GP get?', 20, '100 × 20% = 20.'),
        mc(
          'What is “dry powder”?',
          ['Committed capital not yet invested', 'Cash on portfolio balance sheets', 'Unused debt facilities', 'Fees not yet collected'],
          0,
          'High dry powder means many funds compete for deals, which pushes prices up.'
        ),
      ]),
      lesson('pe1-l3', 'Measuring performance', [
        match(
          'Match each metric',
          [
            ['IRR', 'Annualized, time-weighted rate of return'],
            ['MOIC', 'Total value returned divided by invested'],
            ['DPI', 'Cash distributed divided by paid-in capital'],
            ['TVPI', 'Distributions plus remaining value, over paid-in'],
          ],
          'DPI is “real money back”. TVPI includes unrealized value.'
        ),
        num('Paid-in capital 100, distributions 150. What is DPI?', 1.5, 'DPI = 150 / 100 = 1.5x.', { unit: 'x', tolerance: 0.01 }),
        num(
          'Paid-in 100, distributions 50, remaining NAV 100. What is TVPI?',
          1.5,
          'TVPI = (50 + 100) / 100 = 1.5x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Why do PE funds show a “J-curve”?',
          [
            'Fees and early costs make returns negative before investments mature',
            'Returns always rise linearly',
            'LPs withdraw early',
            'Debt is repaid first',
          ],
          0,
          'Value creation and exits come later, so early years look bad.'
        ),
      ]),
    ],
  },
  {
    id: 'pe2',
    title: 'LBOs in depth',
    description: 'Debt structure, value creation and returns',
    draft: true,
    lessons: [
      lesson('pe2-l1', 'Debt structure', [
        order(
          'Order the capital structure from most senior to most junior',
          ['Senior secured loans', 'Second lien loans', 'Senior unsecured notes', 'Mezzanine / subordinated debt', 'Equity'],
          'More junior = more risk = higher required return.'
        ),
        num('Debt 500, EBITDA 100. What is the leverage multiple?', 5, 'Leverage = 500 / 100 = 5.0x.', { unit: 'x', tolerance: 0.01 }),
        num('EBITDA 100, interest expense 40. What is interest coverage?', 2.5, 'Coverage = 100 / 40 = 2.5x.', {
          unit: 'x',
          tolerance: 0.01,
        }),
        mc(
          'What is PIK interest?',
          ['Interest added to the loan balance instead of paid in cash', 'Interest paid upfront', 'A fixed fee', 'Interest paid by the sponsor'],
          0,
          'Payment-in-kind preserves cash but the debt grows over time.'
        ),
        mc(
          'What do maintenance covenants do?',
          [
            'Require the borrower to stay within limits like max leverage',
            'Set the interest rate',
            'Fix the exit date',
            'Guarantee equity returns',
          ],
          0,
          'Breaching them gives lenders rights. Many recent loans are “covenant-lite”.'
        ),
      ]),
      lesson('pe2-l2', 'Value creation', [
        match(
          'Match each value creation lever',
          [
            ['EBITDA growth', 'Grow revenue or improve margins'],
            ['Multiple expansion', 'Sell at a higher multiple than you paid'],
            ['Deleveraging', 'Repay debt so more EV belongs to equity'],
            ['Dividend recap', 'Raise new debt to pay the sponsor a dividend'],
          ],
          'Good sponsors underwrite EBITDA growth and debt paydown, not multiple expansion.'
        ),
        num(
          'Entry: 10x EBITDA of 100. Exit: 10x EBITDA of 130. How much EV comes from EBITDA growth?',
          300,
          'EV goes from 1,000 to 1,300 at the same multiple, so all 300 comes from EBITDA growth.'
        ),
        num(
          'Entry: 10x EBITDA of 100. Exit: 12x the same EBITDA of 100. How much EV comes from multiple expansion?',
          200,
          '12 × 100 − 10 × 100 = 200.'
        ),
        mc(
          'Which lever does the sponsor control least?',
          ['Multiple expansion', 'Cost savings', 'Pricing', 'Debt paydown'],
          0,
          'Exit multiples depend on markets and interest rates at the time of sale.'
        ),
      ]),
      lesson('pe2-l3', 'Returns intuition', [
        num('3x your money in 5 years. Roughly what IRR? (whole %)', 25, '3^(1/5) − 1 ≈ 24.6%, about 25%.', { unit: '%', tolerance: 1 }),
        num('2x your money in 3 years. Roughly what IRR? (whole %)', 26, '2^(1/3) − 1 ≈ 26%.', { unit: '%', tolerance: 1 }),
        mc(
          'Same MOIC, but you hold the investment 2 years longer. What happens to IRR?',
          ['It falls', 'It rises', 'No change', 'It doubles'],
          0,
          'IRR is time-sensitive. That is why sponsors like early exits and dividend recaps.'
        ),
        mc(
          'More leverage at entry, everything else equal, makes equity returns…',
          ['Higher, but riskier', 'Lower and safer', 'Unchanged', 'Always negative'],
          0,
          'Leverage magnifies gains and losses and raises the risk of default.'
        ),
      ]),
    ],
  },
  {
    id: 'pe3',
    title: 'Deal evaluation',
    description: 'Investment thesis, diligence and case practice',
    draft: true,
    lessons: [
      lesson('pe3-l1', 'The investment thesis', [
        mc(
          'What is an investment thesis?',
          [
            'A short argument for why this deal will make money',
            'The legal agreement',
            'A list of comparable companies',
            'The fund’s marketing brochure',
          ],
          0,
          'It names the key value drivers and the main risks.'
        ),
        match(
          'Match each thesis question',
          [
            ['Market', 'Is the market large and growing?'],
            ['Moat', 'What protects the company from competitors?'],
            ['Management', 'Can this team execute the plan?'],
            ['Exit', 'Who will buy it from us, and why?'],
          ],
          'A clean structure for any “would you invest?” case.'
        ),
        mc(
          'Which is the biggest red flag?',
          ['One customer is 60% of revenue', 'Recurring revenue', 'Stable margins', 'Low capex'],
          0,
          'Customer concentration means one lost contract can break the deal.'
        ),
      ]),
      lesson('pe3-l2', 'Due diligence', [
        order(
          'Put the deal steps in order',
          [
            'Screen the opportunity',
            'Submit a first-round bid',
            'Meet management',
            'Confirmatory diligence (QoE, legal, commercial)',
            'Investment committee approval',
            'Sign the deal',
          ],
          'Most deals die before the investment committee.'
        ),
        match(
          'Match each diligence stream',
          [
            ['Commercial', 'Market, competitors and customers'],
            ['Financial (QoE)', 'Quality and sustainability of earnings'],
            ['Legal', 'Contracts, litigation, permits'],
            ['Operational', 'Processes, costs and IT'],
          ],
          'Advisors run most streams; the deal team pulls them together.'
        ),
        num(
          'Reported EBITDA 80. Add back a one-time legal cost of 10 and 5 of excess owner salary. What is adjusted EBITDA?',
          95,
          '80 + 10 + 5 = 95. Always ask if add-backs really will not recur.'
        ),
      ]),
      lesson('pe3-l3', 'Case practice', [
        num(
          'Buy at 8x EBITDA of 50 with 50% debt. In year 5, EBITDA is 70, exit at 8x, net debt is 100. What is the MOIC?',
          2.3,
          'Entry EV 400, equity 200. Exit EV 560 − 100 = 460 equity. MOIC = 460 / 200 = 2.3x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Free cash flow 40, EBITDA 50. What is cash conversion?',
          80,
          '40 / 50 = 80%. High conversion means more cash for debt paydown.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'Which is a common PE exit route?',
          ['Sale to another PE fund (secondary buyout)', 'Giving shares to employees for free', 'Liquidating the fund', 'Converting debt to equity'],
          0,
          'Main exits: sale to a strategic, secondary buyout, IPO.'
        ),
        mc(
          'A target has 5% EBITDA margins and is highly cyclical. What is the main concern for an LBO?',
          ['A downturn could wipe out cash flow needed to pay interest', 'Margins are too high', 'It has too little debt', 'It grows too fast'],
          0,
          'Thin margins plus cyclicality make high leverage dangerous.'
        ),
      ]),
    ],
  },
];
