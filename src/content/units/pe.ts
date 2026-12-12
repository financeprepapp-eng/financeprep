import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const PE_UNITS: Unit[] = [
  {
    id: 'pe1',
    title: 'The PE business model',
    description: 'Funds, fees, carry and performance metrics',
    level: 'basic',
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
        num(
          'A $1,000m fund. The GP commits 2% of it. How much is the GP commitment in $m?',
          20,
          '1,000 × 2% = 20. The GP commitment aligns the firm with its LPs.',
          { unit: '$m' }
        ),
        order(
          'Put the life of a fund in order',
          ['Fundraising from LPs', 'Investment period', 'Holding and improving companies', 'Exits and distributions', 'Fund wind-down'],
          'Capital is called during the investment period and returned as companies are sold.'
        ),
        mc(
          'What is a capital call?',
          ['The GP asks LPs to send part of their committed money', 'An LP asks for its money back', 'A bank demands loan repayment', 'A company issues new shares'],
          0,
          'LPs commit up front but only pay in when the GP needs money for a deal or fees.'
        ),
        match(
          'Match each type of LP to what it is',
          [
            ['Pension fund', 'Invests retirement savings for workers'],
            ['Endowment', 'Invests the money of a university or charity'],
            ['Sovereign wealth fund', 'Invests money on behalf of a state'],
            ['Fund of funds', 'Pools money to invest in many PE funds'],
          ],
          'LPs want long-term returns above public markets to pay for the lack of liquidity.'
        ),
        num(
          'A $200m fund charges 2% per year during a 5-year investment period. Total management fees in that period, in $m?',
          20,
          '200 × 2% = 4 per year, × 5 years = 20.',
          { unit: '$m' }
        ),
        mc(
          'Why do LPs want the GP to invest its own money in the fund?',
          ['So the GP shares in losses as well as gains', 'To lower the management fee', 'Because the law requires 50%', 'To shorten the fund life'],
          0,
          'With its own money at risk, the GP has “skin in the game” and acts more like an owner.'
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
        num(
          'LPs invested 100 and got their capital back plus an 8% hurdle of 8. With a full catch-up and 20% carry, how much does the GP catch up?',
          2,
          'After catch-up the GP must hold 20% of all profit. 8 is 80% of 10, so the GP gets 2.'
        ),
        num(
          'A fund makes 50 of profit. Carry is 20%. How much profit goes to the LPs?',
          40,
          'LPs keep 80%: 50 × 80% = 40. The GP gets 10.'
        ),
        match(
          'Match each waterfall term',
          [
            ['Hurdle rate', 'Minimum return LPs get before carry'],
            ['Catch-up', 'GP gets most of the profit until it reaches its carry share'],
            ['Clawback', 'GP must return carry it was overpaid'],
          ],
          'A clawback protects LPs when early deals pay carry but later deals lose money.'
        ),
        mc(
          'What is the main difference between a European and an American waterfall?',
          ['European pays carry after the whole fund returns capital, American pays deal by deal', 'European has no hurdle', 'American has no carry', 'There is no difference'],
          0,
          'European is more LP-friendly. American lets the GP earn carry earlier.'
        ),
        num(
          'LPs commit 100. Over the fund life they get back 180 in total. What is the total profit?',
          80,
          'Profit = 180 − 100 = 80. Carry is calculated on this profit.'
        ),
        mc(
          'A fund returns exactly the capital LPs put in, and no profit. How much carry does the GP get?',
          ['None', '20% of the capital', '2% of the capital', 'Half of the fees'],
          0,
          'Carry is a share of profit. No profit, no carry. The GP still earned management fees.'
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
        num(
          'Paid-in capital 200, distributions 100, remaining NAV 250. What is TVPI?',
          1.75,
          'TVPI = (100 + 250) / 200 = 1.75x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'TVPI is 1.8x and DPI is 0.6x. What is RVPI (remaining value / paid-in)?',
          1.2,
          'TVPI = DPI + RVPI, so RVPI = 1.8 − 0.6 = 1.2x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Which metric shows cash actually returned to LPs?',
          ['DPI', 'TVPI', 'RVPI', 'IRR'],
          0,
          'DPI counts only distributions. The other measures include unrealized value the GP estimates.'
        ),
        mc(
          'What does it mean that a fund is “top quartile”?',
          ['Its returns are in the best 25% of funds from the same vintage year', 'It is one of the four largest funds', 'It returned 4x', 'It charges 25% carry'],
          0,
          'Funds are compared with funds that started investing in the same year, because market conditions differ.'
        ),
        order(
          'A young fund: put its usual TVPI path in order over time',
          ['Below 1.0x after fees in the first years', 'Back to about 1.0x', 'Above 1.0x as companies grow', 'Final value at the last exit'],
          'This is the J-curve: costs come first, value creation comes later.'
        ),
        mc(
          'What is a public market equivalent (PME)?',
          ['A comparison of the fund’s returns with what the same cash flows would have earned in a stock index', 'A fund listed on the stock market', 'The fund’s share price', 'A tax rule'],
          0,
          'PME answers the LP’s question: did private equity beat simply buying the index?'
        ),
      ]),
    ],
  },
  {
    id: 'pe2',
    title: 'LBOs in depth',
    description: 'Debt structure, value creation and returns',
    level: 'basic',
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
        num(
          'Senior debt 300, subordinated debt 100, EBITDA 80. What is total leverage?',
          5,
          'Total leverage = (300 + 100) / 80 = 5.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Debt of 400 with PIK interest of 10% per year. What is the balance after one year?',
          440,
          'PIK interest is added to the loan: 400 × 1.10 = 440.'
        ),
        match(
          'Match each debt type to its feature',
          [
            ['Term loan', 'Bank debt that is often repaid over time'],
            ['Revolver', 'Credit line the company can draw and repay as needed'],
            ['High-yield bond', 'Fixed coupon, no amortization, repaid at maturity'],
            ['Mezzanine', 'Junior debt, often with PIK interest or warrants'],
          ],
          'Each layer has a different cost, flexibility and claim on the company.'
        ),
        mc(
          'Why do junior lenders charge higher interest than senior lenders?',
          ['They get paid later in a default, so they take more risk', 'They lend for shorter periods', 'Their loans are secured on all assets', 'They are regulated more'],
          0,
          'Lower ranking means lower expected recovery, so lenders need more return.'
        ),
        mc(
          'What does “amortization” mean for a term loan?',
          ['Regular scheduled repayments of principal', 'Interest added to the loan', 'Writing off the loan', 'Changing the interest rate'],
          0,
          'Amortizing loans shrink over time. Bonds usually pay back everything at maturity (a bullet).'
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
        num(
          'Debt falls from 600 at entry to 350 at exit. EV is unchanged. By how much does equity value rise?',
          250,
          'Equity = EV − net debt. 250 of debt paid down means 250 more equity value.'
        ),
        order(
          'Order these levers from most to least in the sponsor’s control',
          ['Cutting costs', 'Growing revenue', 'Exit multiple'],
          'Costs are inside the company. Revenue depends on customers. The exit multiple depends on the market.'
        ),
        mc(
          'What is a buy-and-build strategy?',
          ['Buying a platform company and adding smaller add-on acquisitions', 'Buying land and building factories', 'Buying public shares and holding them', 'Building a company from scratch'],
          0,
          'Small add-ons are often bought at lower multiples than the platform is worth, which creates value on its own.'
        ),
        num(
          'A platform is valued at 10x EBITDA. It buys an add-on with EBITDA 10 for 6x. How much value is created at the platform multiple?',
          40,
          'The add-on costs 60 but is worth 10 × 10 = 100 inside the platform. Value created = 40. This is multiple arbitrage.'
        ),
        match(
          'Match each operational improvement to its type',
          [
            ['Raising prices', 'Revenue'],
            ['Better purchasing terms', 'Cost'],
            ['Collecting receivables faster', 'Working capital'],
          ],
          'Revenue and cost levers raise EBITDA. Working capital improvements free up cash.'
        ),
        mc(
          'EBITDA grows from 100 to 150 and the multiple stays at 8x. What happens to EV?',
          ['It rises by 400', 'It rises by 50', 'It rises by 8', 'It stays the same'],
          0,
          '8 × 150 − 8 × 100 = 400.'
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
        num(
          '1.5x your money in 3 years. Roughly what IRR? (whole %)',
          14,
          '1.5^(1/3) − 1 ≈ 14.5%, about 14%.',
          { unit: '%', tolerance: 1 }
        ),
        num(
          'You invest 100 at an IRR of 20% for 2 years. What do you get back?',
          144,
          '100 × 1.2² = 144.'
        ),
        match(
          'Match each MOIC and holding period to its rough IRR',
          [
            ['2x in 5 years', 'About 15%'],
            ['3x in 5 years', 'About 25%'],
            ['2x in 3 years', 'About 26%'],
          ],
          'These are worth knowing by heart for interviews.'
        ),
        mc(
          'A sponsor can exit now at 2.0x after 3 years, or later at 2.5x after 6 years. Which has the higher IRR?',
          ['Exit now at 2.0x', 'Exit later at 2.5x', 'Same IRR', 'Cannot compare'],
          0,
          '2x in 3 years ≈ 26%. 2.5x in 6 years ≈ 16.5%. The later exit gives more money but a lower IRR.'
        ),
        order(
          'For a 100 equity investment, rank these outcomes from lowest to highest MOIC',
          ['Get back 80', 'Get back 100', 'Get back 150', 'Get back 300'],
          'MOIC = money back / money in: 0.8x, 1.0x, 1.5x and 3.0x.'
        ),
        mc(
          'Why can IRR flatter a deal with a quick early distribution?',
          ['IRR rewards speed even if the total profit is small', 'IRR ignores cash flows', 'IRR only counts the final exit', 'IRR is always higher than MOIC'],
          0,
          'A fast small win can have a high IRR but low MOIC. LPs check both.'
        ),
      ]),
    ],
  },
  {
    id: 'pe3',
    title: 'Deal evaluation',
    description: 'Investment thesis, diligence and case practice',
    level: 'basic',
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
        num(
          'A target has 200 of revenue, of which 150 is recurring subscriptions. What share of revenue is recurring?',
          75,
          '150 / 200 = 75%. Recurring revenue is predictable, which supports more debt.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'Which feature makes a business most attractive to a PE buyer?',
          ['High switching costs for customers', 'Many strong new competitors', 'Falling market', 'Heavy reliance on one supplier'],
          0,
          'If customers find it hard to leave, revenue is sticky and pricing power is higher.'
        ),
        order(
          'Put a quick “should we invest?” answer in a logical order',
          ['Market and industry', 'Company and its moat', 'Financials and valuation', 'Risks and mitigants', 'Recommendation'],
          'Start broad, then go to the company, then numbers, then risks, then a clear yes or no.'
        ),
        mc(
          'Which is a key risk to name in a thesis for a heavily indebted company?',
          ['Rising interest rates on floating-rate debt', 'Too much cash', 'Too many customers', 'Low capex'],
          0,
          'Most LBO loans are floating rate. Higher rates mean higher interest costs and less cash for debt paydown.'
        ),
        match(
          'Match each moat to an example',
          [
            ['Network effect', 'A marketplace that gets better as more users join'],
            ['Switching costs', 'Software that runs a company’s core processes'],
            ['Scale', 'The lowest cost per unit in the industry'],
          ],
          'A moat protects margins and makes forecasts more reliable.'
        ),
        num(
          'The market grows 5% per year and the company gains share, growing 3 points faster than the market. What is its growth rate?',
          8,
          '5% + 3% = 8% per year.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'What is a “value creation plan”?',
          ['The list of concrete actions to raise value during the holding period', 'The fund’s marketing plan', 'The bank’s debt term sheet', 'The exit press release'],
          0,
          'It turns the thesis into actions: pricing, cost savings, add-ons, new markets, with owners and timelines.'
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
        num(
          'Reported EBITDA 120. Remove a 15 one-time gain from selling a building. What is adjusted EBITDA?',
          105,
          '120 − 15 = 105. One-time gains are removed, not only one-time costs added back.'
        ),
        mc(
          'What is a quality of earnings (QoE) report?',
          ['An accountant’s review of how real and repeatable the earnings are', 'The company’s annual report', 'A credit rating', 'A stock analyst’s rating'],
          0,
          'QoE checks add-backs, revenue recognition and one-offs so the buyer pays for real earnings.'
        ),
        mc(
          'Diligence finds a large lawsuit against the target. What is a common response?',
          ['Lower the price or ask for an indemnity', 'Ignore it', 'Raise the price', 'Pay more fees'],
          0,
          'Risks found in diligence are priced in or covered by protections in the purchase agreement.'
        ),
        order(
          'Put the steps of commercial due diligence in order',
          ['Define the key questions', 'Size the market', 'Interview customers and experts', 'Test the business plan', 'Write up findings for the investment committee'],
          'Commercial diligence checks that the revenue forecast is believable.'
        ),
        num(
          'Customer interviews: 18 of 20 customers say they will renew. What renewal rate does that suggest?',
          90,
          '18 / 20 = 90%.',
          { unit: '%', tolerance: 0.05 }
        ),
        match(
          'Match each diligence finding to its stream',
          [
            ['A key customer contract ends next year', 'Legal'],
            ['Margins are boosted by one-off items', 'Financial'],
            ['The market is shrinking', 'Commercial'],
          ],
          'Each stream looks at a different risk, but findings often connect.'
        ),
        mc(
          'What is net working capital (NWC) in a deal?',
          ['Receivables plus inventory minus payables', 'Cash minus debt', 'Total assets minus equity', 'Revenue minus costs'],
          0,
          'Buyers agree a normal level of NWC. If less is delivered at closing, the price goes down.'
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
        num(
          'Entry at 10x EBITDA of 40 with 60% debt. Exit after 4 years at 10x EBITDA of 50 with net debt of 140. What is the MOIC?',
          2.25,
          'Entry EV 400, debt 240, equity 160. Exit EV 500 − 140 = 360 equity. MOIC = 360 / 160 = 2.25x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'EBITDA 60, capex 15, taxes 10, interest 20, change in NWC 5 (an outflow). What is free cash flow after interest?',
          10,
          '60 − 15 − 10 − 20 − 5 = 10.'
        ),
        mc(
          'Your returns fall short of a 20% IRR target. Which change helps most without overpaying?',
          ['Find more cost savings or growth in the plan', 'Raise the purchase price', 'Assume a much higher exit multiple', 'Delay the exit'],
          0,
          'Real operating improvements are the safest way. Assuming multiple expansion makes the case fragile.'
        ),
        order(
          'Put the steps of a PE case study in order',
          ['Clarify the question and goal', 'Assess the business and market', 'Build a simple LBO', 'Test downside cases', 'Give a recommendation'],
          'Interviewers want structure, quick math and a clear decision with risks.'
        ),
        match(
          'Match each scenario to its typical use',
          [
            ['Base case', 'The plan you expect to hit'],
            ['Downside case', 'Checks the company can still pay its debt'],
            ['Upside case', 'Shows how much more you could make'],
          ],
          'Lenders focus on the downside. The investment committee looks at all three.'
        ),
        mc(
          'In a downside case, EBITDA falls 30% and leverage goes from 5x to about 7x. What is the main worry?',
          ['Breaching covenants and running short of cash', 'Paying too much tax', 'Growing too fast', 'The exit multiple rising'],
          0,
          'Debt stays the same while EBITDA falls, so leverage jumps and covenants or interest payments may fail.'
        ),
      ]),
    ],
  },
];
