// Private Equity, intermediate to expert. Worked examples follow the research round 2
// (vault 10-Research, 2026-12-01). Every numeric answer is recomputed by scripts/verify-answers.ts.
// Rules that changed in 2025/26 (ILPA templates, IPEV 2025, AIFMD II, SFDR 2.0) are left out until reviewed.
import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const PE_ADVANCED_UNITS: Unit[] = [
  {
    id: 'pe4',
    title: 'Fund economics in depth',
    description: 'Waterfalls with real numbers, fees, clawbacks and LP portfolios',
    level: 'intermediate',
    draft: true,
    lessons: [
      lesson('pe4-l1', 'Waterfall with real numbers', [
        num(
          'LPs pay in 100 at the start and get 200 back after 5 years. The 8% preferred return compounds yearly. How large is the preferred return?',
          46.93,
          '100 × (1.08⁵ − 1) = 46.93.',
          { tolerance: 0.01 }
        ),
        num(
          'Same case, but the 8% preferred return is simple, not compounded. How large is it?',
          40,
          '100 × 8% × 5 = 40. Compounding adds almost 7 more to the hurdle.',
          { tolerance: 0.01 }
        ),
        num(
          'Pref of 46.93, full catch-up, 20% carry. How much does the GP get in the catch-up tier? Round to 2 decimals.',
          11.73,
          'The GP must end up with 20% of all profit, so catch-up = pref × 20 / 80 = 0.25 × 46.93 = 11.73.',
          { tolerance: 0.01 }
        ),
        num(
          'Of the 200 returned: 100 capital, 46.93 pref, 11.73 catch-up. How much is left for the 80/20 split? Round to 2 decimals.',
          41.34,
          '200 − 100 − 46.93 − 11.73 = 41.34.',
          { tolerance: 0.01 }
        ),
        num(
          'Same case. How much does the GP receive in total? Round to 2 decimals.',
          20,
          'Catch-up 11.73 + 20% × 41.34 = 8.27, total 20.00, exactly 20% of the profit of 100.',
          { tolerance: 0.01 }
        ),
        num(
          'Same case. How much do the LPs receive in total?',
          180,
          '200 − 20 = 180: capital 100, pref 46.93 and 33.07 from the split.',
          { tolerance: 0.01 }
        ),
        num(
          'Carry is 25% with a full catch-up and the pref paid is 30. How large is the catch-up?',
          10,
          'Catch-up = pref × c / (1 − c) = 30 × 0.25 / 0.75 = 10. Then the GP holds 10 of 40, which is 25%.',
          { tolerance: 0.01 }
        ),
        num(
          'LPs paid in 100 and get 150 back after 5 years. 8% compounded pref, full catch-up, 20% carry. How much carry does the GP get? Round to 2 decimals.',
          3.07,
          'Capital 100, pref 46.93, then only 3.07 is left, and it all goes to the GP catch-up. The GP gets far less than 20% of the profit of 50.',
          { tolerance: 0.01 }
        ),
        mc(
          'What changes with a 50% catch-up instead of a full catch-up?',
          [
            'The GP gets only half of the catch-up tier, so it reaches its full carry share more slowly',
            'The GP gets 50% carry',
            'The LPs lose their preferred return',
            'Nothing changes',
          ],
          0,
          'In a 50% catch-up the distributions after the pref are split 50/50 until the GP has its 20%.'
        ),
        mc(
          'A fund just clears its 8% hurdle. Why can a full catch-up feel harsh to LPs?',
          [
            'Almost all money above the hurdle goes to the GP until it has 20% of all profit',
            'LPs must return their pref',
            'The catch-up is paid before capital',
            'Catch-up is charged on committed capital',
          ],
          0,
          'The hurdle only delays carry. With a full catch-up, the GP still ends at 20% of total profit once returns are high enough.'
        ),
      ]),
      lesson('pe4-l2', 'Fees, clawbacks and terms', [
        num(
          'A 500 fund charges 2% on commitments for 5 years, then 1.5% on 300 of invested capital for 5 years. What are total management fees?',
          72.5,
          '500 × 2% × 5 = 50, plus 300 × 1.5% × 5 = 22.5. Total 72.5.',
          { tolerance: 0.01 }
        ),
        num(
          'Portfolio companies pay the GP 4 of transaction fees. The fee offset is 80%. By how much is the management fee reduced?',
          3.2,
          '4 × 80% = 3.2. Offsets stop the GP from being paid twice.',
          { tolerance: 0.01 }
        ),
        num(
          'LPs pay in 115: 100 invested in deals plus 15 of fees. Deals return 200. Carry is 20% of profit, no hurdle. What is the LPs’ net multiple? Round to 2 decimals.',
          1.59,
          'Profit 200 − 115 = 85, carry 17, LPs get 183. Net 183 / 115 = 1.59x versus 2.0x gross.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'American waterfall, no hurdle, 20% carry. Deal 1: 100 in, 200 out, GP takes 20 carry. Deal 2: 100 in, 50 out. At the end, how much carry must the GP give back?',
          10,
          'Whole fund: 200 in, 250 out, profit 50, so the GP is owed 10. It received 20, so the clawback is 10.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a clawback?',
          [
            'The GP returns carry if later losses mean it got more than its share',
            'LPs take back their commitment',
            'The GP charges a fee for exits',
            'A lender seizes the portfolio',
          ],
          0,
          'Clawbacks matter most in deal-by-deal (American) waterfalls. Escrows hold back carry to make them easier to collect.'
        ),
        mc(
          'What does recycling allow?',
          [
            'Reinvesting early proceeds, so more than 100% of commitments can be invested',
            'Using LP money to pay the GP’s bonuses',
            'Selling a company back to its founders',
            'Moving fees into the next fund',
          ],
          0,
          'Recycling usually covers fees and quick flips within limits set in the LPA.'
        ),
        mc(
          'What does a key person clause do?',
          [
            'Suspends new investments if named partners leave or stop working on the fund',
            'Pays a bonus to the lead partner',
            'Names who signs the fund accounts',
            'Lets the GP replace LPs',
          ],
          0,
          'LPs back people. If they leave, LPs get a say before more money is invested.'
        ),
        mc(
          'What does a most favoured nation (MFN) clause give an LP?',
          [
            'The right to terms given to other LPs of the same or smaller size',
            'The lowest fee in the market',
            'A seat on the investment committee',
            'Priority in the waterfall',
          ],
          0,
          'Side letters give LPs special terms. MFN rights spread them to comparable LPs.'
        ),
        num(
          'A 1,000 fund. The GP commits 2% and earns 20% carry. The fund makes 600 of profit, no hurdle. How much does the GP earn in carry?',
          120,
          '600 × 20% = 120. The GP also earns 2% of the profit on its own commitment as an investor.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why do LPs prefer management fees on invested capital after the investment period?',
          [
            'Fees then fall as companies are sold, matching the GP’s actual work',
            'It raises the fees',
            'It removes carry',
            'It is required by law',
          ],
          0,
          'Fees on unused commitments late in fund life pay the GP for capital it no longer manages.'
        ),
      ]),
      lesson('pe4-l3', 'The LP portfolio', [
        num(
          'An LP with a 1,000 portfolio wants 10% in private equity. NAV averages 60% of commitments. How much should it commit? Round to 2 decimals.',
          166.67,
          'Target NAV 100. 100 / 0.6 = 166.67. LPs over-commit because not all money is invested at once.',
          { tolerance: 0.01 }
        ),
        num(
          'Portfolio 1,000: PE 100 and public assets 900. Public assets fall 20%, PE marks do not move. What is the PE share now in %? Round to 2 decimals.',
          12.2,
          'Public 720, PE 100, total 820. 100 / 820 = 12.20%, above the 10% target.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What is the denominator effect?',
          [
            'Falling public markets push the PE share above target, so LPs commit less',
            'Funds charge fees on a smaller base',
            'NAV is divided by more shares',
            'Carry is reduced in down markets',
          ],
          0,
          'The PE share rises because the total shrinks, not because PE did well.'
        ),
        num(
          'An LP committed 200 and 120 has been called. How much is unfunded?',
          80,
          '200 − 120 = 80. The LP must keep liquidity for these future calls.',
          { tolerance: 0.01 }
        ),
        num(
          'Paid-in 120, distributions 90. What is DPI?',
          0.75,
          '90 / 120 = 0.75x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Paid-in 120, remaining NAV 110. What is RVPI? Round to 2 decimals.',
          0.92,
          '110 / 120 = 0.92x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Paid-in 120, distributions 90, NAV 110. What is TVPI? Round to 2 decimals.',
          1.67,
          '(90 + 110) / 120 = 1.67x = DPI 0.75 + RVPI 0.92.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'How do LPs reduce the risk of committing in a bad year?',
          [
            'Commit steadily every year across vintages',
            'Commit everything in one year',
            'Only invest in funds that are already fully invested',
            'Avoid new managers entirely',
          ],
          0,
          'Vintage diversification smooths entry prices and exit markets.'
        ),
        mc(
          'Why would an LP sell its fund stake on the secondary market?',
          [
            'To get liquidity or rebalance before the fund ends',
            'To avoid paying carry',
            'To force the GP to sell companies',
            'Because LP stakes cannot be held to the end',
          ],
          0,
          'Sellers often accept a discount to NAV in return for cash now and no further calls.'
        ),
        match(
          'Match each LP term',
          [
            ['Capital call', 'Request to pay in part of the commitment'],
            ['Distribution', 'Cash returned to LPs'],
            ['Unfunded commitment', 'Committed but not yet called'],
            ['NAV', 'GP estimate of remaining value'],
          ],
          'LPs manage cash around calls and distributions they do not control.'
        ),
      ]),
    ],
  },
  {
    id: 'pe5',
    title: 'Performance and valuation',
    description: 'IRR traps, PME and direct alpha, fair value marks',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('pe5-l1', 'IRR and its traps', [
        num(
          'A 2.0x return over 4 years with no interim cash flows. What is the IRR? Round to 1 decimal.',
          18.9,
          '2^(1/4) − 1 = 18.9%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'The same 2.0x over 7 years. What is the IRR? Round to 1 decimal.',
          10.4,
          '2^(1/7) − 1 = 10.4%. Same multiple, much lower IRR.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Fund A: 1.5x in 2 years. Fund B: 2.5x in 7 years. How should an LP compare them?',
          [
            'Look at both: IRR rewards speed, the multiple rewards the size of the gain',
            'Only IRR matters',
            'Only the multiple matters',
            'Fund A is better on every measure',
          ],
          0,
          'A high IRR on a short hold returns little money. LPs also need to redeploy the cash.'
        ),
        num(
          'A deal turns 100 into 200 at year 5. With a subscription line, the LP’s cash is called one year later, at year 1. What is the IRR to the LP? Ignore the line’s interest. Round to 1 decimal.',
          18.9,
          'The LP’s money is out for 4 years, not 5: 2^(1/4) − 1 = 18.9% instead of 14.9%. The multiple stays 2.0x.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What do subscription credit lines do to fund returns?',
          [
            'Delay capital calls, which raises IRR but not the multiple',
            'Raise the multiple but not IRR',
            'Lower both',
            'Have no effect',
          ],
          0,
          'The line’s interest even lowers the multiple a little. That is why LPs ask for returns with and without the line.'
        ),
        mc(
          'Cash flows: −100 now, +230 in year 1, −132 in year 2. How many IRRs are there?',
          ['Two: 10% and 20%', 'One: 15%', 'None', 'One: 30%'],
          0,
          'When signs change more than once, the NPV can be zero at several rates. Check: NPV is zero at both 10% and 20%.'
        ),
        num(
          'Cash flows: −100 now, +60 in year 1, +60 in year 2. What is the IRR? Round to 1 decimal.',
          13.1,
          'Solve 60 / (1 + r) + 60 / (1 + r)² = 100, r ≈ 13.1%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Same cash flows (−100, +60, +60). What is the multiple (MOIC)?',
          1.2,
          '120 / 100 = 1.2x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Which assumption is hidden in the IRR?',
          [
            'Interim cash is reinvested at the IRR itself',
            'Interim cash is reinvested at zero',
            'All cash comes at the end',
            'The fund has no fees',
          ],
          0,
          'A high IRR from an early exit assumes the cash can earn the same rate again, which is rarely true.'
        ),
        num(
          'Cash flows −100, +60, +60. Reinvest the year 1 cash at 5% instead. What is the modified IRR? Round to 1 decimal.',
          10.9,
          'Value at year 2: 60 × 1.05 + 60 = 123. MIRR = (123 / 100)^(1/2) − 1 = 10.9%.',
          { unit: '%', tolerance: 0.1 }
        ),
      ]),
      lesson('pe5-l2', 'Beating public markets', [
        num(
          'A fund calls 100 when the index is at 100 and distributes 180 after 5 years with the index at 150. What is the Kaplan-Schoar PME?',
          1.2,
          'Grow each flow with the index: 180 / (100 × 150 / 100) = 180 / 150 = 1.20.',
          { tolerance: 0.01 }
        ),
        num(
          'Same case: KS-PME 1.2 over 5 years. What is the direct alpha per year in %? Round to 2 decimals.',
          3.71,
          '1.2^(1/5) − 1 = 3.71% per year above the index.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What does a KS-PME of 1.2 mean?',
          [
            'The fund returned 20% more than the same cash flows invested in the index',
            'The fund returned 20% per year',
            'The fund lost 20%',
            'The fund had a 1.2x multiple',
          ],
          0,
          'Above 1.0, the fund beat the index. Below 1.0, the LP would have done better in the index.'
        ),
        num(
          'Calls: 100 at index 100, then 50 at index 120. One distribution of 300 at index 150. What is the KS-PME? Round to 2 decimals.',
          1.41,
          'Calls grown to the end: 100 × 150 / 100 + 50 × 150 / 120 = 150 + 62.5 = 212.5. PME = 300 / 212.5 = 1.41.',
          { tolerance: 0.01 }
        ),
        num(
          'A young fund: call 100 at index 100, distribution 60 at index 125, NAV 90 today at index 150. What is the KS-PME? Round to 2 decimals.',
          1.08,
          'Distribution grown: 60 × 150 / 125 = 72. Plus NAV 90 = 162. Calls grown: 150. PME = 1.08.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why is it wrong to compare a fund IRR directly with the index’s yearly return?',
          [
            'The fund’s cash flows have different timing and sizes than a buy-and-hold index',
            'Indices do not have returns',
            'IRR is always lower',
            'It is not wrong',
          ],
          0,
          'PME methods invest the fund’s own cash flows in the index to compare like with like.'
        ),
        mc(
          'Why do some LPs compare buyouts with a levered or small-cap benchmark?',
          [
            'Buyouts carry more leverage and size risk than a broad large-cap index',
            'It makes PE look better',
            'Small caps have no fees',
            'Regulators require it',
          ],
          0,
          'A fair benchmark has similar risk. Otherwise part of the “alpha” is just extra beta.'
        ),
        num(
          'TVPI is 1.8x and DPI is 0.4x. What share of the value is still unrealised in %? Round to 1 decimal.',
          77.8,
          'RVPI = 1.8 − 0.4 = 1.4. Share = 1.4 / 1.8 = 77.8%. Most of the result is still a GP estimate.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Why does private equity look less volatile than public equity?',
          [
            'Quarterly marks lag and smooth market moves',
            'Private companies have no risk',
            'Leverage lowers volatility',
            'Fees reduce volatility',
          ],
          0,
          'Smoothed marks understate true risk and correlation with public markets.'
        ),
        match(
          'Match each performance measure',
          [
            ['KS-PME', 'Fund flows vs the same flows in an index'],
            ['Direct alpha', 'Yearly excess return over the index'],
            ['MOIC', 'Total value over invested, ignores time'],
            ['IRR', 'Money-weighted yearly return'],
          ],
          'No single measure is enough. LPs read them together.'
        ),
      ]),
      lesson('pe5-l3', 'Fair value marks', [
        mc(
          'What is fair value for fund reporting?',
          [
            'The price an asset would sell for in an orderly transaction on the measurement date',
            'The price the fund paid',
            'The value in the most optimistic exit case',
            'Book equity of the company',
          ],
          0,
          'Funds report investments at fair value under IFRS 13 or ASC 820, not at cost.'
        ),
        match(
          'Match each fair value level',
          [
            ['Level 1', 'Quoted prices in active markets'],
            ['Level 2', 'Observable inputs other than quoted prices'],
            ['Level 3', 'Unobservable inputs such as own forecasts'],
          ],
          'Most private company stakes are Level 3, which is why marks need judgement and audit.'
        ),
        num(
          'EBITDA 50. Peers trade at 12x, and you apply a 15% discount for size. Net debt 200. The fund owns 80%. What is the fund’s stake worth?',
          248,
          'Multiple 12 × 0.85 = 10.2, EV 510, equity 310, 80% = 248.',
          { tolerance: 0.01 }
        ),
        num(
          'The fund bought at 12x EBITDA while peers traded at 14x. What calibration discount to peers does the entry price imply in %? Round to 2 decimals.',
          14.29,
          '1 − 12 / 14 = 14.29%. Calibration keeps the first marks consistent with the price actually paid.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Next quarter peers trade at 15x and EBITDA is 52. Keep the 1 − 12/14 discount. What is the implied EV? Round to 1 decimal.',
          668.6,
          '15 × 12 / 14 = 12.857x × 52 = 668.6.',
          { tolerance: 0.1 }
        ),
        mc(
          'How should the price of the last funding round be used in a valuation?',
          [
            'As a starting point that must be checked against later developments',
            'As the value until the next round, whatever happens',
            'Never',
            'Only if it is higher than cost',
          ],
          0,
          'Markets, results and round terms (preferences) can make the last price misleading.'
        ),
        mc(
          'Is carry paid on unrealised gains in a typical buyout fund?',
          [
            'No, carry is paid when gains are realised, although accrued carry is shown in reports',
            'Yes, every quarter',
            'Only in the first year',
            'Only on losses',
          ],
          0,
          'Paying carry on paper gains would expose LPs to clawback risk.'
        ),
        num(
          'A USD fund holds a GBP stake with NAV of 100 GBP. GBP/USD moves from 1.25 to 1.15. What is the NAV in USD now?',
          115,
          '100 × 1.15 = 115, down from 125. Currency moves hit NAV even when the company does well.',
          { tolerance: 0.01 }
        ),
        num(
          'Fund NAV 500 includes company A at 100. A is marked down 40%. Paid-in 400, distributions 100. What is TVPI after the markdown?',
          1.4,
          'NAV 460. TVPI = (100 + 460) / 400 = 1.40x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Secondary buyers offer a large discount to a fund’s NAV. What does that often signal?',
          [
            'They doubt the marks or expect weak or slow exits',
            'The fund is top quartile',
            'The GP will raise fees',
            'NAV is too low',
          ],
          0,
          'Secondary prices are a market check on GP marks.'
        ),
      ]),
    ],
  },
  {
    id: 'pe6',
    title: 'Deal returns and exits',
    description: 'Paper LBO with fees, management equity and exit routes',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('pe6-l1', 'Paper LBO with fees', [
        num(
          'EBITDA 50, entry at 9x, fees 15, debt 5x EBITDA. How much equity goes in?',
          215,
          'EV 450 + fees 15 = 465 of uses. Debt 250. Equity 215.',
          { tolerance: 0.01 }
        ),
        num(
          'EBITDA 50 grows 6% a year. What is year 5 EBITDA? Round to 2 decimals.',
          66.91,
          '50 × 1.06⁵ = 66.91.',
          { tolerance: 0.01 }
        ),
        num(
          'Exit at 9x on EBITDA of 66.91. What is exit EV? Round to 1 decimal.',
          602.2,
          '66.91 × 9 = 602.2.',
          { tolerance: 0.1 }
        ),
        num(
          'Exit EV 602.2. Debt has been paid down from 250 to 150. What is exit equity? Round to 1 decimal.',
          452.2,
          '602.2 − 150 = 452.2.',
          { tolerance: 0.1 }
        ),
        num(
          'Equity in 215, out 452.2 after 5 years. What is the MOIC? Round to 2 decimals.',
          2.1,
          '452.2 / 215 = 2.10x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Same case. What is the IRR? Round to 1 decimal.',
          16,
          '2.103^(1/5) − 1 = 16.0%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Same deal without the 15 of fees (equity 200). What is the MOIC? Round to 2 decimals.',
          2.26,
          '452.2 / 200 = 2.26x. Fees cost about 0.16x of multiple.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Why do deal fees lower returns even though they do not change exit value?',
          [
            'They raise the equity cheque without buying any value',
            'They are paid at exit',
            'They raise the interest rate',
            'They are tax deductible',
          ],
          0,
          'Fees are part of uses. Unless funded with debt, every dollar of fees is equity that earns nothing.'
        ),
        num(
          'Same deal, exit after 4 years instead: EBITDA 63.12, exit at 9x, debt 175. What is the IRR? Round to 1 decimal.',
          16.3,
          'Exit EV 568.1, equity 393.1, MOIC 1.83x. IRR = 1.828^(1/4) − 1 = 16.3%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Comparing a year 4 and a year 5 exit, what is the typical trade-off?',
          [
            'The earlier exit can have a similar or higher IRR but a lower multiple',
            'The earlier exit always has both a higher IRR and a higher multiple',
            'Holding longer always raises IRR',
            'There is no trade-off',
          ],
          0,
          'Here: year 4 gives 1.83x and 16.3%, year 5 gives 2.10x and 16.0%. LPs care about both.'
        ),
      ]),
      lesson('pe6-l2', 'Management equity', [
        num(
          'Total equity is 300. Management rolls over 30 of its own shares. How much does the sponsor fund?',
          270,
          '300 − 30 = 270. Rollover keeps management invested alongside the sponsor.',
          { tolerance: 0.01 }
        ),
        num(
          'Equity of 300 is split into a 280 shareholder loan at 10% PIK and 20 of ordinary shares. After 5 years, what is the loan worth? Round to 2 decimals.',
          450.94,
          '280 × 1.1⁵ = 450.94.',
          { tolerance: 0.01 }
        ),
        num(
          'Same structure: exit equity 700, loan worth 450.94. Management owns 25% of the ordinary shares. What does management receive? Round to 2 decimals.',
          62.27,
          'Ordinary shares get 700 − 450.94 = 249.06. Management 25% = 62.27.',
          { tolerance: 0.01 }
        ),
        num(
          'Management paid 5 for its 25% of the ordinary shares and receives 62.27. What is its multiple? Round to 1 decimal.',
          12.5,
          '62.27 / 5 = 12.5x. This is sweet equity: a small stake with strong leverage to the outcome.',
          { unit: 'x', tolerance: 0.1 }
        ),
        num(
          'Same structure: the sponsor holds the loan (450.94) and 75% of the ordinary shares, and invested 295. What is the sponsor’s MOIC? Round to 2 decimals.',
          2.16,
          '450.94 + 0.75 × 249.06 = 637.73. 637.73 / 295 = 2.16x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Why do sponsors give management sweet equity?',
          [
            'It gives management leveraged upside, which aligns them with the sponsor',
            'It lowers the purchase price',
            'It replaces salaries',
            'It is required by lenders',
          ],
          0,
          'Managers win big only if the equity value grows well beyond the preferred loan.'
        ),
        num(
          'An option pool gives management 10% of the gain in equity value. Entry equity 300, exit equity 800. How much does management receive?',
          50,
          'Gain 500 × 10% = 50.',
          { tolerance: 0.01 }
        ),
        match(
          'Match each shareholder agreement term',
          [
            ['Drag-along', 'Majority can force the minority to sell on the same terms'],
            ['Tag-along', 'Minority can join a sale on the same terms'],
            ['Good leaver', 'Departing manager keeps fair value for shares'],
            ['Bad leaver', 'Departing manager sells back at the lower of cost and value'],
          ],
          'These terms protect the sponsor’s exit and keep managers committed.'
        ),
        num(
          'An LP co-invests 50 alongside the fund with no carry. The deal makes 50 of profit. Carry would have been 20%. How much carry does the LP save?',
          10,
          '50 × 20% = 10, plus usually no management fee. That is why LPs want co-invest.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a risk for LPs in co-investments?',
          [
            'Adverse selection: GPs may offer co-invest on deals they cannot fund alone',
            'Higher fees than the fund',
            'No access to information',
            'They cannot lose money',
          ],
          0,
          'Co-invests are concentrated bets. LPs need the skill to judge single deals fast.'
        ),
      ]),
      lesson('pe6-l3', 'Exit routes', [
        match(
          'Match each exit route',
          [
            ['Trade sale', 'Sale to a strategic buyer, often paying for synergies'],
            ['Secondary buyout', 'Sale to another private equity fund'],
            ['IPO', 'Listing, usually a partial sale with a lock-up'],
            ['Dividend recap', 'New debt pays a dividend, not a full exit'],
          ],
          'Each route differs in price, speed, certainty and how much is sold.'
        ),
        num(
          'At the IPO the fund sells 30% of a stake worth 1,000 at a 10% IPO discount. What are the proceeds?',
          270,
          '1,000 × 30% × 0.9 = 270. The rest is sold later, after the lock-up.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a lock-up after an IPO?',
          [
            'Existing holders may not sell more shares for a set period',
            'The shares cannot trade at all',
            'The company may not issue debt',
            'The price is fixed for a year',
          ],
          0,
          'Lock-ups (often around 180 days) stop a wave of selling right after listing.'
        ),
        num(
          'Dual track: a trade buyer offers 900 in cash now. An IPO is expected to be worth 1,000 in one year. Required return 15%. What is the IPO value today? Round to 1 decimal.',
          869.6,
          '1,000 / 1.15 = 869.6, below 900, and the IPO is riskier. Take the trade sale.',
          { tolerance: 0.1 }
        ),
        num(
          'An earn-out pays 100 in 2 years if a target is met, with a 40% chance. Discount rate 10%. What is it worth today? Round to 2 decimals.',
          33.06,
          '0.4 × 100 / 1.1² = 33.06.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is vendor due diligence?',
          [
            'The seller commissions due diligence reports to speed up and control the sale',
            'The buyer checks the seller’s suppliers',
            'A tax audit by the authorities',
            'Due diligence paid by the lenders',
          ],
          0,
          'Buyers can rely on the reports, often with reliance letters, so the process runs faster.'
        ),
        num(
          'The price is 800 and 10% is held in escrow for 18 months. How much is in escrow?',
          80,
          '800 × 10% = 80, released if no warranty claims arise.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a locked box deal?',
          [
            'The price is fixed on a past balance sheet date, with protection against leakage',
            'The price is adjusted after closing for actual net debt and working capital',
            'The buyer pays only in shares',
            'The data room is closed',
          ],
          0,
          'Completion accounts adjust the price after closing. Locked box gives price certainty to the seller.'
        ),
        num(
          'Locked box: permitted leakage is 3, but the seller took 12 out of the company after the box date. How much can the buyer claim?',
          9,
          '12 − 3 = 9 of unpermitted leakage, repaid euro for euro.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a continuation vehicle?',
          [
            'The GP moves assets from an old fund into a new vehicle it manages; LPs can sell or roll',
            'A new fund with the same strategy',
            'A loan to extend the fund life',
            'A fee holiday for LPs',
          ],
          0,
          'The GP is on both sides, so a competitive price process and a fairness opinion are used.'
        ),
      ]),
    ],
  },
  {
    id: 'pe7',
    title: 'Venture and growth equity',
    description: 'VC method, cap tables, liquidation preferences and SAFEs',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('pe7-l1', 'The VC method and cap tables', [
        num(
          'A start-up is expected to be worth 200 at exit in 5 years. The VC targets 10x. What post-money valuation can it accept today?',
          20,
          '200 / 10 = 20.',
          { tolerance: 0.01 }
        ),
        num(
          'Post-money 20 and the VC invests 5. What ownership does it need in %?',
          25,
          '5 / 20 = 25%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Later rounds will dilute the VC by 30%. What ownership does it need today to hold 25% at exit, in %? Round to 2 decimals.',
          35.71,
          '25% / 0.7 = 35.71%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Investing 5 for 35.71%: what is the post-money valuation? Round to 1 decimal.',
          14,
          '5 / 0.3571 = 14.0.',
          { tolerance: 0.1 }
        ),
        num(
          'Post-money 14 after investing 5. What is the pre-money valuation? Round to 1 decimal.',
          9,
          '14 − 5 = 9.0.',
          { tolerance: 0.1 }
        ),
        num(
          'What yearly return is 10x over 5 years, in %? Round to 1 decimal.',
          58.5,
          '10^(1/5) − 1 = 58.5%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Why do VCs target such high multiples on each deal?',
          [
            'Most start-ups fail, so the winners must pay for the losers',
            'Fees are higher in VC',
            'Because start-ups have debt',
            'Regulators require it',
          ],
          0,
          'Venture returns follow a power law: a few outliers drive the fund.'
        ),
        num(
          'Pre-money 12, the round raises 3. What share does the new investor get in %?',
          20,
          'Post-money 15. 3 / 15 = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Pre-money 12 must include a new option pool equal to 10% of the post-money of 15. What is the effective pre-money for existing holders?',
          10.5,
          'Pool = 1.5. 12 − 1.5 = 10.5. The “option pool shuffle” moves dilution onto founders.',
          { tolerance: 0.01 }
        ),
        num(
          'Pre-money 12 with 6m fully diluted shares. What is the price per share?',
          2,
          '12 / 6 = 2.00.',
          { unit: '$', tolerance: 0.01 }
        ),
      ]),
      lesson('pe7-l2', 'Liquidation preferences and anti-dilution', [
        num(
          'An investor put in 10 for 25% with a 1x non-participating preference. The company is sold for 30. What does the investor get?',
          10,
          'Take the preference (10) or convert (25% × 30 = 7.5). It takes 10.',
          { tolerance: 0.01 }
        ),
        num(
          'Same terms, sale for 60. What does the investor get?',
          15,
          'Converting gives 25% × 60 = 15, more than the preference of 10.',
          { tolerance: 0.01 }
        ),
        num(
          'Same terms. Above what sale price does the investor convert?',
          40,
          '10 / 25% = 40. Below it, the preference is worth more.',
          { tolerance: 0.01 }
        ),
        num(
          'Now the preference is 1x participating. Sale for 30. What does the investor get?',
          15,
          '10 back first, then 25% of the remaining 20 = 5. Total 15.',
          { tolerance: 0.01 }
        ),
        num(
          'Same participating case, sale for 30. How much is left for everyone else?',
          15,
          '30 − 15 = 15, half of the sale for 75% of the shares.',
          { tolerance: 0.01 }
        ),
        num(
          'Series A paid 2.00 per share. 10m shares are outstanding. A new round raises 3 at 1.50. What is the new conversion price with broad-based weighted average? Round to 4 decimals.',
          1.9167,
          'NCP = 2.00 × (10 + 3 / 2.00) / (10 + 3 / 1.50) = 2.00 × 11.5 / 12 = 1.9167.',
          { unit: '$', tolerance: 0.0005 }
        ),
        num(
          'Same down round, but with a full ratchet. What is the new conversion price?',
          1.5,
          'A full ratchet resets the price to the new round price of 1.50, whatever the size of the round.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'Series A invested 4 at 2.00. After the broad-based adjustment to 1.9167, how many shares (in millions) does it convert into? Round to 2 decimals.',
          2.09,
          '4 / 1.9167 = 2.09m instead of 2.00m.',
          { tolerance: 0.01 }
        ),
        mc(
          'Which anti-dilution protection is friendlier to founders?',
          ['Broad-based weighted average', 'Full ratchet', 'Both are equal', 'Neither affects founders'],
          0,
          'Weighted average adjusts by the size of the down round. A full ratchet resets fully even for a tiny round.'
        ),
        mc(
          'What is a down round?',
          [
            'A round priced below the previous round',
            'A round with fewer investors',
            'A round that raises less money than planned',
            'The last round before an IPO',
          ],
          0,
          'Down rounds trigger anti-dilution and hurt morale, so terms often matter more than the price.'
        ),
      ]),
      lesson('pe7-l3', 'SAFEs, notes and growth equity', [
        num(
          'A SAFE has a valuation cap of 8 pre-money. The next round prices 10m shares at 1.60 (pre-money 16). What price does the SAFE convert at?',
          0.8,
          'Cap price = 8 / 10m = 0.80, below 1.60, so the cap applies.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'The SAFE invested 1 and converts at 0.80. How many shares in millions?',
          1.25,
          '1 / 0.80 = 1.25m.',
          { tolerance: 0.01 }
        ),
        num(
          'Same SAFE also has a 20% discount. The investor gets the lower of the cap price and the discount price. What price applies?',
          0.8,
          'Discount price = 1.60 × 0.8 = 1.28. Cap price 0.80 is lower, so 0.80.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'A convertible note of 2 earns 6% simple interest and converts after 1.5 years. How much converts?',
          2.18,
          '2 × (1 + 6% × 1.5) = 2.18. Principal plus accrued interest convert.',
          { tolerance: 0.01 }
        ),
        num(
          'That note (2.18) converts at a cap of 10 on 10m shares. How many shares in millions?',
          2.18,
          'Price 10 / 10 = 1.00. 2.18 / 1.00 = 2.18m.',
          { tolerance: 0.01 }
        ),
        mc(
          'How does a SAFE differ from a convertible note?',
          ['A SAFE has no maturity and no interest', 'A SAFE is debt', 'A SAFE pays a coupon', 'A SAFE is always repaid in cash'],
          0,
          'A note is debt until it converts. A SAFE is a right to future equity.'
        ),
        num(
          'A founder owns 100%. Seed sells 20%, Series A 25% and Series B 20% of the company. What does the founder own after Series B in %?',
          48,
          '0.8 × 0.75 × 0.8 = 48%. Each round dilutes everyone before it.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Growth equity: a company with revenue 100 is valued at 6x revenue pre-money. A fund invests 120 of new money. What stake does it get in %? Round to 2 decimals.',
          16.67,
          'Pre-money 600, post-money 720. 120 / 720 = 16.67%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'How does growth equity differ from venture capital?',
          [
            'Minority stakes in proven, growing companies with little or no debt',
            'Control buyouts with high leverage',
            'Investments only in pre-revenue start-ups',
            'Loans to start-ups',
          ],
          0,
          'Less risk of total loss than VC, less leverage than buyouts.'
        ),
        num(
          'A VC fund makes 10 investments of 1. Seven return nothing, two return 1x and one returns 20x. What is the fund multiple?',
          2.2,
          '(0 + 2 + 20) / 10 = 2.2x. One winner carries the fund.',
          { unit: 'x', tolerance: 0.01 }
        ),
      ]),
    ],
  },
  {
    id: 'pe8',
    title: 'Secondaries, private credit and IC judgement',
    description: 'Secondary pricing, direct lending and investment committee cases',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('pe8-l1', 'Secondaries', [
        num(
          'A buyer pays 85% of NAV for an LP stake with NAV 100. What is the price?',
          85,
          '100 × 85% = 85.',
          { tolerance: 0.01 }
        ),
        num(
          'The stake also has 20 of unfunded commitments the buyer takes on. What is the buyer’s total exposure?',
          105,
          'Price 85 + unfunded 20 = 105.',
          { tolerance: 0.01 }
        ),
        num(
          'Bought at 85, the stake pays out the full NAV of 100 after 2 years. What is the multiple? Round to 2 decimals.',
          1.18,
          '100 / 85 = 1.18x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Same case. What is the IRR? Round to 1 decimal.',
          8.5,
          '(100 / 85)^(1/2) − 1 = 8.5%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'The price of 85 is paid half now and half in one year. Discount rate 10%. What is the present value of the price? Round to 2 decimals.',
          81.14,
          '42.5 + 42.5 / 1.1 = 81.14. Deferred payments raise the buyer’s returns without changing the headline price.',
          { tolerance: 0.01 }
        ),
        num(
          'A buyer wants 15% a year and expects 120 in 2 years from a stake with NAV 100. What price in % of NAV can it pay? Round to 1 decimal.',
          90.7,
          '120 / 1.15² = 90.7, so 90.7% of NAV.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Why do secondaries reduce the J-curve?',
          [
            'They are bought later in fund life, often at a discount, so cash comes back sooner',
            'They have no fees',
            'They avoid all risk',
            'They always pay carry upfront',
          ],
          0,
          'The early years of fees and losses have already been absorbed by the seller.'
        ),
        mc(
          'What is the main difference between LP-led and GP-led secondaries?',
          [
            'LP-led: an LP sells fund stakes. GP-led: the GP restructures its own fund, for example into a continuation vehicle',
            'LP-led deals are always larger',
            'GP-led deals have no buyers',
            'There is no difference',
          ],
          0,
          'GP-led deals raise conflicts because the GP sets terms on both sides.'
        ),
        mc(
          'In a GP-led deal, how are the conflicts of interest usually handled?',
          [
            'A competitive price process, LP advisory committee approval and often a fairness opinion',
            'The GP sets the price alone',
            'LPs must roll over',
            'They are not handled',
          ],
          0,
          'Existing LPs should get a real choice: sell at a fair price or roll at the same terms.'
        ),
        num(
          'A fund with NAV 1,000 takes a NAV loan at a 10% loan-to-value. How much does it borrow?',
          100,
          '1,000 × 10% = 100. NAV loans add leverage at fund level.',
          { tolerance: 0.01 }
        ),
      ]),
      lesson('pe8-l2', 'Private credit', [
        num(
          'A unitranche pays base rate 4% plus 600 bp and is issued at 98. Spread the 2 points of discount over a 3-year life. What is the all-in yield in %? Round to 2 decimals.',
          10.67,
          '4% + 6% + 2 / 3 = 10.67%.',
          { unit: '%', tolerance: 0.02 }
        ),
        num(
          'Probability of default 3% a year, loss given default 60%. What is the expected loss per year in %?',
          1.8,
          '3% × 60% = 1.8%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A loan yields 10% and the expected loss is 1.8%. What is the loss-adjusted yield in %?',
          8.2,
          '10 − 1.8 = 8.2%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A credit fund holds 150 of loans with 100 of equity. How much fund-level debt does it use?',
          50,
          '150 − 100 = 50, which is 0.5x leverage on equity.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a unitranche loan?',
          [
            'Senior and junior debt combined into one loan at one blended rate',
            'A loan with one payment at maturity',
            'A loan from one bank only, always floating',
            'Equity disguised as debt',
          ],
          0,
          'One lender group, one document, faster execution. Lenders may split it internally.'
        ),
        mc(
          'Why do sponsors often choose direct lenders over syndicated loans?',
          [
            'Speed, certainty of terms and fewer lenders to deal with',
            'Always lower interest rates',
            'No covenants ever',
            'Lenders take equity risk',
          ],
          0,
          'They usually pay a higher spread for that certainty.'
        ),
        num(
          'A borrower has EBITDA of 30 and 150 of debt at 10%. What is its interest coverage?',
          2,
          'Interest 15. 30 / 15 = 2.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'A 100 loan pays 12% PIK for 2 years. What is owed after 2 years? Round to 2 decimals.',
          125.44,
          '100 × 1.12² = 125.44.',
          { tolerance: 0.01 }
        ),
        mc(
          'Compared with broadly syndicated loans, direct loans more often have…',
          ['Maintenance covenants', 'No security', 'Public ratings', 'Daily trading'],
          0,
          'Few lenders hold to maturity and can monitor closely, so covenants are more common.'
        ),
        num(
          'Max debt: EBITDA 80, lenders require at least 2.0x interest coverage, rate 8%. What is the most debt the company can carry?',
          500,
          'Max interest 80 / 2 = 40. 40 / 8% = 500.',
          { tolerance: 0.01 }
        ),
      ]),
      lesson('pe8-l3', 'Investment committee judgement', [
        order(
          'Put a typical investment memo in order',
          [
            'Investment thesis',
            'Market and competition',
            'Company and management',
            'Financials, valuation and returns',
            'Risks and mitigants',
            'Recommendation',
          ],
          'Lead with why, end with a clear ask.'
        ),
        num(
          'Equity in 300. In the downside case, exit equity is 240. What is the downside MOIC?',
          0.8,
          '240 / 300 = 0.8x. ICs ask first how much can be lost.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Scenarios: base 2.5x (50%), upside 3.5x (20%), downside 0.8x (30%). What is the expected MOIC?',
          2.19,
          '1.25 + 0.70 + 0.24 = 2.19x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Revenue 140, of which the largest customer is 35. What is the customer concentration in %?',
          25,
          '35 / 140 = 25%. High concentration is a key diligence point.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What should an IC focus on first in a new deal?',
          [
            'Downside protection: what can go wrong and how much can be lost',
            'The highest upside case',
            'The size of the fees',
            'The press release',
          ],
          0,
          'Returns follow from not losing money. Strong cases explain the downside clearly.'
        ),
        mc(
          'What is a 100-day plan?',
          [
            'The first priorities after closing: KPIs, management, quick wins and cash control',
            'The time to sign the deal',
            'A plan to sell in 100 days',
            'The lenders’ repayment plan',
          ],
          0,
          'The early months set the pace for the value creation plan.'
        ),
        num(
          'In a carve-out, the parent provides services for 12 a year under a TSA. A standalone setup will cost 15 a year. What is the EBITDA impact?',
          -3,
          '−15 + 12 = −3. Underwrite standalone costs, not the TSA price.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is a transitional services agreement (TSA)?',
          [
            'The seller keeps providing services such as IT or payroll for a period after closing',
            'A loan from the seller',
            'An employment contract for the CEO',
            'A tax ruling',
          ],
          0,
          'TSAs bridge the gap until the carved-out business has its own systems.'
        ),
        num(
          'Buy-and-build: platform 200 for EBITDA 20, add-ons 90 for EBITDA 15. What is the blended entry multiple? Round to 2 decimals.',
          8.29,
          '290 / 35 = 8.29x, below the 10x paid for the platform.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'A deal only meets the target return if the exit multiple rises from 10x to 12x. How should the IC see it?',
          [
            'As a weak case: returns rely on the market, not on the plan',
            'As a strong case',
            'As risk-free',
            'As a debt problem only',
          ],
          0,
          'Good cases reach the target at the entry multiple, with expansion as upside.'
        ),
      ]),
    ],
  },
];
