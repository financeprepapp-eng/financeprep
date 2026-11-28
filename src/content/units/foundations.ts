import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const FOUNDATION_UNITS: Unit[] = [
  {
    id: 'f1',
    title: 'Finance basics',
    description: 'Time value of money, interest and returns',
    draft: true,
    lessons: [
      lesson('f1-l1', 'Time value of money', [
        mc(
          'Why is $100 today worth more than $100 in one year?',
          ['It can be invested and earn a return', 'Banks charge fees', 'Prices always fall', 'It is not worth more'],
          0,
          'Money today can be invested to earn interest, so it grows to more than $100 by next year.'
        ),
        num('You invest $1,000 at 10% per year. What is it worth after 1 year?', 1100, 'FV = 1,000 × 1.10 = 1,100.', { unit: '$' }),
        num(
          'Same $1,000 at 10%, compounded yearly. What is it worth after 2 years?',
          1210,
          'FV = 1,000 × 1.10² = 1,210. The second year also earns interest on the first year’s $100.',
          { unit: '$' }
        ),
        num(
          'You will receive $1,100 in one year. With a 10% discount rate, what is it worth today?',
          1000,
          'PV = 1,100 / 1.10 = 1,000. Discounting is compounding in reverse.',
          { unit: '$' }
        ),
        mc(
          'The discount rate goes up. What happens to the present value of a future cash flow?',
          ['It goes down', 'It goes up', 'It stays the same', 'It depends on inflation only'],
          0,
          'PV = CF / (1 + r)ⁿ. A bigger r means a bigger denominator, so a smaller PV.'
        ),
      ]),
      lesson('f1-l2', 'Interest and compounding', [
        num(
          '$1,000 earns 5% simple interest per year. How much interest in total after 3 years?',
          150,
          'Simple interest is paid only on the principal: 1,000 × 5% × 3 = 150.',
          { unit: '$' }
        ),
        mc(
          '$100 at 5% for 3 years. Which ends higher?',
          ['Compound interest', 'Simple interest', 'They are equal', 'Depends on the bank'],
          0,
          'Compound: 100 × 1.05³ ≈ 115.76. Simple: 100 + 3 × 5 = 115. Compounding earns interest on interest.'
        ),
        num(
          'Rule of 72: at 8% per year, about how many years does it take to double your money?',
          9,
          '72 / 8 = 9 years. The exact answer is about 9.0 years, so the rule works well here.',
          { tolerance: 0.5, unit: 'years' }
        ),
        mc(
          'A loan has 12% annual interest, compounded monthly. What is the effective annual rate?',
          ['About 12.68%', 'Exactly 12%', 'About 11.4%', '144%'],
          0,
          'EAR = (1 + 0.12/12)¹² − 1 ≈ 12.68%. More frequent compounding raises the effective rate.'
        ),
        match(
          'Match each term to its meaning',
          [
            ['Principal', 'The amount first invested or borrowed'],
            ['Interest rate', 'The price of money per period'],
            ['Compounding', 'Earning interest on interest'],
            ['Discounting', 'Turning a future value into today’s value'],
          ],
          'These four ideas are the base of every valuation you will ever build.'
        ),
      ]),
      lesson('f1-l3', 'Returns', [
        num(
          'You buy a stock at $50, receive a $1 dividend and sell at $55. What is your total return?',
          12,
          'Total return = (55 − 50 + 1) / 50 = 12%.',
          { unit: '%', tolerance: 0.05 }
        ),
        num(
          'A $100 investment rises 50%, then falls 50%. What is it worth now?',
          75,
          '100 × 1.5 = 150, then 150 × 0.5 = 75. Gains and losses of the same percent do not cancel out.',
          { unit: '$' }
        ),
        mc(
          'A bond pays 6% per year and inflation is 2%. What is the approximate real return?',
          ['About 4%', 'About 8%', 'About 3%', 'About 12%'],
          0,
          'Real ≈ nominal − inflation = 6% − 2% = 4%. Exactly: 1.06 / 1.02 − 1 ≈ 3.92%.'
        ),
        num(
          'An investment returns 21% in total over 2 years. What is the annualized return?',
          10,
          '(1.21)^(1/2) − 1 = 1.10 − 1 = 10% per year.',
          { unit: '%', tolerance: 0.05 }
        ),
        order(
          'Put the steps to compute a stock’s total return in order',
          [
            'Note the purchase price',
            'Add dividends received to the selling price',
            'Subtract the purchase price',
            'Divide by the purchase price',
          ],
          'Total return = (end price + dividends − start price) / start price.'
        ),
      ]),
    ],
  },
  {
    id: 'f2',
    title: 'Accounting and the three statements',
    description: 'Income statement, balance sheet, cash flow statement',
    draft: true,
    lessons: [
      lesson('f2-l1', 'The three statements', [
        match(
          'Match each statement to what it shows',
          [
            ['Income statement', 'Revenue and expenses over a period'],
            ['Balance sheet', 'Assets, liabilities and equity at one point in time'],
            ['Cash flow statement', 'Cash in and out over a period'],
            ['Retained earnings', 'Past profits kept in the business'],
          ],
          'Two statements cover a period (income, cash flow). The balance sheet is a snapshot.'
        ),
        mc(
          'Which equation must always hold on the balance sheet?',
          ['Assets = Liabilities + Equity', 'Assets = Revenue − Expenses', 'Equity = Assets + Liabilities', 'Cash = Net income'],
          0,
          'Everything a company owns is financed either by lenders (liabilities) or owners (equity).'
        ),
        num('A company has $500 of assets and $300 of liabilities. What is its equity?', 200, 'Equity = 500 − 300 = 200.', { unit: '$' }),
        mc(
          'Which item does NOT appear on the income statement?',
          ['Inventory', 'Revenue', 'Interest expense', 'Depreciation'],
          0,
          'Inventory is an asset on the balance sheet. It hits the income statement only as cost of goods sold when sold.'
        ),
      ]),
      lesson('f2-l2', 'The income statement', [
        order(
          'Put the income statement lines in order, top to bottom',
          ['Revenue', 'Gross profit', 'Operating income (EBIT)', 'Pre-tax income', 'Net income'],
          'Revenue − COGS = gross profit. − operating expenses = EBIT. − interest = pre-tax income. − taxes = net income.'
        ),
        num(
          'Revenue $1,000, COGS $600, operating expenses $200. What is EBIT?',
          200,
          'EBIT = 1,000 − 600 − 200 = 200.',
          { unit: '$' }
        ),
        num(
          'EBIT $200, interest $50, tax rate 25%. What is net income?',
          112.5,
          'Pre-tax income = 200 − 50 = 150. Tax = 37.5. Net income = 112.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num('Revenue $1,000 and COGS $600. What is the gross margin?', 40, 'Gross margin = (1,000 − 600) / 1,000 = 40%.', {
          unit: '%',
          tolerance: 0.05,
        }),
        mc(
          'How do you get from EBIT to EBITDA?',
          ['Add back depreciation and amortization', 'Subtract interest', 'Add back taxes', 'Subtract capex'],
          0,
          'EBITDA = EBIT + D&A. It is a rough proxy for operating cash profit before reinvestment.'
        ),
      ]),
      lesson('f2-l3', 'How the statements link', [
        num(
          'Depreciation rises by $10 and the tax rate is 25%. By how much does net income fall?',
          7.5,
          'Pre-tax income falls 10, taxes fall 2.5, so net income falls 10 × (1 − 25%) = 7.5.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Same case: depreciation +$10, tax 25%. By how much does cash go UP?',
          2.5,
          'Net income −7.5, but depreciation is non-cash, so add back +10 on the cash flow statement: cash +2.5 (the tax saving).',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Where does net income flow on the other two statements?',
          [
            'Top of the cash flow statement and into retained earnings',
            'Only into cash on the balance sheet',
            'Into revenue next year',
            'Into liabilities',
          ],
          0,
          'Net income starts cash flow from operations and adds to retained earnings in equity.'
        ),
        mc(
          'A company buys $100 of equipment with cash. What happens?',
          [
            'PP&E +100, cash −100, investing cash flow −100',
            'Net income −100',
            'Liabilities +100',
            'Operating cash flow −100',
          ],
          0,
          'Capex is not an expense when paid. It is an investing outflow and becomes an asset, expensed later through depreciation.'
        ),
        mc(
          'Accounts receivable goes up by $20. What is the effect on operating cash flow?',
          ['It falls by $20', 'It rises by $20', 'No effect', 'It falls by $20 × tax rate'],
          0,
          'Revenue was booked but not yet collected in cash, so operating cash flow is reduced by the increase in receivables.'
        ),
      ]),
    ],
  },
  {
    id: 'f3',
    title: 'Markets and instruments',
    description: 'Stocks, bonds, markets and derivatives',
    draft: true,
    lessons: [
      lesson('f3-l1', 'Stocks and bonds', [
        match(
          'Match each term to its meaning',
          [
            ['Stock', 'A share of ownership in a company'],
            ['Bond', 'A loan to the issuer that pays interest'],
            ['Dividend', 'Cash paid out to shareholders'],
            ['Coupon', 'The periodic interest a bond pays'],
          ],
          'Shareholders own the residual. Bondholders are lenders with a fixed claim.'
        ),
        mc(
          'Interest rates in the market rise. What happens to the price of an existing fixed-rate bond?',
          ['It falls', 'It rises', 'It stays the same', 'It goes to face value'],
          0,
          'New bonds now pay more, so the old bond must be cheaper to offer the same yield. Prices and yields move inversely.'
        ),
        num('A bond has $1,000 face value and a 5% annual coupon. How much does it pay each year?', 50, '1,000 × 5% = 50 per year.', {
          unit: '$',
        }),
        mc(
          'A company goes bankrupt. Who is paid first?',
          ['Bondholders', 'Shareholders', 'Both equally', 'Whoever invested earlier'],
          0,
          'Debt ranks above equity. Shareholders get only what is left after all creditors are paid, often nothing.'
        ),
      ]),
      lesson('f3-l2', 'How markets work', [
        match(
          'Match each term to its meaning',
          [
            ['Primary market', 'Where new securities are first sold'],
            ['Secondary market', 'Where investors trade existing securities'],
            ['IPO', 'A company’s first sale of shares to the public'],
            ['Market maker', 'Quotes a bid and an ask to provide liquidity'],
          ],
          'Banks help companies raise money in the primary market. Exchanges host the secondary market.'
        ),
        num('A stock is quoted 99.95 bid and 100.05 ask. What is the bid-ask spread?', 0.1, 'Spread = 100.05 − 99.95 = 0.10.', {
          unit: '$',
          tolerance: 0.001,
        }),
        mc(
          'How is market capitalization calculated?',
          ['Share price × shares outstanding', 'Revenue × 10', 'Assets − liabilities', 'Net income × dividend'],
          0,
          'Market cap is the market value of all equity.'
        ),
        num(
          'Share price $20, 50 million shares outstanding. What is the market cap in $ millions?',
          1000,
          '20 × 50 million = $1,000 million, or $1 billion.',
          { unit: '$m' }
        ),
      ]),
      lesson('f3-l3', 'Derivatives and diversification', [
        match(
          'Match each instrument to its definition',
          [
            ['Call option', 'The right to buy at a set price'],
            ['Put option', 'The right to sell at a set price'],
            ['Futures contract', 'An obligation to trade at a set price later'],
            ['ETF', 'A fund that trades on an exchange like a stock'],
          ],
          'Options give rights. Futures create obligations for both sides.'
        ),
        num(
          'You hold a call with a $100 strike. At expiry the stock is $115. What is the payoff per share?',
          15,
          'Call payoff = max(S − K, 0) = max(115 − 100, 0) = 15.',
          { unit: '$' }
        ),
        mc(
          'When does a short seller make money?',
          ['When the price falls', 'When the price rises', 'When dividends rise', 'Never, it is only a hedge'],
          0,
          'A short seller sells borrowed shares now and buys them back later. A lower buy-back price is profit.'
        ),
        mc(
          'Which risk can diversification remove?',
          ['Company-specific risk', 'Market-wide risk', 'Interest rate risk for all bonds', 'All risk'],
          0,
          'Holding many stocks averages out firm-specific news. Market (systematic) risk remains.'
        ),
      ]),
    ],
  },
];
