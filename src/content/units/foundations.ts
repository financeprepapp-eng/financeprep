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
        match(
          'Match each term to its meaning',
          [
            ['Present value (PV)', 'What a future cash flow is worth today'],
            ['Future value (FV)', 'What money today grows to later'],
            ['Discount rate', 'The return you require for waiting'],
            ['Annuity', 'Equal payments at regular intervals'],
          ],
          'PV and FV are linked by the discount rate: FV = PV × (1 + r)ⁿ.'
        ),
        num(
          'You will receive $121 in 2 years. With a 10% discount rate, what is it worth today?',
          100,
          'PV = 121 / 1.10² = 121 / 1.21 = 100.',
          { unit: '$' }
        ),
        order(
          'Put the steps to find the present value of one future cash flow in order',
          ['Find the future cash flow', 'Choose the discount rate', 'Compute (1 + r) to the power of the years', 'Divide the cash flow by that factor'],
          'PV = CF / (1 + r)ⁿ. Same steps for every cash flow in a DCF.'
        ),
        mc(
          'Which is worth the most today at a 10% discount rate?',
          ['$100 today', '$105 in 1 year', '$115 in 2 years', '$120 in 3 years'],
          0,
          '$105 / 1.10 ≈ 95.5. $115 / 1.21 ≈ 95.0. $120 / 1.331 ≈ 90.2. Only $100 today keeps its full value.'
        ),
        num(
          'You get $100 at the end of each of the next 2 years. With a 10% discount rate, what is the total present value?',
          173.55,
          '100 / 1.10 + 100 / 1.21 ≈ 90.91 + 82.64 = 173.55.',
          { unit: '$', tolerance: 0.1 }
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
        num(
          'You invest $2,000 at 5% per year, compounded yearly. What is it worth after 2 years?',
          2205,
          '2,000 × 1.05² = 2,000 × 1.1025 = 2,205.',
          { unit: '$' }
        ),
        num(
          'Rule of 72: your money doubles in 6 years. What annual rate does that imply?',
          12,
          '72 / 6 = 12% per year.',
          { unit: '%', tolerance: 0.5 }
        ),
        mc(
          'Same 10% annual rate. Which compounding gives the most money after 1 year?',
          ['Daily', 'Monthly', 'Quarterly', 'Yearly'],
          0,
          'The more often interest is added, the sooner it starts earning interest itself. Daily beats monthly, quarterly and yearly.'
        ),
        order(
          'Put these in order from lowest to highest value after 10 years for $100 at 6%',
          ['Simple interest', 'Compounded yearly', 'Compounded monthly', 'Compounded continuously'],
          'Simple interest never compounds. After that, more frequent compounding always ends higher, with continuous compounding as the limit.'
        ),
        mc(
          'What does an annual percentage rate (APR) of 12% with monthly payments mean?',
          ['1% interest per month', '12% interest per month', 'An effective rate of exactly 12%', 'No interest in the first year'],
          0,
          'APR is the per-period rate times the number of periods: 12% / 12 = 1% per month. The effective annual rate is higher, about 12.68%.'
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
        match(
          'Match each return measure to its meaning',
          [
            ['Total return', 'Price change plus income, over the whole period'],
            ['Annualized return', 'The constant yearly rate that gives the same result'],
            ['Real return', 'Return after inflation'],
            ['Dividend yield', 'Yearly dividend divided by the share price'],
          ],
          'Always ask: over what period, before or after inflation, and does it include income?'
        ),
        num(
          'A stock trades at $40 and pays a $2 yearly dividend. What is the dividend yield?',
          5,
          'Dividend yield = 2 / 40 = 5%.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'Returns over 2 years: +100%, then −50%. What is the average yearly (arithmetic) return, and what really happened?',
          ['Average +25%, but you ended where you started', 'Average +25%, and you made 25% per year', 'Average 0%, and you lost money', 'Average +50%, and you doubled'],
          0,
          'Arithmetic average = (100 − 50) / 2 = 25%. But 1 × 2 × 0.5 = 1, so the geometric (real) return is 0%.'
        ),
        num(
          'An investment grows from $100 to $133.10 over 3 years. What is the annualized return?',
          10,
          '(133.10 / 100)^(1/3) − 1 = 1.10 − 1 = 10% per year.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Which return should you use to compare investments held for different lengths of time?',
          ['Annualized return', 'Total return', 'Best single-year return', 'Arithmetic sum of yearly returns'],
          0,
          'Annualizing puts every investment on a per-year basis, so a 3-year and a 5-year result can be compared fairly.'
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
        num(
          'A company has $800 of assets and $350 of equity. What are its liabilities?',
          450,
          'Liabilities = Assets − Equity = 800 − 350 = 450.',
          { unit: '$' }
        ),
        mc(
          'Which statement is a snapshot at one point in time?',
          ['Balance sheet', 'Income statement', 'Cash flow statement', 'All three'],
          0,
          'The balance sheet shows what the company has and owes on one date. The other two measure a period, like a quarter or a year.'
        ),
        match(
          'Match each item to the statement where it appears',
          [
            ['Revenue', 'Income statement'],
            ['Accounts payable', 'Balance sheet'],
            ['Capital expenditures', 'Cash flow statement'],
          ],
          'Revenue is earned over a period. Payables are owed at a point in time. Capex is a cash outflow from investing.'
        ),
        mc(
          'A company borrows $100 in cash from a bank. How does the balance sheet change?',
          ['Cash +100 and debt +100', 'Cash +100 and equity +100', 'Cash +100 only', 'Debt +100 and equity −100'],
          0,
          'Both sides grow by 100: an asset (cash) and a liability (debt). The balance sheet still balances.'
        ),
        order(
          'Put the three sections of the cash flow statement in their usual order',
          ['Cash flow from operations', 'Cash flow from investing', 'Cash flow from financing'],
          'Operations first, then investing (capex, acquisitions), then financing (debt, equity, dividends).'
        ),
        mc(
          'Which of these is a liability?',
          ['Accounts payable', 'Inventory', 'Accounts receivable', 'Cash'],
          0,
          'Payables are money the company owes suppliers. Inventory, receivables and cash are assets.'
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
        num(
          'Revenue is $500 and gross profit is $200. What is COGS?',
          300,
          'COGS = Revenue − Gross profit = 500 − 200 = 300.',
          { unit: '$' }
        ),
        num(
          'EBIT $100 and D&A $30. What is EBITDA?',
          130,
          'EBITDA = EBIT + D&A = 100 + 30 = 130.',
          { unit: '$' }
        ),
        match(
          'Match each margin to its formula',
          [
            ['Gross margin', 'Gross profit / Revenue'],
            ['EBIT margin', 'Operating income / Revenue'],
            ['Net margin', 'Net income / Revenue'],
          ],
          'Margins show how much of each dollar of revenue is left at each level of the income statement.'
        ),
        mc(
          'Which expense sits below EBIT on the income statement?',
          ['Interest expense', 'Cost of goods sold', 'Salaries of the sales team', 'Rent'],
          0,
          'EBIT is before interest and taxes. Interest is a financing cost, so it comes after operating income.'
        ),
        num(
          'Net income $60 and 20 shares outstanding. What is earnings per share (EPS)?',
          3,
          'EPS = 60 / 20 = 3.',
          { unit: '$' }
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
        num(
          'Net income $50, depreciation $20, and inventory goes up by $10. What is operating cash flow?',
          60,
          'CFO = 50 + 20 − 10 = 60. Depreciation is added back. More inventory ties up cash.',
          { unit: '$' }
        ),
        mc(
          'Accounts payable goes up by $15. What is the effect on operating cash flow?',
          ['It rises by $15', 'It falls by $15', 'No effect', 'It rises by $15 × tax rate'],
          0,
          'The company received goods or services but has not paid yet, so it keeps the cash for now.'
        ),
        order(
          'A company pays a $10 dividend. Put the effects in the order you would walk through them in an interview',
          ['Income statement: no change', 'Cash flow statement: financing outflow of 10', 'Balance sheet: cash −10', 'Balance sheet: retained earnings −10'],
          'Dividends are not an expense. They leave as financing cash flow and reduce both cash and retained earnings.'
        ),
        match(
          'Match each event to the section of the cash flow statement',
          [
            ['Buying a machine', 'Investing'],
            ['Paying back a loan', 'Financing'],
            ['Collecting cash from customers', 'Operating'],
          ],
          'Operating is the day-to-day business, investing is long-term assets, financing is debt and equity.'
        ),
        num(
          'Beginning cash $100. CFO +40, CFI −30, CFF −5. What is ending cash?',
          105,
          'Ending cash = 100 + 40 − 30 − 5 = 105. This number goes to the balance sheet.',
          { unit: '$' }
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
        num(
          'A zero-coupon bond pays $1,000 in 1 year. The yield is 5%. What is its price today?',
          952.38,
          'Price = 1,000 / 1.05 ≈ 952.38.',
          { unit: '$', tolerance: 0.5 }
        ),
        mc(
          'A bond’s coupon rate is higher than the market yield. How does it trade?',
          ['Above face value (premium)', 'Below face value (discount)', 'Exactly at face value', 'It cannot trade'],
          0,
          'Its coupons pay more than new bonds, so investors pay more than face value for it.'
        ),
        order(
          'Put these claims in order of who is paid first in a bankruptcy',
          ['Senior secured debt', 'Senior unsecured debt', 'Subordinated debt', 'Preferred equity', 'Common equity'],
          'Secured lenders have collateral, then unsecured, then subordinated. Equity is last, preferred before common.'
        ),
        match(
          'Match each bond term to its meaning',
          [
            ['Face value', 'The amount repaid at maturity'],
            ['Maturity', 'The date the bond is repaid'],
            ['Yield', 'The return you earn if you buy at today’s price'],
            ['Credit rating', 'An opinion on the issuer’s ability to repay'],
          ],
          'Price, coupon and yield are linked. If you know two, you can find the third.'
        ),
        num(
          'You buy 10 shares at $30 and they pay a $1.50 dividend per share. How much dividend cash do you get?',
          15,
          '10 × 1.50 = 15.',
          { unit: '$' }
        ),
        mc(
          'Why do riskier companies pay higher yields on their bonds?',
          ['Lenders want extra return for the higher chance of default', 'They have more cash', 'Regulators require it', 'Their shares pay no dividends'],
          0,
          'The extra yield over a safe government bond is the credit spread. It pays lenders for default risk.'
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
        mc(
          'What is a limit order?',
          ['An order to trade only at a set price or better', 'An order to trade right away at any price', 'An order that can never be cancelled', 'An order only banks can use'],
          0,
          'A limit order controls the price but may not fill. A market order fills right away but the price is not guaranteed.'
        ),
        order(
          'Put the steps of an IPO in a typical order',
          ['Hire the underwriting banks', 'File the prospectus with the regulator', 'Run the roadshow with investors', 'Set the price and allocate shares', 'First day of trading'],
          'The banks draft the prospectus, market the deal on the roadshow, build a book of orders and then price it.'
        ),
        num(
          'Market cap $500m, debt $200m and cash $50m. What is enterprise value in $ millions?',
          650,
          'EV = 500 + 200 − 50 = 650.',
          { unit: '$m' }
        ),
        mc(
          'Which usually has the widest bid-ask spread?',
          ['A small, rarely traded stock', 'A large-cap stock', 'A major currency pair', 'A US Treasury bond'],
          0,
          'Spreads are wide when there are few traders. Market makers want more pay for the risk of holding an illiquid asset.'
        ),
        match(
          'Match each market participant to its role',
          [
            ['Broker', 'Executes orders for clients'],
            ['Exchange', 'Runs the venue where trades happen'],
            ['Clearing house', 'Stands between buyer and seller to settle trades'],
          ],
          'Clearing houses reduce the risk that one side fails to pay or deliver.'
        ),
        num(
          'You buy 100 shares at the ask of $10.05 and sell them right away at the bid of $10.00. How much do you lose?',
          5,
          '100 × (10.05 − 10.00) = 5. Crossing the spread costs money.',
          { unit: '$', tolerance: 0.01 }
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
        num(
          'You hold a put with a $50 strike. At expiry the stock is $42. What is the payoff per share?',
          8,
          'Put payoff = max(K − S, 0) = max(50 − 42, 0) = 8.',
          { unit: '$' }
        ),
        num(
          'You paid $3 for a call with a $100 strike. At expiry the stock is $108. What is your profit per share?',
          5,
          'Payoff = 108 − 100 = 8. Profit = 8 − 3 = 5.',
          { unit: '$' }
        ),
        mc(
          'An investor owns a stock and fears a fall. Which trade protects them?',
          ['Buy a put', 'Buy a call', 'Sell a put', 'Buy more of the stock'],
          0,
          'A put gains as the stock falls, which offsets the loss on the shares. This is a protective put.'
        ),
        match(
          'Match each term to its meaning',
          [
            ['Strike price', 'The price at which an option can be exercised'],
            ['Premium', 'The price paid for an option'],
            ['Expiry', 'The last day an option can be used'],
          ],
          'The buyer pays the premium for the right. The seller keeps it and takes the obligation.'
        ),
        order(
          'Order these portfolios from most to least company-specific risk',
          ['One stock', 'Five stocks in one industry', '30 stocks across industries', 'A global index fund'],
          'More holdings across more industries and countries average out more company-specific news.'
        ),
        mc(
          'What is the main difference between a futures contract and an option?',
          ['Futures oblige both sides to trade, an option gives the buyer a choice', 'Options always cost more', 'Futures are only for stocks', 'There is no difference'],
          0,
          'With futures, both sides must trade at expiry. The option buyer can walk away and lose only the premium.'
        ),
      ]),
    ],
  },
];
