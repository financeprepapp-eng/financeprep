// Investment Banking, intermediate to expert. Worked examples follow the research round 2
// (vault 10-Research, 2026-12-01). Every numeric answer is recomputed by scripts/verify-answers.ts.
// Time-dependent facts carry a date in the prompt and must be rechecked before each release.
import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const IB_ADVANCED_UNITS: Unit[] = [
  {
    id: 'ib4',
    title: 'Accounting deep dive',
    description: 'Statement walk-throughs, working capital, deferred taxes and accounting traps',
    level: 'intermediate',
    draft: true,
    lessons: [
      lesson('ib4-l1', 'Walking through the statements', [
        num(
          'Depreciation rises by $10 and the tax rate is 25%. By how much does net income change?',
          -7.5,
          'Pre-tax income falls by 10, taxes fall by 2.5, so net income falls by 7.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same case: depreciation +$10, tax rate 25%. By how much does cash change at the end of the period?',
          2.5,
          'Net income −7.5, add back the non-cash depreciation +10, so cash rises by 2.5. The tax shield is the only cash effect.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Same case again. How does the balance sheet still balance?',
          [
            'Cash +2.5 and PP&E −10 on the asset side, retained earnings −7.5',
            'Cash −7.5 and retained earnings −7.5',
            'PP&E −10 and debt −10',
            'Cash +10 and retained earnings +10',
          ],
          0,
          'Assets change by +2.5 − 10 = −7.5. Equity falls by the −7.5 of net income. Both sides move by −7.5.'
        ),
        num(
          'Revenue of $100 is booked on credit (accounts receivable +100). There are no costs and the 25% tax is paid in cash. By how much does cash change?',
          -25,
          'Net income is +75, but receivables rise by 100, which uses cash. CFO = 75 − 100 = −25. Profit is not cash.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'A company writes down $40 of inventory. The write-down is tax deductible at 25%. By how much does net income change?',
          -30,
          'Pre-tax −40, taxes −10, net income −30.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same inventory write-down of $40, 25% tax. By how much does cash change?',
          10,
          'Net income −30, add back the non-cash write-down +40, so cash +10 from the lower tax bill.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'A company borrows $100 at 5% and pays one year of interest. Tax rate 25%. By how much does net income change?',
          -3.75,
          'Interest 5 × (1 − 0.25) = 3.75 after tax.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Where does stock-based compensation appear in the cash flow statement?',
          [
            'Added back in operating cash flow as a non-cash expense',
            'Subtracted in financing cash flow',
            'In investing cash flow',
            'It does not appear at all',
          ],
          0,
          'SBC reduces net income but no cash leaves the company, so it is added back in CFO. The cost shows up as dilution instead.'
        ),
        mc(
          'A $50 goodwill impairment is not tax deductible. What is the effect on cash?',
          ['No effect on cash', 'Cash falls by 50', 'Cash rises by 12.5', 'Cash falls by 37.5'],
          0,
          'Net income −50, added back in CFO as non-cash, and no tax shield because it is not deductible. Cash is unchanged.'
        ),
        order(
          'Put the walk-through of a $10 depreciation increase (25% tax) in order',
          [
            'Income statement: pre-tax income falls by 10',
            'Net income falls by 7.5 after the tax saving',
            'Cash flow statement: start at −7.5 and add back 10 of depreciation',
            'Cash rises by 2.5',
            'Balance sheet: cash +2.5, PP&E −10, retained earnings −7.5',
          ],
          'Always go income statement, then cash flow statement, then balance sheet, and check that both sides move by the same amount.'
        ),
      ]),
      lesson('ib4-l2', 'Working capital and deferred taxes', [
        num(
          'Receivables go from 120 to 150, inventory from 80 to 70 and payables from 60 to 75. By how much does the change in working capital reduce operating cash flow?',
          5,
          'Receivables +30 uses cash, inventory −10 frees cash, payables +15 frees cash. Net use = 30 − 10 − 15 = 5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Revenue is $730m and receivables are $100m. What are days sales outstanding (DSO, 365 days)?',
          50,
          'DSO = receivables / revenue × 365 = 100 / 730 × 365 = 50 days.',
          { unit: 'days', tolerance: 0.1 }
        ),
        num(
          'DSO 45 days, days inventory 60, days payables 40. What is the cash conversion cycle?',
          65,
          'Cash conversion cycle = DSO + DIO − DPO = 45 + 60 − 40 = 65 days.',
          { unit: 'days', tolerance: 0.1 }
        ),
        mc(
          'Customers prepay, so deferred revenue rises by $30. What happens to operating cash flow?',
          ['It rises by 30', 'It falls by 30', 'No change', 'It rises by 22.5'],
          0,
          'Cash came in before revenue is recognised. A rise in a liability like deferred revenue is a source of cash.'
        ),
        num(
          'Tax depreciation is 30, book depreciation is 20 and the tax rate is 25%. By how much does the deferred tax liability grow this year?',
          2.5,
          'The timing difference is 30 − 20 = 10. DTL grows by 10 × 25% = 2.5: taxes paid now are lower than taxes shown in the books.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'When does a deferred tax liability usually arise?',
          [
            'Tax depreciation is faster than book depreciation',
            'The company has tax loss carryforwards',
            'Book depreciation is faster than tax depreciation',
            'The company pays a dividend',
          ],
          0,
          'Faster tax depreciation means lower taxes today and higher taxes later, which is a liability. Loss carryforwards create a deferred tax asset.'
        ),
        num(
          'A US company has a $200m loss carryforward from 2022 and $100m of taxable income this year. Such losses can offset at most 80% of taxable income, tax rate 21%. How much tax does it save this year in $m?',
          16.8,
          'Usable loss = 80% × 100 = 80. Tax saved = 80 × 21% = 16.8. Rule for US losses from tax years after 2017 (checked December 2026).',
          { unit: '$m', tolerance: 0.01 }
        ),
        num(
          'After a change of control, US §382 caps yearly loss use at equity value × the long-term tax-exempt rate. Equity value $500m, rate 3.5%. What is the yearly cap in $m?',
          17.5,
          'Cap = 500 × 3.5% = 17.5 per year. The rate is published monthly, so use the current one in a real deal.',
          { unit: '$m', tolerance: 0.01 }
        ),
        num(
          'EBIT 120 and interest expense 30. What is interest coverage?',
          4,
          'EBIT / interest = 120 / 30 = 4.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        match(
          'Match each item to how it shows in the cash flow statement',
          [
            ['Capital expenditure', 'Cash outflow in investing activities'],
            ['Dividends paid', 'Cash outflow in financing activities'],
            ['Rise in accounts payable', 'Source of cash in working capital'],
            ['Stock-based compensation', 'Non-cash add-back in operating cash flow'],
          ],
          'Operating, investing and financing: know where each line sits and its sign.'
        ),
      ]),
      lesson('ib4-l3', 'Leases, capitalised costs and other traps', [
        mc(
          'Under IFRS 16 most leases go on the balance sheet. What happens to EBITDA compared with the old rent expense?',
          [
            'It rises, because rent is replaced by depreciation and interest',
            'It falls, because a liability is added',
            'No change',
            'It rises only under US GAAP',
          ],
          0,
          'Rent was an operating cost. Under IFRS 16 it becomes depreciation (below EBITDA) and interest. US GAAP keeps a single operating lease cost in EBITDA.'
        ),
        num(
          'A lease costs 12 per year in rent. Under IFRS 16 the first year shows depreciation of 10 and interest of 3 instead. By how much does EBITDA change?',
          12,
          'The whole rent of 12 leaves operating costs, so EBITDA rises by 12. Depreciation and interest are below EBITDA.',
          { tolerance: 0.01 }
        ),
        mc(
          'Your comps mix IFRS 16 reporters and US GAAP reporters. What keeps EV / EBITDA consistent?',
          [
            'Count lease liabilities in EV only when EBITDA is before rent',
            'Always add lease liabilities to EV',
            'Never adjust, the standards are equivalent',
            'Use EV / revenue instead for all companies',
          ],
          0,
          'Numerator and denominator must match. If EBITDA excludes rent, the lease liability is a debt-like claim in EV. If EBITDA is after rent, leave it out.'
        ),
        num(
          'A company capitalises $20 of development costs instead of expensing them and amortises 4 in the first year. By how much is EBIT higher than if it had expensed them?',
          16,
          'Expensing would cut EBIT by 20. Capitalising cuts EBIT only by the amortisation of 4. Difference 20 − 4 = 16. EBITDA is 20 higher.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'PP&E starts at 500. Capex is 80, depreciation 60, and assets with a book value of 10 are sold. What is ending PP&E?',
          510,
          '500 + 80 − 60 − 10 = 510.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'An asset with a book value of 20 is sold for 30. How does the cash flow statement show it?',
          [
            'Subtract the gain of 10 in operating cash flow, show the 30 in investing',
            'Show 10 in operating cash flow only',
            'Show 30 in operating cash flow',
            'Show 20 in investing and 10 in financing',
          ],
          0,
          'The gain is in net income but is not operating cash. Remove it from CFO and show the full proceeds in investing.'
        ),
        num(
          'Same sale: book value 20, sold for 30. How much cash shows in investing activities?',
          30,
          'The full proceeds of 30 are an investing inflow.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Many investors treat stock-based compensation as a real cost. Why?',
          [
            'It dilutes existing shareholders, an economic cost even without cash',
            'It is paid in cash at year end',
            'It is a tax that must be paid',
            'Accounting rules forbid adding it back',
          ],
          0,
          'Adding SBC back while ignoring the extra shares overstates value. Either treat it as a cost or count the dilution, never neither.'
        ),
        mc(
          'A company owns 30% of another company (equity method). How does it show in the income statement?',
          [
            'One line: 30% of the investee’s net income, below EBITDA',
            '30% of the investee’s revenue and costs line by line',
            '100% of the investee’s EBITDA',
            'Only the dividends received',
          ],
          0,
          'Equity-method income is a single line and is not in EBITDA. That is why the stake is a separate item in the EV bridge.'
        ),
        mc(
          'Which change makes reported EBITDA look better without improving cash flow?',
          [
            'Capitalising costs that were expensed before',
            'Collecting receivables faster',
            'Cutting overhead costs',
            'Raising prices',
          ],
          0,
          'Capitalised costs move from opex to capex. EBITDA rises but cash out is the same. Always check capex and capitalised costs next to EBITDA.'
        ),
      ]),
    ],
  },
  {
    id: 'ib5',
    title: 'DCF and WACC in depth',
    description: 'Free cash flow, cost of capital, beta and terminal value',
    level: 'intermediate',
    draft: true,
    lessons: [
      lesson('ib5-l1', 'Unlevered free cash flow', [
        num(
          'EBIT 200, tax rate 25%, D&A 40, capex 60, increase in working capital 10. What is unlevered free cash flow?',
          120,
          'UFCF = EBIT × (1 − t) + D&A − capex − ΔNWC = 150 + 40 − 60 − 10 = 120.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Which item does NOT belong in unlevered free cash flow?',
          ['Interest expense', 'Capex', 'Change in working capital', 'Taxes on EBIT'],
          0,
          'Unlevered FCF is the cash available to all capital providers, so it is before interest. Financing costs sit in the WACC.'
        ),
        num(
          'EBITDA 300, D&A 50, tax rate 20%, capex 70, and working capital falls by 5. What is unlevered free cash flow?',
          185,
          'EBIT = 250, NOPAT = 200. UFCF = 200 + 50 − 70 + 5 = 185. A fall in working capital releases cash.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Revenue is 1,000 and grows 10% next year. EBIT margin 15%, tax rate 25%. What is next year’s NOPAT?',
          123.75,
          'Revenue 1,100 × 15% = 165 EBIT. NOPAT = 165 × 0.75 = 123.75.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Growth = reinvestment rate × return on invested capital. For 4% growth with an ROIC of 16%, what share of NOPAT must be reinvested?',
          25,
          'Reinvestment rate = g / ROIC = 4% / 16% = 25%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Terminal year NOPAT is 200, long-run growth 3%, ROIC 12%. What is free cash flow after the reinvestment needed for growth?',
          150,
          'FCF = NOPAT × (1 − g / ROIC) = 200 × (1 − 0.25) = 150.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'A model grows terminal cash flow at 3% but assumes capex equals D&A and no working capital build. What is wrong?',
          [
            'Growth needs reinvestment, so value is overstated',
            'Nothing, this is standard',
            'Value is understated',
            'The tax rate must be zero in the terminal year',
          ],
          0,
          'Free growth does not exist. Link growth to reinvestment: FCF = NOPAT × (1 − g / ROIC).'
        ),
        mc(
          'How should stock-based compensation be treated in a DCF?',
          [
            'As a cash-like cost or through extra diluted shares, not both and not neither',
            'Always add it back, it is non-cash',
            'Ignore it, it is too small',
            'Subtract it twice to be conservative',
          ],
          0,
          'Adding SBC back and ignoring the future share issuance overstates value per share.'
        ),
        order(
          'Put the build of unlevered free cash flow in order',
          ['Start from EBIT', 'Subtract taxes on EBIT', 'Add back D&A', 'Subtract capex', 'Subtract the increase in working capital'],
          'EBIT × (1 − t) + D&A − capex − ΔNWC.'
        ),
        mc(
          'What does the mid-year convention do?',
          [
            'Discounts each year’s cash flow by t − 0.5 years, which raises value',
            'Discounts each year by t + 0.5 years, which lowers value',
            'Halves the terminal value',
            'Uses half the WACC',
          ],
          0,
          'Cash comes in through the year, not on 31 December. Discounting half a year less raises the present value.'
        ),
      ]),
      lesson('ib5-l2', 'Cost of capital and beta', [
        num(
          'Risk-free rate 4%, beta 1.2, equity risk premium 5%. What is the cost of equity (CAPM)?',
          10,
          'Cost of equity = 4% + 1.2 × 5% = 10%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Pre-tax cost of debt 6%, tax rate 25%. What is the after-tax cost of debt?',
          4.5,
          '6% × (1 − 0.25) = 4.5%. Interest is tax deductible.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Equity 600 and debt 400 at market value. Cost of equity 10%, after-tax cost of debt 4.5%. What is the WACC?',
          7.8,
          'WACC = 60% × 10% + 40% × 4.5% = 6% + 1.8% = 7.8%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A peer has a levered beta of 1.3, debt / equity of 0.5 and a tax rate of 25%. What is its unlevered beta (Hamada)? Round to 2 decimals.',
          0.95,
          'βu = βL / (1 + (1 − t) × D/E) = 1.3 / 1.375 = 0.945, about 0.95.',
          { tolerance: 0.01 }
        ),
        num(
          'Unlevered beta 0.9. Relever it at your target’s debt / equity of 1.0 and a tax rate of 25%. Round to 2 decimals.',
          1.58,
          'βL = 0.9 × (1 + 0.75 × 1.0) = 1.575, about 1.58.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why do bankers unlever peer betas and relever them?',
          [
            'To strip out each peer’s capital structure and apply the target’s',
            'To remove the market risk',
            'Because betas are reported after tax',
            'To convert betas to another currency',
          ],
          0,
          'Levered beta mixes business risk and financial risk. Unlevering isolates business risk, relevering adds the target’s own leverage.'
        ),
        num(
          'Without taxes, the return on assets is 8%, cost of debt 4%, debt / equity 1.0. What is the cost of equity (Modigliani-Miller II)?',
          12,
          'rE = rA + (rA − rD) × D/E = 8% + 4% × 1 = 12%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'An unlevered firm is worth 1,000. It adds 400 of permanent debt and the tax rate is 25%. What is the levered firm value (MM with taxes)?',
          1100,
          'VL = VU + t × D = 1,000 + 0.25 × 400 = 1,100. The gain is the value of the tax shield.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Which weights belong in the WACC?',
          [
            'Market values at the target capital structure',
            'Book values from the last balance sheet',
            'Equal weights',
            'Weights by the number of lenders',
          ],
          0,
          'Investors require returns on what their claims are worth today, at the structure the firm will keep over time.'
        ),
        mc(
          'A distressed company’s bonds yield 14%. Why is 14% a poor cost of debt for the WACC?',
          [
            'Yield is a promised return; the expected return is lower after default losses',
            'Bond yields are always after tax',
            'It should be higher, not lower',
            'Distressed debt has no cost',
          ],
          0,
          'Yield to maturity assumes all payments arrive. With default risk the expected return is lower, so use expected rather than promised returns.'
        ),
      ]),
      lesson('ib5-l3', 'Terminal value and sanity checks', [
        num(
          'Year 6 free cash flow is 105, WACC 9%, long-run growth 2%. What is the terminal value at the end of year 5?',
          1500,
          'TV = FCF₆ / (WACC − g) = 105 / 0.07 = 1,500.',
          { unit: '$', tolerance: 0.5 }
        ),
        num(
          'Year 5 free cash flow is 100, growth 3%, WACC 8%. What is the Gordon growth terminal value at year 5?',
          2060,
          'TV = 100 × 1.03 / (0.08 − 0.03) = 2,060. Grow the last cash flow by one year first.',
          { unit: '$', tolerance: 0.5 }
        ),
        num(
          'What is the present value of that terminal value of 2,060, discounted 5 years at 8%?',
          1402,
          '2,060 / 1.08⁵ = 1,402.',
          { unit: '$', tolerance: 1 }
        ),
        num(
          'Terminal value 2,060 and year 5 EBITDA 206. What exit multiple does the Gordon value imply?',
          10,
          '2,060 / 206 = 10.0x. Always compare this with today’s trading multiples.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Year 5 EBITDA 200 at a 10x exit gives a terminal value of 2,000. Year 5 FCF is 120 and the WACC 9%. What perpetual growth rate does this imply? Round to 2 decimals.',
          2.83,
          'g = (TV × WACC − FCF) / (TV + FCF) = (180 − 120) / 2,120 = 2.83%. Above long-run GDP growth would be a red flag.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Your model uses a WACC of 7% and terminal growth of 7%. What happens?',
          [
            'The formula breaks: growth must be clearly below the WACC',
            'Terminal value equals the last cash flow',
            'Terminal value is zero',
            'Nothing, this is a normal case',
          ],
          0,
          'TV = FCF / (WACC − g) explodes as g approaches WACC. Long-run growth should also not exceed nominal GDP growth.'
        ),
        num(
          'FCF 100 and growth 2%. If the WACC rises from 8% to 9%, by how much does the terminal value change in %? Round to 1 decimal.',
          -14.3,
          'TV goes from 100 / 0.06 = 1,666.7 to 100 / 0.07 = 1,428.6, a change of −14.3%. Small input changes move value a lot.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'EV 2,000, net debt 500, minority interest 50 and 100 diluted shares. What is the value per share?',
          14.5,
          'Equity value = 2,000 − 500 − 50 = 1,450. Per share 14.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Your forecast is in nominal Swiss francs. Which discount rate fits?',
          ['A nominal WACC in Swiss francs', 'A real WACC', 'A US dollar WACC', 'The inflation rate'],
          0,
          'Cash flows and discount rate must match in currency and in nominal vs real terms.'
        ),
        mc(
          'You use the mid-year convention. How is an exit multiple terminal value usually discounted?',
          [
            'A full N years, because the sale happens at the end of year N',
            'N − 0.5 years, like the cash flows',
            'It is not discounted',
            'N + 1 years',
          ],
          0,
          'An exit multiple values a sale at year end. The Gordon value is often discounted like the mid-year flows; mixing the two is a common error.'
        ),
      ]),
    ],
  },
  {
    id: 'ib6',
    title: 'Equity value and dilution',
    description: 'Diluted shares, convertibles, the full bridge and raising capital',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('ib6-l1', 'Diluted shares and convertibles', [
        num(
          '100 basic shares, share price $20, 10 options with a strike of $10. How many diluted shares (treasury stock method)?',
          105,
          'Proceeds 10 × 10 = 100 buy back 100 / 20 = 5 shares. Net new shares 10 − 5 = 5. Diluted = 105.',
          { tolerance: 0.01 }
        ),
        num(
          '100 basic shares, share price $20, 10 options with a strike of $25. How many diluted shares?',
          100,
          'The options are out of the money, so they are not exercised and add no shares.',
          { tolerance: 0.01 }
        ),
        num(
          'Price $30 and 200 basic shares. Options: 4 at a $10 strike, 6 at $25, 5 at $40. How many diluted shares? Round to 2 decimals.',
          203.67,
          'Tranche 1: 4 − 40 / 30 = 2.67. Tranche 2: 6 − 150 / 30 = 1. Tranche 3 is out of the money. Total 200 + 3.67 = 203.67.',
          { tolerance: 0.01 }
        ),
        mc(
          'In an acquisition, which share price drives the treasury stock method for the target?',
          ['The offer price per share', 'The 52-week low', 'The IPO price', 'The book value per share'],
          0,
          'Options are exercised at the price the buyer pays, which also makes the calculation circular when you solve for the price.'
        ),
        num(
          'A convertible bond has a face value of $1,000 and a conversion price of $50. What is the conversion ratio?',
          20,
          '1,000 / 50 = 20 shares per bond.',
          { tolerance: 0.01 }
        ),
        num(
          'Same bond, conversion ratio 20, share price $40. What is the conversion premium in %?',
          25,
          'Parity = 20 × 40 = 800. Premium = 1,000 / 800 − 1 = 25%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Net income 50, 100 basic shares. A $200 convertible (3% coupon, conversion price $40) is in the money, tax rate 25%. What is diluted EPS (if-converted)? Round to 2 decimals.',
          0.52,
          'New shares 200 / 40 = 5. Add back after-tax interest 200 × 3% × 0.75 = 4.5. EPS = 54.5 / 105 = 0.519.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'A convertible is deep in the money. How do you treat it in the EV bridge?',
          [
            'As equity: add the shares, and do not also count it as debt',
            'As debt and as shares',
            'As debt only',
            'Ignore it',
          ],
          0,
          'Count it once. In the money it is equity (more diluted shares); out of the money it is debt.'
        ),
        num(
          '100m shares at $10. A 1-for-4 rights issue at $6. What is the theoretical ex-rights price (TERP)?',
          9.2,
          'New shares 25m. TERP = (100 × 10 + 25 × 6) / 125 = 1,150 / 125 = 9.20.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same rights issue: TERP $9.20, subscription price $6, 1 new share per 4 old. What is one right worth per old share?',
          0.8,
          'Each new share is worth 9.20 − 6 = 3.20, and it takes 4 rights. 3.20 / 4 = 0.80, which is also 10 − 9.20.',
          { unit: '$', tolerance: 0.01 }
        ),
      ]),
      lesson('ib6-l2', 'The full equity bridge', [
        num(
          'EV 5,000. Debt 1,500, cash 300, preferred stock 200, minority interest 150, equity-method stakes 100. What is equity value?',
          3550,
          '5,000 − 1,500 + 300 − 200 − 150 + 100 = 3,550.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'An unfunded pension of 200 is tax deductible when paid, tax rate 25%. What debt-like amount do you use after tax?',
          150,
          '200 × (1 − 0.25) = 150. Whether to tax-effect the deficit is debated; be consistent and say which you use.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Which item is NOT usually treated as debt-like in the bridge?',
          [
            'Accounts payable from normal trading',
            'Unfunded pension obligations',
            'Deferred purchase price from past acquisitions',
            'Declared but unpaid dividends',
          ],
          0,
          'Trade payables are working capital and already in the cash flows. The others are claims that will cost cash.'
        ),
        num(
          'A parent owns 70% of a subsidiary and consolidates 100% of its EBITDA of 50. The subsidiary is worth 8x EBITDA and has no debt. What minority interest do you add to EV?',
          120,
          'Subsidiary value 400. The 30% the parent does not own: 0.3 × 400 = 120.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Debt 1,000 and cash 400, of which 100 is needed to run the business. What net debt do you use?',
          700,
          'Only excess cash reduces net debt: 1,000 − (400 − 100) = 700.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'How are equity-method stakes treated going from EV to equity value?',
          [
            'Added, because their earnings are not in EBITDA',
            'Subtracted, like debt',
            'Ignored',
            'Added to EBITDA instead',
          ],
          0,
          'EBITDA excludes them, so EV from multiples excludes them. Add their value back to get equity value.'
        ),
        num(
          'Offer price $26 per share, unaffected share price $20. What is the premium?',
          30,
          '26 / 20 − 1 = 30%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'When does a lease liability belong in the EV bridge?',
          [
            'When the EBITDA multiple is based on EBITDA before rent (IFRS 16 style)',
            'Always',
            'Never',
            'Only for real estate companies',
          ],
          0,
          'Match the bridge to the metric. EBITDA before rent goes with EV including leases.'
        ),
        num(
          'Equity value 2,200 and 110 diluted shares. What is the value per share?',
          20,
          '2,200 / 110 = 20.',
          { unit: '$', tolerance: 0.01 }
        ),
        order(
          'Put the bridge from enterprise value to value per share in order',
          [
            'Start with enterprise value',
            'Subtract debt and debt-like items',
            'Subtract preferred stock and minority interest',
            'Add cash and non-operating assets',
            'Divide equity value by diluted shares',
          ],
          'EV − claims + non-operating assets = equity value, then per diluted share.'
        ),
      ]),
      lesson('ib6-l3', 'Raising capital', [
        mc(
          'What does Modigliani-Miller I (no taxes, perfect markets) say?',
          [
            'Firm value does not depend on how it is financed',
            'More debt always raises value',
            'Equity is always cheaper than debt',
            'Dividends raise firm value',
          ],
          0,
          'Without taxes and frictions, slicing the cash flows differently does not change their total value.'
        ),
        num(
          '50m shares at $8. A 1-for-5 rights issue at $5. What is the TERP?',
          7.5,
          'New shares 10m. TERP = (50 × 8 + 10 × 5) / 60 = 450 / 60 = 7.50.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same issue: TERP $7.50, subscription price $5, 1 new share per 5 old. What is one right worth per old share?',
          0.5,
          '(7.50 − 5) / 5 = 0.50, the same as 8 − 7.50.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'An IPO sells 10m base shares with a standard 15% greenshoe. How many extra shares (in millions) can the banks sell?',
          1.5,
          '15% × 10m = 1.5m. The over-allotment option helps stabilise the price after listing.',
          { tolerance: 0.01 }
        ),
        num(
          'An IPO sells 20m new shares at $15 with a 5% gross spread. What are the net proceeds in $m?',
          285,
          'Gross 300, fees 15, net 285.',
          { unit: '$m', tolerance: 0.01 }
        ),
        mc(
          'Why are IPOs usually priced at a discount to estimated fair value?',
          [
            'To pay investors for uncertainty and support trading after listing',
            'Because the law requires it',
            'To lower the bank fees',
            'Because the company has no earnings',
          ],
          0,
          'New investors face information asymmetry. A discount helps fill the book and avoid a weak first trading day.'
        ),
        num(
          'A $500m bond issue costs 1.5% in fees. What are the net proceeds in $m?',
          492.5,
          '500 × (1 − 0.015) = 492.5.',
          { unit: '$m', tolerance: 0.01 }
        ),
        mc(
          'What is an accelerated bookbuild?',
          [
            'A quick sale of a block of shares to institutions, often overnight, at a discount',
            'A slow IPO over several months',
            'A bond sold only to retail investors',
            'A buyback through the market',
          ],
          0,
          'Used for follow-on offerings and block trades. Speed cuts market risk for the seller.'
        ),
        num(
          'A company with 100m shares raises $200m at $20 per share. What share of the company do the old holders own afterwards in %? Round to 2 decimals.',
          90.91,
          'New shares 10m. Old holders own 100 / 110 = 90.91%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What order of funding does the pecking order theory predict?',
          ['Internal cash, then debt, then equity', 'Equity, then debt, then cash', 'Debt, then equity, then cash', 'Always equity first'],
          0,
          'Issuing equity signals that managers think the shares are expensive, so it comes last.'
        ),
      ]),
    ],
  },
  {
    id: 'ib7',
    title: 'Merger model and PPA',
    description: 'Accretion and dilution with real numbers, goodwill and deal structure',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('ib7-l1', 'Accretion and dilution done right', [
        num(
          'Acquirer: net income 500, 100 shares, price $100. It buys a target with net income 60 for 900, all in new shares at $100. How many new shares?',
          9,
          '900 / 100 = 9 new shares.',
          { tolerance: 0.01 }
        ),
        num(
          'Same deal, all stock. What is pro forma EPS? Round to 2 decimals.',
          5.14,
          '(500 + 60) / (100 + 9) = 560 / 109 = 5.14. Standalone EPS was 5.00.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same all-stock deal. What is the accretion in %? Round to 1 decimal.',
          2.8,
          '5.138 / 5.00 − 1 = 2.75%, about 2.8%.',
          { unit: '%', tolerance: 0.06 }
        ),
        num(
          'Now the acquirer pays the 900 with new debt at 6%, tax rate 25%. What is the after-tax interest cost?',
          40.5,
          '900 × 6% = 54 pre-tax, × 0.75 = 40.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'All-debt deal: what is pro forma EPS? Round to 2 decimals.',
          5.2,
          '(500 + 60 − 40.5) / 100 = 5.195, about 5.20.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'All-debt deal: what is the accretion in %? Round to 1 decimal.',
          3.9,
          '5.195 / 5.00 − 1 = 3.9%.',
          { unit: '%', tolerance: 0.06 }
        ),
        mc(
          'Target earnings yield is 60 / 900 = 6.7%. The acquirer’s earnings yield is 5% and after-tax debt costs 4.5%. Which is right before synergies and PPA?',
          [
            'Both stock and debt are accretive, debt more so',
            'Only stock is accretive',
            'Only debt is accretive',
            'Both are dilutive',
          ],
          0,
          'A deal is accretive when the target’s earnings yield beats the cost of the currency used: 6.7% > 5% (stock) and > 4.5% (debt).'
        ),
        num(
          'Acquirer: net income 500, 100 shares at $100. It buys a target with net income 30 for 900 in stock. What pre-tax synergies make the deal EPS neutral at a 25% tax rate?',
          20,
          'New shares 9. Need (530 + S) / 109 = 5.00, so after-tax S = 15. Pre-tax 15 / 0.75 = 20.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Back to the target with net income 60 for 900. Pay half in stock at $100 and half with cash that earned 2% pre-tax, tax 25%. What is pro forma EPS? Round to 2 decimals.',
          5.29,
          'Lost interest 450 × 2% × 0.75 = 6.75. New shares 4.5. EPS = (560 − 6.75) / 104.5 = 5.29.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Which mistake makes a merger look more accretive than it is?',
          [
            'Leaving out new amortisation of written-up intangibles',
            'Including financing fees',
            'Counting the new shares',
            'Using after-tax interest',
          ],
          0,
          'Purchase price allocation adds D&A on written-up assets, which lowers pro forma earnings.'
        ),
      ]),
      lesson('ib7-l2', 'Purchase price allocation and goodwill', [
        num(
          'Equity purchase price 1,000. Book equity of the target 400. Intangibles are written up by 200, tax rate 20%. What is goodwill?',
          440,
          'DTL = 200 × 20% = 40. Goodwill = 1,000 − (400 + 200 − 40) = 440, not 400 or 600.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same deal. How large is the new deferred tax liability?',
          40,
          'The write-up of 200 has no tax basis, so future book amortisation is not deductible: 200 × 20% = 40.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'The 200 of intangibles are amortised over 10 years, tax rate 20%. By how much does this reduce pro forma net income each year?',
          16,
          '200 / 10 = 20 pre-tax. The DTL unwinds, so book tax falls by 4. Net income −16.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Price 1,200. Book equity 500 includes old goodwill of 100. PP&E is written up by 150, tax rate 25%. What is the new goodwill?',
          687.5,
          'Old goodwill is written off. Net assets = 500 − 100 + 150 − 37.5 (DTL) = 512.5. Goodwill = 1,200 − 512.5 = 687.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'How are M&A advisory and legal fees treated under IFRS 3 and US GAAP?',
          ['Expensed as incurred', 'Added to goodwill', 'Capitalised and amortised over 5 years', 'Deducted from equity'],
          0,
          'Transaction costs are expensed. Debt financing fees are different: they are capitalised against the debt.'
        ),
        mc(
          'How is an earn-out booked at closing if it is classified as a liability?',
          [
            'At fair value at closing; later changes go through the income statement',
            'Only when paid',
            'At the maximum possible amount, never changed',
            'Directly in equity',
          ],
          0,
          'Contingent consideration is part of the price at fair value. Remeasuring a liability earn-out hits profit.'
        ),
        mc(
          'How is goodwill treated after the deal under IFRS?',
          [
            'Not amortised; tested for impairment at least once a year',
            'Amortised over 10 years',
            'Written off at once',
            'Revalued upwards each year',
          ],
          0,
          'IFRS tests goodwill for impairment. Private companies under US GAAP may choose to amortise it over up to 10 years.'
        ),
        num(
          'A buyer pays 800 for 80% of a target. Fair value of net assets 600. What goodwill does the proportionate (partial) method give?',
          320,
          '800 − 80% × 600 = 320. IFRS allows this method; US GAAP requires full goodwill.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same deal, but minority interest is measured at fair value (implied 100% value 1,000). What is full goodwill?',
          400,
          '1,000 − 600 = 400. The extra 80 is goodwill attributed to the minority.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'The price is below the fair value of the net assets acquired. What happens?',
          [
            'After rechecking the values, a bargain purchase gain is booked in profit',
            'Negative goodwill is kept on the balance sheet',
            'The deal is cancelled',
            'The difference is added to equity directly',
          ],
          0,
          'Rare, often in distressed sales. The buyer must first reassess every value before booking a gain.'
        ),
      ]),
      lesson('ib7-l3', 'Deal structure and ownership', [
        num(
          'Offer $30 per target share in acquirer stock trading at $60. What is the exchange ratio?',
          0.5,
          '30 / 60 = 0.5 acquirer shares per target share.',
          { tolerance: 0.001 }
        ),
        num(
          'Target has 40m shares, exchange ratio 0.5, acquirer has 80m shares. What share of the combined company do target holders own in %?',
          20,
          'New shares 20m. 20 / (80 + 20) = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What does a fixed exchange ratio mean for target shareholders?',
          [
            'Their ownership is fixed, but the value they get moves with the acquirer’s price',
            'They get a fixed dollar value',
            'They get cash',
            'Their ownership changes with the share price',
          ],
          0,
          'Fixed ratio = fixed ownership, floating value. Fixed price = fixed value, floating number of shares.'
        ),
        num(
          'Acquirer net income 400, target net income 100. What share of combined earnings does the target contribute in %?',
          20,
          '100 / 500 = 20%. Compare contribution with pro forma ownership to judge fairness.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Stock deal vs asset deal: who usually prefers what?',
          [
            'Sellers prefer a stock deal, buyers an asset deal with a tax step-up',
            'Both prefer an asset deal',
            'Sellers prefer an asset deal, buyers a stock deal',
            'Neither cares',
          ],
          0,
          'An asset deal gives the buyer depreciable tax basis but can mean double tax for the seller.'
        ),
        num(
          'An asset deal gives a tax step-up of 300, deductible over 15 years, tax rate 25%. What is the yearly tax saving?',
          5,
          '300 / 15 = 20 extra deductions per year × 25% = 5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'What is the present value of a tax saving of 5 per year for 15 years at 8%? Round to 1 decimal.',
          42.8,
          'Annuity factor (1 − 1.08⁻¹⁵) / 0.08 = 8.56. PV = 5 × 8.56 = 42.8.',
          { unit: '$', tolerance: 0.1 }
        ),
        num(
          'Pre-tax cost synergies are 40, tax rate 25%. The market values after-tax synergies at 10x. What are they worth?',
          300,
          '40 × 0.75 = 30 after tax × 10 = 300. Subtract integration costs and the chance they do not happen.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'What does a collar in a stock deal do?',
          [
            'Limits how far the value or the exchange ratio can move within a price band',
            'Fixes the closing date',
            'Caps the advisory fees',
            'Prevents other bidders from bidding',
          ],
          0,
          'Collars share the risk of moves in the acquirer’s share price between buyer and seller.'
        ),
        mc(
          'What is a reverse termination fee?',
          [
            'A fee the buyer pays if the deal fails for reasons such as financing or antitrust',
            'A fee the target pays if it takes a better offer',
            'A fee to the advisors at closing',
            'A refund of the purchase price',
          ],
          0,
          'The break fee protects the buyer; the reverse fee protects the seller.'
        ),
      ]),
    ],
  },
  {
    id: 'ib8',
    title: 'LBO modelling',
    description: 'Sources and uses, debt schedules, paper LBOs and value creation',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('ib8-l1', 'Sources, uses and the debt schedule', [
        num(
          'EBITDA 100, purchase at 10x. Fees 30, minimum cash 20. Debt is 5x EBITDA. How much sponsor equity is needed?',
          550,
          'Uses = 1,000 + 30 + 20 = 1,050. Debt 500. Equity = 550.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'EBITDA 100, cash interest 40, capex 20, cash taxes 15, increase in working capital 5. How much cash is free to repay debt?',
          20,
          '100 − 40 − 20 − 15 − 5 = 20.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'EBITDA 120, D&A 20, interest 30, tax rate 25%. What are the taxes?',
          17.5,
          'Pre-tax income = 120 − 20 − 30 = 70. Tax = 17.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Debt falls from 500 to 450 and EBITDA rises from 100 to 110. What is leverage now? Round to 2 decimals.',
          4.09,
          '450 / 110 = 4.09x, down from 5.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'A PIK note of 100 accrues 12% a year for 3 years. What is owed at the end? Round to 2 decimals.',
          140.49,
          'Interest is added to principal: 100 × 1.12³ = 140.49.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'What is a cash sweep?',
          [
            'Excess cash automatically repays prepayable debt, usually the term loan',
            'Moving cash to a holding company',
            'Paying a dividend each year',
            'A bank fee on cash balances',
          ],
          0,
          'Sweeps speed up deleveraging and lower interest costs.'
        ),
        mc(
          'Why is an LBO model often circular?',
          [
            'Interest depends on average debt, which depends on cash left after interest',
            'Because of the exit multiple',
            'Because taxes are fixed',
            'Because the purchase price depends on the IRR',
          ],
          0,
          'Use beginning balances or turn on iterative calculation, and add a circuit breaker.'
        ),
        num(
          'Financing fees are 2% on 500 of debt, amortised over 5 years. What is the yearly non-cash amortisation?',
          2,
          'Fees 10, over 5 years = 2 per year.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'EBITDA 110 and cash interest 40. What is interest coverage?',
          2.75,
          '110 / 40 = 2.75x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        order(
          'Put the steps of an LBO model in order',
          [
            'Set purchase price and sources and uses',
            'Project the income statement and free cash flow',
            'Build the debt schedule with repayments and interest',
            'Calculate exit value and exit equity',
            'Calculate MOIC and IRR',
          ],
          'Entry, operations, debt, exit, returns.'
        ),
      ]),
      lesson('ib8-l2', 'Paper LBO under time pressure', [
        num(
          'EBITDA 100, entry at 10x, 50% debt. How much equity goes in?',
          500,
          'EV 1,000, debt 500, equity 500.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'EBITDA 100 grows 5% a year. What is year 5 EBITDA? Round to 2 decimals.',
          127.63,
          '100 × 1.05⁵ = 127.63.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Exit at 10x on EBITDA of 127.63. Debt of 500 was paid down by 200. What is exit equity? Round to 1 decimal.',
          976.3,
          'Exit EV 1,276.3 − net debt 300 = 976.3.',
          { unit: '$', tolerance: 0.1 }
        ),
        num(
          'Equity in 500, equity out 976.3 after 5 years. What is the MOIC? Round to 2 decimals.',
          1.95,
          '976.3 / 500 = 1.95x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Same case: 1.95x over 5 years with no interim cash flows. What is the IRR? Round to 1 decimal.',
          14.3,
          'IRR = 1.9526^(1/5) − 1 = 14.3%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Equity value grew by 476.3: 276.3 from EBITDA growth and 200 from debt paydown. What share came from EBITDA growth in %? Round to the nearest whole number.',
          58,
          '276.3 / 476.3 = 58%. The rest, 42%, came from deleveraging. The multiple added nothing.',
          { unit: '%', tolerance: 0.5 }
        ),
        num(
          'Same case but exit at 11x instead of 10x. What is the MOIC? Round to 2 decimals.',
          2.21,
          'Exit EV 1,403.9 − 300 = 1,103.9. MOIC 1,103.9 / 500 = 2.21x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Roughly what IRR is a 3.0x return over 5 years?',
          ['About 25%', 'About 15%', 'About 35%', 'About 60%'],
          0,
          '3^(1/5) − 1 = 24.6%. Useful anchors: 2x in 5 years ≈ 15%, 2x in 3 years ≈ 26%.'
        ),
        num(
          'Equity in 500. A dividend recap pays 200 at the end of year 2, and exit equity is 800 at year 5. What is the IRR? Round to 1 decimal.',
          17.6,
          'Solve −500 + 200 / (1 + r)² + 800 / (1 + r)⁵ = 0, r ≈ 17.6%. The MOIC is 2.0x, but the early cash lifts the IRR above the 14.9% of a plain 2x.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'In a paper LBO, which mistake gives the wrong return?',
          [
            'Using exit enterprise value instead of exit equity value',
            'Subtracting debt at exit',
            'Using the entry equity as the investment',
            'Growing EBITDA before applying the multiple',
          ],
          0,
          'Returns go to equity holders. Subtract the remaining net debt from exit EV first.'
        ),
      ]),
      lesson('ib8-l3', 'Value creation and risk', [
        num(
          'A platform with EBITDA 20 is bought at 10x. Three add-ons with EBITDA 5 each are bought at 6x. Everything is sold at 10x on EBITDA 35. How much value comes only from multiple arbitrage?',
          60,
          'Cost 200 + 90 = 290. Exit 350. Gain 60 without any organic growth.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Which return lever is least in the sponsor’s control?',
          ['Multiple expansion', 'Cost cuts', 'Debt paydown', 'Pricing'],
          0,
          'The exit multiple depends on the market at exit. Good cases do not rely on it.'
        ),
        num(
          'A sponsor needs 1,000 of equity at exit in 5 years and targets a 20% IRR. What is the most equity it can invest today? Round to 1 decimal.',
          401.9,
          '1,000 / 1.2⁵ = 401.9.',
          { unit: '$', tolerance: 0.1 }
        ),
        num(
          'Same case: 400 of debt is available at entry. What is the maximum enterprise value the sponsor can pay? Round to 1 decimal.',
          801.9,
          'Max equity 401.9 + debt 400 = 801.9. Working backwards from the target IRR is how bids are set.',
          { unit: '$', tolerance: 0.1 }
        ),
        num(
          'A covenant caps net leverage at 6.0x. Net debt is 540 and EBITDA is 100. By how much in % can EBITDA fall before a breach?',
          10,
          'Breach at EBITDA 540 / 6 = 90, a 10% fall.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What does a cov-lite term loan lack?',
          ['Maintenance covenants tested every quarter', 'Any interest payment', 'Security over assets', 'A maturity date'],
          0,
          'Cov-lite loans only have incurrence covenants, tested when the company takes an action such as new debt.'
        ),
        num(
          'Management owns 10% of the equity and the sponsor 90%. Exit equity 1,000, sponsor invested 500. What is the sponsor’s MOIC?',
          1.8,
          '90% × 1,000 = 900. 900 / 500 = 1.8x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Floating rate debt of 500. The base rate rises by 100 bp. How much does yearly pre-tax interest rise?',
          5,
          '500 × 1% = 5.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'How can a sponsor protect the deal from rising rates?',
          [
            'Swap floating rate debt into fixed with an interest rate swap',
            'Issue more floating rate debt',
            'Pay a dividend',
            'Raise the exit multiple',
          ],
          0,
          'Lenders often require hedging a share of floating rate debt.'
        ),
        match(
          'Match each value creation lever to an example',
          [
            ['EBITDA growth', 'Price increases and new markets'],
            ['Deleveraging', 'Free cash flow repays the term loan'],
            ['Multiple expansion', 'Selling a larger, better business at a higher multiple'],
            ['Buy-and-build', 'Buying small add-ons at lower multiples'],
          ],
          'Strong cases rest on growth and cash flow, not on the market paying more at exit.'
        ),
      ]),
    ],
  },
  {
    id: 'ib9',
    title: 'Leveraged finance and restructuring',
    description: 'Credit metrics, debt instruments, recoveries and liability management',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('ib9-l1', 'Credit analysis and debt instruments', [
        num(
          'Debt 600, EBITDA 120. What is total leverage?',
          5,
          '600 / 120 = 5.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Same company with cash of 60. What is net leverage?',
          4.5,
          '(600 − 60) / 120 = 4.5x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'EBITDA 120, capex 30, interest 36. What is (EBITDA − capex) / interest?',
          2.5,
          '90 / 36 = 2.5x. Capex-adjusted coverage is stricter than EBITDA coverage.',
          { unit: 'x', tolerance: 0.01 }
        ),
        match(
          'Match each instrument to its typical features',
          [
            ['Term loan B', 'Floating rate, about 1% yearly amortisation, institutional lenders'],
            ['High-yield bond', 'Fixed coupon, non-call period, incurrence covenants'],
            ['Revolver', 'Drawn and repaid as needed, often a springing covenant'],
            ['Mezzanine', 'Subordinated, high coupon, often PIK and warrants'],
          ],
          'Seniority, pricing and covenants differ along the capital structure.'
        ),
        num(
          'A loan pays a spread of 400 bp and is issued at 98. Assume a 4-year life. Using the quick rule (discount spread over the life), what is the spread to maturity in bp?',
          450,
          'OID of 2 points over 4 years adds about 50 bp a year: 400 + 50 = 450 bp.',
          { unit: 'bp', tolerance: 5 }
        ),
        num(
          'A 5-year bond pays a 6% annual coupon. The yield is 8%. What is its price per 100 of face? Round to 2 decimals.',
          92.01,
          'Sum of coupons 6 / 1.08ᵗ for t = 1 to 5 plus 100 / 1.08⁵ = 92.01. Yield above coupon means a discount.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why do high-yield bonds have a call schedule?',
          [
            'Call protection: the issuer can refinance only after a non-call period and by paying a premium',
            'To force investors to sell',
            'To raise the coupon each year',
            'Because they are secured',
          ],
          0,
          'Investors are protected from early refinancing when rates or credit improve.'
        ),
        num(
          'Credit triangle: hazard rate 2% a year, recovery 40%. What is the approximate credit spread in bp?',
          120,
          's ≈ λ × (1 − R) = 2% × 60% = 1.2% = 120 bp.',
          { unit: 'bp', tolerance: 0.5 }
        ),
        num(
          'With a constant hazard rate of 2% a year, what is the probability of default within 5 years in %? Round to 1 decimal.',
          9.5,
          'Survival = e^(−0.02 × 5) = 0.905. Default probability = 9.5%.',
          { unit: '%', tolerance: 0.1 }
        ),
        order(
          'Put the claims in order of priority, most senior first',
          ['DIP financing', 'Senior secured debt', 'Senior unsecured debt', 'Subordinated debt', 'Preferred equity', 'Common equity'],
          'Value flows down the structure. Each class is paid in full before the next gets anything, unless it agrees otherwise.'
        ),
      ]),
      lesson('ib9-l2', 'Restructuring', [
        num(
          'Enterprise value 800. Senior secured debt 500, senior unsecured 400, subordinated 200. What do unsecured holders recover in %?',
          75,
          'Secured get 500 in full. 300 is left for 400 of unsecured: 75%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same case. What do subordinated holders recover in %?',
          0,
          'Nothing is left after the unsecured class.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Same case. Which is the fulcrum security?',
          ['Senior unsecured debt', 'Senior secured debt', 'Subordinated debt', 'Common equity'],
          0,
          'The fulcrum is the most senior class not paid in full. It usually gets the new equity.'
        ),
        mc(
          'What does the automatic stay in a US Chapter 11 case do?',
          [
            'It stops creditors from enforcing claims once the case is filed',
            'It cancels all debt',
            'It forces a sale of the company',
            'It removes management',
          ],
          0,
          'The stay gives the debtor room to reorganise.'
        ),
        mc(
          'In Chapter 11, when has a class of creditors accepted a plan?',
          [
            'More than half by number and at least two thirds by amount of those voting',
            'All creditors in the class',
            'Simple majority by amount',
            'Three quarters by number only',
          ],
          0,
          'Both tests apply to the claims that actually vote.'
        ),
        mc(
          'What does the absolute priority rule require in a cramdown?',
          [
            'A junior class gets nothing unless a dissenting senior class is paid in full',
            'All classes get the same recovery',
            'Equity always keeps 10%',
            'Secured lenders vote last',
          ],
          0,
          'It protects senior creditors when a plan is forced on them.'
        ),
        mc(
          'What is DIP financing?',
          [
            'New money lent to the company during the case, with super-priority',
            'Debt that is written off',
            'A loan to the shareholders',
            'An insurance payout',
          ],
          0,
          'DIP lenders rank ahead of existing claims, which is why they lend into a bankruptcy.'
        ),
        num(
          'In a UK scheme of arrangement, what share of value voting in each class must approve, in %?',
          75,
          'At least 75% by value, plus a majority by number, in each class.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Serta, US Court of Appeals for the Fifth Circuit, 31 December 2024. What did the court decide on the 2020 uptier?',
          [
            'The non-pro-rata uptier was not an "open market purchase"',
            'All uptiers are always allowed',
            'The excluded lenders had no claim',
            'Serta had to be liquidated',
          ],
          0,
          'The decision limits non-pro-rata uptiers that rely on the open market purchase exception. Liability management deals now focus more on equal treatment. Recheck later rulings before each release.'
        ),
        mc(
          'What is a drop-down transaction in liability management?',
          [
            'Moving valuable assets into a subsidiary outside the lenders’ collateral to raise new debt',
            'Lowering the interest rate on all debt',
            'Repaying the revolver early',
            'Converting debt to equity',
          ],
          0,
          'The J.Crew deal moved intellectual property to an unrestricted subsidiary. Lenders now add blockers against it.'
        ),
      ]),
      lesson('ib9-l3', 'Distressed math', [
        num(
          'The reorganised company is worth 700. Senior secured debt of 500 is reinstated. Unsecured claims of 400 receive all the new equity. What is their recovery in %?',
          50,
          'Equity = 700 − 500 = 200. 200 / 400 = 50%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'You buy a distressed bond at 40. You expect a recovery of 55 in one year. What is your return in %?',
          37.5,
          '55 / 40 − 1 = 37.5%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Recovery is 70 with 60% probability and 30 with 40% probability. What is the expected recovery?',
          54,
          '0.6 × 70 + 0.4 × 30 = 54.',
          { tolerance: 0.01 }
        ),
        num(
          'A company buys back 100 of its bonds at 60. What pre-tax gain on extinguishment does it book?',
          40,
          'Debt falls by 100 for 60 of cash. The gain of 40 may be taxable as cancellation of debt income.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'What is an amend-and-extend?',
          [
            'Lenders push out maturities, usually for a higher spread or fees',
            'The company files for bankruptcy',
            'The company issues new equity',
            'Lenders cut the principal',
          ],
          0,
          'A common way to avoid a maturity wall without a full restructuring.'
        ),
        num(
          'Holders swap 100 of 8% notes for 70 of new 10% secured notes. How much yearly interest does the company save?',
          1,
          'Old interest 8, new interest 7. Saving 1, plus 30 less principal.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Chapter 7 vs Chapter 11?',
          [
            'Chapter 7 liquidates; Chapter 11 reorganises with the debtor in possession',
            'Both are liquidations',
            'Chapter 11 is only for individuals',
            'Chapter 7 keeps management in charge',
          ],
          0,
          'Most large companies file Chapter 11 to keep the going concern value.'
        ),
        num(
          'Liquidation: receivables 100 recover 80%, inventory 200 recovers 50%, PP&E 300 recovers 40%. What is the liquidation value?',
          300,
          '80 + 100 + 120 = 300.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'What is a credit bid?',
          [
            'A secured lender bids with its claim instead of cash in an asset sale',
            'A bid financed with a credit card',
            'A bid by a credit rating agency',
            'A bid below the reserve price',
          ],
          0,
          'It lets secured lenders take the assets if other bids are too low.'
        ),
        num(
          'EBITDA 100 and floating debt 1,000 at 5%. The rate rises by 200 bp. What is interest coverage now? Round to 2 decimals.',
          1.43,
          'Interest goes from 50 to 70. Coverage falls from 2.0x to 100 / 70 = 1.43x.',
          { unit: 'x', tolerance: 0.01 }
        ),
      ]),
    ],
  },
  {
    id: 'ib10',
    title: 'Banks and sector valuation',
    description: 'Valuing banks, capital rules, sector metrics and interview cases',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('ib10-l1', 'Valuing banks', [
        num(
          'ROTE 15%, cost of equity 10%, long-run growth 4%. What is the justified price / tangible book? Round to 2 decimals.',
          1.83,
          'P/TBV = (ROTE − g) / (COE − g) = 11 / 6 = 1.83x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'ROE 8%, cost of equity 10%, growth 3%. What is the justified price / book? Round to 2 decimals.',
          0.71,
          '(8 − 3) / (10 − 3) = 0.71x. A bank that earns below its cost of equity trades below book.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Why is EV / EBITDA not used for banks?',
          [
            'Debt and deposits are the raw material of a bank, so interest is an operating cost',
            'Banks have no EBITDA',
            'Banks have no debt',
            'Regulators forbid it',
          ],
          0,
          'Value banks on equity: P/E, P/TBV vs ROTE, and dividend discount models.'
        ),
        num(
          'CET1 capital 60, risk-weighted assets 500. What is the CET1 ratio?',
          12,
          '60 / 500 = 12%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Basel III minimum CET1 is 4.5% plus the capital conservation buffer of 2.5%. What is the total before other buffers?',
          7,
          '4.5% + 2.5% = 7.0%. G-SIB and countercyclical buffers come on top.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'RWA 500, the bank targets a CET1 ratio of 13% and holds 70 of CET1. How much excess capital does it have?',
          5,
          'Needed 13% × 500 = 65. Excess 70 − 65 = 5, which could fund buybacks.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Tier 1 capital 50, leverage exposure 1,500. What is the leverage ratio? Round to 2 decimals.',
          3.33,
          '50 / 1,500 = 3.33%. The Basel minimum is 3%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Under Basel III final, internally modelled RWAs may not fall below what share of standardised RWAs (output floor), in %?',
          72.5,
          'The output floor is 72.5%, phased in over several years depending on the country.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Next year’s dividend is 2, cost of equity 10%, growth 4%. What is the share worth (dividend discount model)? Round to 2 decimals.',
          33.33,
          '2 / (0.10 − 0.04) = 33.33.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'What limits how much a bank can pay out in dividends?',
          ['Its capital requirements', 'Its EBITDA', 'Its working capital', 'Its share count'],
          0,
          'Growth in risk-weighted assets must be funded with retained capital first.'
        ),
      ]),
      lesson('ib10-l2', 'Sector metrics', [
        num(
          'A SaaS company grows 25% with a 12% free cash flow margin. What is its Rule of 40 score?',
          37,
          '25 + 12 = 37, just below 40.',
          { tolerance: 0.01 }
        ),
        num(
          'Starting ARR 100. Expansion 20, churn 8, downgrades 2. What is net revenue retention in %?',
          110,
          '(100 + 20 − 8 − 2) / 100 = 110%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'EV 1,200, ARR 150. What is EV / ARR?',
          8,
          '1,200 / 150 = 8.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'A property has net operating income of 50 and the market cap rate is 5%. What is it worth?',
          1000,
          'Value = NOI / cap rate = 50 / 0.05 = 1,000.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'A REIT has net income 40, real estate depreciation 30 and a gain on a property sale of 10. What is FFO?',
          60,
          'FFO = 40 + 30 − 10 = 60.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'A drug in phase II: 30% chance to pass phase II, 60% to pass phase III, 90% approval. What is the probability of approval in %?',
          16.2,
          '0.3 × 0.6 × 0.9 = 16.2%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same drug: NPV if launched is 500, probability 16.2%. Development costs have a PV of 40 and are certain. What is the rNPV?',
          41,
          '500 × 0.162 − 40 = 81 − 40 = 41. In practice costs per phase are also probability weighted.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'How should you value a cyclical industrial company?',
          [
            'On mid-cycle earnings, not peak or trough',
            'On peak earnings',
            'On trough earnings',
            'On revenue only',
          ],
          0,
          'A low multiple on peak EBITDA can look cheap and still be expensive.'
        ),
        num(
          'A telecom company: EV 9,000, EBITDA 1,500, capex 600. What is EV / (EBITDA − capex)?',
          10,
          '9,000 / 900 = 10.0x. Heavy capex makes plain EBITDA multiples misleading.',
          { unit: 'x', tolerance: 0.01 }
        ),
        match(
          'Match each sector to its key valuation metric',
          [
            ['Oil and gas producers', 'NAV of reserves'],
            ['Regulated utilities', 'Regulated asset base multiple'],
            ['REITs', 'Price / FFO'],
            ['Banks', 'Price / tangible book vs ROTE'],
          ],
          'Each sector has a metric that fits how it makes money.'
        ),
      ]),
      lesson('ib10-l3', 'Interview cases and judgement', [
        num(
          'EV 1,200. Last twelve months EBITDA 100, next twelve months 120. What is the NTM multiple?',
          10,
          '1,200 / 120 = 10.0x, versus 12.0x LTM. Always compare like with like.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Fiscal year ends in March. EBITDA is 100 for FY to March 2026 and 140 for FY to March 2027. What is calendar 2026 EBITDA?',
          130,
          'Calendar 2026 = 3 months of FY26 + 9 months of FY27 = 0.25 × 100 + 0.75 × 140 = 130.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'A target’s shares jumped 25% on takeover rumours before the offer. What should the premium be measured from?',
          ['The unaffected price before the rumours', 'The price the day before the offer', 'The 52-week high', 'The IPO price'],
          0,
          'Rumours already price in part of the premium, so the unaffected date matters.'
        ),
        num(
          'Offer EV 1,500, target EBITDA 125. What multiple is paid?',
          12,
          '1,500 / 125 = 12.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Sum of the parts: segment A EBITDA 80 at 10x, segment B EBITDA 40 at 6x, and head office costs of 10 a year valued at 8x. What is the EV?',
          960,
          '800 + 240 − 80 = 960. Central costs are a negative part.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'The sum of the parts is clearly above the market value of a group. What does that suggest?',
          [
            'A conglomerate discount, which could support a spin-off',
            'The model must be wrong',
            'The group should buy more businesses',
            'Nothing',
          ],
          0,
          'Activists often push for separations when the discount is large.'
        ),
        mc(
          'Peers trade at 12x NTM EBITDA and the target at 9x. What do you test first?',
          [
            'Whether lower growth, margins or higher risk explain the gap',
            'Buy immediately, it is cheap',
            'Apply 12x to the target',
            'Drop the peers with high multiples',
          ],
          0,
          'A low multiple is cheap only if the business is as good as the peers.'
        ),
        mc(
          'What does a fairness opinion say?',
          [
            'That the price is fair, from a financial point of view, to the shareholders',
            'That the deal is legal',
            'That the target’s accounts are correct',
            'That the deal will create synergies',
          ],
          0,
          'Boards use it to support their decision. It is not a valuation guarantee.'
        ),
        order(
          'Put the IPO process in order',
          [
            'Select the banks',
            'Due diligence and draft prospectus',
            'Early-look meetings with investors',
            'Roadshow and bookbuilding',
            'Pricing and allocation',
            'First trading day and stabilisation',
          ],
          'The greenshoe is used in the stabilisation phase.'
        ),
        mc(
          'What does a football field chart show?',
          [
            'Valuation ranges from each method side by side',
            'The deal timeline',
            'The org chart of the deal team',
            'Revenue by region',
          ],
          0,
          'Comps, precedents, DCF and LBO ranges are compared with the offer price.'
        ),
      ]),
    ],
  },
];
