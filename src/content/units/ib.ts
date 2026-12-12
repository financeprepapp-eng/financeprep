import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const IB_UNITS: Unit[] = [
  {
    id: 'ib1',
    title: 'Valuation',
    description: 'Enterprise value, multiples and DCF',
    level: 'basic',
    draft: true,
    lessons: [
      lesson('ib1-l1', 'Enterprise value vs equity value', [
        mc(
          'Which bridge from equity value to enterprise value is right?',
          ['EV = Equity value + Debt − Cash', 'EV = Equity value − Debt + Cash', 'EV = Equity value + Cash', 'EV = Assets − Liabilities'],
          0,
          'EV is the value of the whole business to all capital providers. Add debt (plus preferred and minority interest), subtract cash.'
        ),
        num('Equity value $800, debt $300, cash $100. What is enterprise value?', 1000, 'EV = 800 + 300 − 100 = 1,000.', { unit: '$' }),
        match(
          'Match each multiple to when it is used',
          [
            ['EV / EBITDA', 'Most common comps multiple, capital-structure neutral'],
            ['P / E', 'Equity value per share over earnings per share'],
            ['EV / Revenue', 'Growth companies with no profits yet'],
            ['P / Book', 'Banks and insurers'],
          ],
          'Match the numerator to the metric: EV multiples use pre-interest metrics, equity multiples use post-interest metrics.'
        ),
        num(
          'A company issues $100 of new shares for cash. By how much does enterprise value change?',
          0,
          'Equity value +100 and cash +100. EV = equity + debt − cash, so it does not change.',
          { unit: '$' }
        ),
        num(
          'Enterprise value $1,200, debt $400, cash $150. What is equity value?',
          950,
          'Equity value = EV − Debt + Cash = 1,200 − 400 + 150 = 950.',
          { unit: '$' }
        ),
        num(
          'Share price $25 and 40 million shares outstanding. What is equity value in $ millions?',
          1000,
          'Equity value = 25 × 40 million = $1,000 million.',
          { unit: '$m' }
        ),
        mc(
          'Which item is added when moving from equity value to enterprise value?',
          ['Minority (non-controlling) interest', 'Cash', 'Goodwill', 'Retained earnings'],
          0,
          'If you consolidate 100% of a subsidiary’s EBITDA, you must add the part you do not own so the numerator matches the metric.'
        ),
        mc(
          'A company uses $50 of cash to pay down $50 of debt. What happens to enterprise value?',
          ['No change', 'It rises by $50', 'It falls by $50', 'It falls by $100'],
          0,
          'Debt −50 and cash −50. EV = equity + debt − cash, so the two changes cancel out.'
        ),
        mc(
          'Which pair matches each numerator to the right kind of metric?',
          ['EV / EBITDA and Price / Earnings', 'EV / Net income and Price / EBITDA', 'EV / EPS and Equity value / Revenue', 'Equity value / EBITDA and EV / Net income'],
          0,
          'EV goes with metrics before interest (EBITDA, EBIT, revenue). Equity value goes with metrics after interest (net income, EPS).'
        ),
        order(
          'Put the steps from share price to enterprise value in order',
          ['Find the share price', 'Multiply by diluted shares outstanding', 'Add debt, preferred stock and minority interest', 'Subtract cash'],
          'Share price × diluted shares = equity value. Then bridge to EV with the other claims and cash.'
        ),
      ]),
      lesson('ib1-l2', 'Comps and precedents', [
        num(
          'Peers trade at 8x EBITDA. Your target has $50m EBITDA. What is its implied EV in $m?',
          400,
          'Implied EV = 8 × 50 = 400.',
          { unit: '$m' }
        ),
        mc(
          'Why do precedent transactions usually show higher multiples than trading comps?',
          ['Buyers pay a control premium', 'Old deals use old accounting', 'Comps include debt', 'They exclude synergies'],
          0,
          'In an acquisition the buyer pays above market price to gain control, often justified by synergies.'
        ),
        order(
          'Put the trading comps process in order',
          ['Pick a peer group', 'Gather peers’ financials', 'Calculate their multiples', 'Apply the median multiple to the target'],
          'Peer choice is the most judgment-heavy step: similar industry, size, growth and margins.'
        ),
        mc(
          'Which method often gives the highest valuation?',
          ['Precedent transactions', 'Trading comps', '52-week trading range', 'Liquidation value'],
          0,
          'Usually precedents, because of the control premium. A DCF can be higher or lower depending on assumptions.'
        ),
        num(
          'Peers trade at 15x earnings. Your target has net income of $20m. What is its implied equity value in $m?',
          300,
          'Implied equity value = 15 × 20 = 300. A P/E gives equity value, not EV.',
          { unit: '$m' }
        ),
        match(
          'Match each valuation method to what it is based on',
          [
            ['Trading comps', 'How the market values similar public companies today'],
            ['Precedent transactions', 'Prices paid in past acquisitions'],
            ['DCF', 'The present value of future free cash flows'],
            ['LBO analysis', 'What a financial buyer could pay and still hit its return target'],
          ],
          'Bankers show these side by side in a football field chart.'
        ),
        mc(
          'Peer EV/EBITDA multiples are 6x, 7x, 8x, 9x and 20x. Which number is the best one to apply?',
          ['The median, 8x', 'The mean, 10x', 'The highest, 20x', 'The lowest, 6x'],
          0,
          'The median ignores the 20x outlier. The mean of 10x is pulled up by one unusual company.'
        ),
        mc(
          'What is a football field chart?',
          ['A bar chart of valuation ranges from each method', 'A chart of the deal timeline', 'A list of potential buyers', 'A map of company sites'],
          0,
          'It shows the value range from comps, precedents, DCF and other methods next to each other.'
        ),
        num(
          'Comparable deals were done at 2x revenue. The target has $150m of revenue. What is the implied EV in $m?',
          300,
          'Implied EV = 2 × 150 = 300.',
          { unit: '$m' }
        ),
        mc(
          'Which is the weakest reason to include a company in a peer group?',
          ['It has the same headquarters city', 'It sells similar products', 'It has similar growth', 'It has similar margins'],
          0,
          'Location rarely drives value. Business model, size, growth and margins do.'
        ),
      ]),
      lesson('ib1-l3', 'Discounted cash flow', [
        order(
          'Put the DCF steps in order',
          [
            'Project unlevered free cash flows',
            'Estimate the discount rate (WACC)',
            'Calculate the terminal value',
            'Discount everything to today',
            'Bridge from enterprise value to equity value',
          ],
          'A DCF values the business as the present value of all future free cash flows to all investors.'
        ),
        num(
          'EBIT 100, tax rate 25%, D&A 20, capex 30, increase in working capital 10. What is unlevered free cash flow?',
          55,
          'UFCF = EBIT × (1 − t) + D&A − capex − ΔNWC = 75 + 20 − 30 − 10 = 55.'
        ),
        num(
          'Next year’s FCF is 105, WACC 10%, perpetual growth 3%. What is the terminal value (Gordon growth)?',
          1500,
          'TV = FCF / (WACC − g) = 105 / 0.07 = 1,500.'
        ),
        num(
          '60% equity at 10% cost, 40% debt at 5% pre-tax, tax rate 25%. What is WACC?',
          7.5,
          'WACC = 0.6 × 10% + 0.4 × 5% × (1 − 25%) = 6% + 1.5% = 7.5%.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'WACC goes up. What happens to the DCF value?',
          ['It falls', 'It rises', 'No change', 'Only the terminal value changes'],
          0,
          'A higher discount rate lowers the present value of every future cash flow, including the terminal value.'
        ),
        match(
          'Match each DCF input to its meaning',
          [
            ['Unlevered free cash flow', 'Cash available to all investors before debt payments'],
            ['WACC', 'Blended cost of debt and equity'],
            ['Terminal value', 'Value of all cash flows after the forecast period'],
            ['Perpetual growth rate', 'The long-term growth rate used for terminal value'],
          ],
          'In most DCFs the terminal value is more than half of the total value.'
        ),
        num(
          'Risk-free rate 4%, beta 1.5, equity risk premium 6%. What is the cost of equity (CAPM)?',
          13,
          'Cost of equity = 4% + 1.5 × 6% = 13%.',
          { unit: '%', tolerance: 0.05 }
        ),
        num(
          'Exit multiple method: final-year EBITDA 80 and an exit multiple of 10x. What is the terminal value?',
          800,
          'TV = 80 × 10 = 800. Then discount it back like any other cash flow.'
        ),
        mc(
          'Why is the cost of debt multiplied by (1 − tax rate) in WACC?',
          ['Interest is tax-deductible', 'Debt is always cheaper than equity', 'Lenders pay taxes', 'To adjust for inflation'],
          0,
          'Interest reduces taxable income, so the real cost of debt to the company is lower.'
        ),
        mc(
          'The perpetual growth rate in a DCF is 8% and long-term GDP growth is 2–3%. What is the problem?',
          ['No company can outgrow the economy forever', 'The rate is too low', 'There is no problem', 'Growth rates do not affect terminal value'],
          0,
          'A perpetual rate above economic growth implies the company eventually becomes larger than the economy.'
        ),
      ]),
    ],
  },
  {
    id: 'ib2',
    title: 'M&A basics',
    description: 'Premiums, accretion/dilution and the sale process',
    level: 'basic',
    draft: true,
    lessons: [
      lesson('ib2-l1', 'Deal basics', [
        match(
          'Match each M&A term',
          [
            ['Accretive', 'Buyer’s EPS goes up after the deal'],
            ['Dilutive', 'Buyer’s EPS goes down after the deal'],
            ['Synergies', 'Extra value from combining the companies'],
            ['Control premium', 'Price paid above the current share price'],
          ],
          'These words come up in almost every M&A interview.'
        ),
        num('Target shares trade at $40 and the offer is $50 per share. What is the premium?', 25, '(50 − 40) / 40 = 25%.', {
          unit: '%',
          tolerance: 0.05,
        }),
        mc(
          'Why can a strategic buyer often pay more than a financial buyer?',
          ['It can realize synergies', 'It has no cost of capital', 'It never uses debt', 'It pays no taxes'],
          0,
          'Cost savings and revenue synergies make the target worth more to a strategic owner.'
        ),
        mc(
          'In an all-stock deal, what do target shareholders get?',
          ['Shares of the buyer, so they share future upside and risk', 'Guaranteed cash', 'Bonds of the buyer', 'Nothing until closing'],
          0,
          'They become shareholders of the combined company. In a cash deal they exit fully.'
        ),
        num(
          'Offer of $30 per share for 100 million shares. What is the purchase equity value in $m?',
          3000,
          '30 × 100 million = $3,000 million.',
          { unit: '$m' }
        ),
        match(
          'Match each deal type to its description',
          [
            ['Horizontal merger', 'Two competitors in the same industry combine'],
            ['Vertical merger', 'A company buys a supplier or customer'],
            ['Conglomerate merger', 'Companies in unrelated businesses combine'],
          ],
          'Horizontal deals get the most attention from competition regulators.'
        ),
        mc(
          'Which is a cost synergy?',
          ['Closing duplicate offices', 'Cross-selling to each other’s customers', 'Raising prices with more market power', 'Entering a new country'],
          0,
          'Cost synergies cut duplicate spending. Revenue synergies are harder to achieve, so buyers value them less.'
        ),
        num(
          'Target trades at $20. The offer is a 30% premium. What is the offer price per share?',
          26,
          '20 × 1.30 = 26.',
          { unit: '$' }
        ),
        mc(
          'What is a hostile takeover?',
          ['A bid made directly to shareholders against the board’s wishes', 'Any all-cash deal', 'A merger of equals', 'A deal blocked by regulators'],
          0,
          'The buyer goes around the board, for example with a tender offer straight to shareholders.'
        ),
        order(
          'Put the stages of a deal in order',
          ['Announce the deal', 'Get shareholder and regulatory approval', 'Close the deal', 'Integrate the two companies'],
          'Between signing and closing there can be months of approvals. Integration is where synergies are won or lost.'
        ),
      ]),
      lesson('ib2-l2', 'Accretion and dilution', [
        num(
          'Buyer: net income 100, 100 shares. It buys a target with net income 20 by issuing 25 new shares. What is the new EPS?',
          0.96,
          'New EPS = (100 + 20) / (100 + 25) = 0.96, down from 1.00, so the deal is dilutive.',
          { unit: '$', tolerance: 0.005 }
        ),
        mc(
          'Rule of thumb: an all-stock deal is accretive when…',
          ['Buyer’s P/E is higher than target’s P/E', 'Buyer’s P/E is lower than target’s P/E', 'The target is smaller', 'Synergies are zero'],
          0,
          'A high P/E buyer uses expensive stock to buy cheaper earnings. Ignores synergies and fees.'
        ),
        num('A target has a P/E of 20. What is its earnings yield?', 5, 'Earnings yield = 1 / P/E = 1 / 20 = 5%.', {
          unit: '%',
          tolerance: 0.05,
        }),
        mc(
          'In an all-cash deal, the target’s earnings yield is 5% and the buyer’s after-tax cost of cash is 3%. Accretive or dilutive?',
          ['Accretive', 'Dilutive', 'Neutral', 'Cannot tell'],
          0,
          'The acquired earnings (5%) exceed the cost of financing (3%), so EPS rises.'
        ),
        num(
          'Buyer: net income 200, 100 shares. It buys a target with net income 50 by issuing 20 new shares. What is the new EPS?',
          2.08,
          'New EPS = (200 + 50) / (100 + 20) ≈ 2.08, up from 2.00, so the deal is accretive.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Buyer EPS before the deal is $2.00 and after the deal $2.10. By how much is the deal accretive?',
          5,
          '(2.10 − 2.00) / 2.00 = 5% accretive.',
          { unit: '%', tolerance: 0.05 }
        ),
        match(
          'Match each way to pay to its cost in an accretion/dilution analysis',
          [
            ['Cash on hand', 'Foregone interest income after tax'],
            ['New debt', 'Interest expense after tax'],
            ['New stock', 'More shares, measured by the target’s earnings yield vs the buyer’s'],
          ],
          'Cash is usually cheapest, then debt, then stock. The cheaper the financing, the more likely the deal is accretive.'
        ),
        mc(
          'Which change makes a deal more accretive?',
          ['Higher expected synergies', 'Higher purchase price', 'Higher interest rate on new debt', 'Lower buyer share price in an all-stock deal'],
          0,
          'Synergies add to combined earnings. A higher price, more expensive debt or a cheaper buyer stock all hurt EPS.'
        ),
        order(
          'Put the accretion/dilution steps in order',
          ['Add buyer and target net income', 'Adjust for synergies and financing costs', 'Add any new shares issued to buyer shares', 'Divide to get pro forma EPS', 'Compare with the buyer’s standalone EPS'],
          'Pro forma EPS above standalone EPS means accretive. Below means dilutive.'
        ),
        num(
          'Debt at 6% with a 25% tax rate. What is the after-tax cost of debt?',
          4.5,
          '6% × (1 − 25%) = 4.5%.',
          { unit: '%', tolerance: 0.05 }
        ),
      ]),
      lesson('ib2-l3', 'The sale process', [
        order(
          'Put a sell-side auction in order',
          [
            'Send teaser and NDA, then the CIM',
            'Receive first-round indications of interest',
            'Management presentations and due diligence',
            'Receive final binding bids',
            'Sign the purchase agreement',
            'Close the deal',
          ],
          'A broad auction runs a few months. Signing and closing are separate because of approvals.'
        ),
        match(
          'Match each document',
          [
            ['NDA', 'Keeps shared information confidential'],
            ['CIM', 'Detailed marketing document on the company'],
            ['IOI', 'Non-binding first-round price range'],
            ['SPA', 'The definitive purchase agreement'],
          ],
          'NDA comes first, SPA last.'
        ),
        mc(
          'What is a fairness opinion?',
          [
            'A bank’s view that the price is fair from a financial point of view',
            'A legal ruling on the deal',
            'A regulator’s approval',
            'A buyer’s internal memo',
          ],
          0,
          'Boards get one to support their decision and protect themselves.'
        ),
        mc(
          'What is a teaser?',
          ['A short anonymous summary sent to potential buyers', 'The final bid letter', 'A press release after closing', 'The buyer’s financing commitment'],
          0,
          'It describes the business without naming it. Interested buyers then sign an NDA to get the CIM.'
        ),
        mc(
          'Why might a seller run a targeted process with only a few buyers instead of a broad auction?',
          ['To keep the sale confidential and reduce disruption', 'To always get a higher price', 'Because regulators require it', 'To avoid due diligence'],
          0,
          'A broad auction creates competition, but more buyers means more leaks and more distraction for management.'
        ),
        match(
          'Match each party to its role in a sale',
          [
            ['Sell-side adviser', 'Runs the process for the seller'],
            ['Buy-side adviser', 'Helps a bidder value and win the target'],
            ['Lawyers', 'Draft and negotiate the purchase agreement'],
            ['Data room', 'Online store of documents for due diligence'],
          ],
          'In most deals both sides hire banks, lawyers and accountants.'
        ),
        num(
          'A $500m deal pays the sell-side bank a 1.5% fee. What is the fee in $m?',
          7.5,
          '500 × 1.5% = 7.5.',
          { unit: '$m', tolerance: 0.01 }
        ),
        mc(
          'What is a break-up fee?',
          ['A payment if one side walks away from a signed deal', 'The bank’s success fee', 'The cost of splitting a company', 'A fee for the data room'],
          0,
          'It protects the other side for time and money spent if, for example, the target takes a better offer.'
        ),
        order(
          'Put these documents in the order a buyer usually sees them',
          ['Teaser', 'NDA', 'CIM', 'Draft purchase agreement'],
          'Teaser to spark interest, NDA to protect information, CIM for detail, draft SPA in the final round.'
        ),
        mc(
          'Why is there often a gap of months between signing and closing?',
          ['Regulatory and shareholder approvals take time', 'Banks need to print documents', 'The buyer is still deciding', 'The price is still being negotiated'],
          0,
          'Antitrust reviews, shareholder votes and financing must be done before the deal can close.'
        ),
      ]),
    ],
  },
  {
    id: 'ib3',
    title: 'LBO basics',
    description: 'How leveraged buyouts create returns',
    level: 'basic',
    draft: true,
    lessons: [
      lesson('ib3-l1', 'What is an LBO?', [
        mc(
          'What is a leveraged buyout?',
          [
            'Buying a company with a large share of borrowed money',
            'Buying shares on the stock market with margin',
            'A merger of two public companies',
            'A company buying back its own shares with cash',
          ],
          0,
          'A sponsor buys a company with mostly debt and some equity. The company’s cash flows repay the debt.'
        ),
        mc(
          'Why does using more debt increase equity returns (if the deal goes well)?',
          ['Less equity is put in for the same gain in value', 'Debt is free', 'Debt raises EBITDA', 'Banks share profits'],
          0,
          'Value gains accrue to equity while the debt amount is fixed, so a smaller equity check earns a bigger multiple.'
        ),
        mc(
          'Which company is the best LBO candidate?',
          [
            'Stable cash flows, low capex, little existing debt',
            'Fast growing, burning cash',
            'Cyclical with heavy capex',
            'Pre-revenue biotech',
          ],
          0,
          'Debt needs steady cash to service it.'
        ),
        match(
          'Match each LBO term',
          [
            ['Sponsor', 'The private equity firm doing the buyout'],
            ['Senior debt', 'Loans with the first claim on assets'],
            ['Equity check', 'The sponsor’s own money in the deal'],
            ['Exit', 'Selling the company or taking it public'],
          ],
          'Typical exits come after 3 to 7 years.'
        ),
        num(
          'Purchase price 1,000 funded with 70% debt. How much equity does the sponsor put in?',
          300,
          'Equity = 30% × 1,000 = 300.'
        ),
        order(
          'Order these from first claim to last claim in a typical LBO',
          ['Senior secured loans', 'High-yield bonds', 'Mezzanine debt', 'Sponsor equity'],
          'The higher the claim, the lower the risk and the cheaper the money. Sponsor equity takes the most risk.'
        ),
        mc(
          'Which is a common exit route for an LBO?',
          ['Selling to a strategic buyer', 'Paying the lenders more interest', 'Liquidating the fund', 'Issuing more debt and keeping it forever'],
          0,
          'Exits are a sale to a strategic, a sale to another sponsor, or an IPO. A dividend recap returns cash but is not a full exit.'
        ),
        mc(
          'What is a dividend recapitalization?',
          ['The company borrows new debt to pay a dividend to the sponsor', 'The sponsor buys more shares', 'The company stops paying dividends', 'The lenders turn debt into equity'],
          0,
          'It returns cash to the sponsor early, which raises IRR, but leaves the company with more debt.'
        ),
        num(
          'EBITDA 100 and total debt 500. What is the leverage ratio (debt / EBITDA)?',
          5,
          'Leverage = 500 / 100 = 5.0x. Lenders limit how high this can go.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'What is the main risk of using a lot of debt?',
          ['If cash flow falls, the company may not be able to pay interest', 'Taxes go up', 'Equity returns are capped', 'The sponsor loses control'],
          0,
          'Fixed interest and repayments do not shrink in a downturn. Too much debt can lead to default.'
        ),
      ]),
      lesson('ib3-l2', 'Returns math', [
        num('You invest 100 and get back 250. What is the MOIC?', 2.5, 'MOIC = 250 / 100 = 2.5x.', { unit: 'x', tolerance: 0.01 }),
        num(
          'You double your money in 5 years. Roughly what is the IRR? (whole %)',
          15,
          '2^(1/5) − 1 ≈ 14.9%, about 15%. Worth memorizing: 2x in 5 years ≈ 15%, 3x in 5 years ≈ 25%.',
          { unit: '%', tolerance: 1 }
        ),
        num(
          'Buy at 5x EBITDA of 100 with 60% debt. Exit in year 5 at 5x EBITDA of 150, with debt paid down to 200. What is the MOIC?',
          2.75,
          'Entry EV 500, debt 300, equity 200. Exit EV 750, minus debt 200 = equity 550. MOIC = 550 / 200 = 2.75x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Which is NOT a way an LBO creates returns?',
          ['Paying a higher purchase multiple', 'Growing EBITDA', 'Paying down debt', 'Selling at a higher multiple'],
          0,
          'A higher entry price lowers returns. The three levers are EBITDA growth, debt paydown and multiple expansion.'
        ),
        num(
          'You triple your money in 5 years. Roughly what is the IRR? (whole %)',
          25,
          '3^(1/5) − 1 ≈ 24.6%, about 25%.',
          { unit: '%', tolerance: 1 }
        ),
        num(
          'You invest 200 and exit after 4 years with 400. What is the MOIC?',
          2,
          'MOIC = 400 / 200 = 2.0x. Over 4 years that is about 19% IRR.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Two deals both earn 2x. Deal A takes 3 years, deal B takes 6 years. Which has the higher IRR?',
          ['Deal A', 'Deal B', 'Same IRR', 'Cannot tell without the entry price'],
          0,
          'IRR includes time. 2x in 3 years ≈ 26%, 2x in 6 years ≈ 12%. MOIC is the same.'
        ),
        match(
          'Match each return measure to its meaning',
          [
            ['MOIC', 'Total money back divided by money invested'],
            ['IRR', 'The annual rate that makes all cash flows worth zero today'],
            ['Cash yield', 'Yearly cash paid out divided by equity invested'],
          ],
          'Sponsors look at MOIC and IRR together: one shows how much, the other how fast.'
        ),
        num(
          'Entry: 8x EBITDA of 50, all equity. Exit: 8x EBITDA of 75. What is the MOIC?',
          1.5,
          'Entry EV 400, exit EV 600. With no debt MOIC = 600 / 400 = 1.5x, all from EBITDA growth.',
          { unit: 'x', tolerance: 0.01 }
        ),
        order(
          'Rank these deals from lowest to highest IRR',
          ['1.5x in 5 years', '2x in 5 years', '2x in 3 years', '3x in 3 years'],
          'About 8%, 15%, 26% and 44%. More money back and faster both raise IRR.'
        ),
      ]),
      lesson('ib3-l3', 'A first paper LBO', [
        order(
          'Put the paper LBO steps in order',
          [
            'Set the purchase price',
            'Build sources and uses',
            'Project EBITDA and free cash flow',
            'Pay down debt with free cash flow',
            'Calculate exit value',
            'Calculate MOIC and IRR',
          ],
          'Interviewers ask this with simple numbers you do in your head.'
        ),
        num(
          'Uses: purchase EV 1,000 plus 20 of fees. Sources: 600 of debt. How much equity is needed?',
          420,
          'Total uses 1,020 = sources. Equity = 1,020 − 600 = 420.'
        ),
        num(
          'Debt starts at 400. The company generates 50 of free cash flow per year, all used to repay debt. Debt after 5 years?',
          150,
          '400 − 5 × 50 = 150.'
        ),
        mc(
          'What is “multiple expansion”?',
          ['Selling at a higher EV/EBITDA multiple than you bought at', 'Adding more debt', 'Growing revenue', 'Issuing more shares'],
          0,
          'It helps returns but depends on markets, so sponsors rarely underwrite it.'
        ),
        num(
          'Exit EBITDA 120 at an 8x multiple. Net debt at exit is 360. What is the equity value at exit?',
          600,
          'Exit EV = 120 × 8 = 960. Equity = 960 − 360 = 600.'
        ),
        num(
          'Equity in 300, equity out 600 after 5 years. What is the approximate IRR? (whole %)',
          15,
          '2x in 5 years ≈ 15%.',
          { unit: '%', tolerance: 1 }
        ),
        match(
          'Match each item to its side of a sources and uses table',
          [
            ['Senior debt', 'Source'],
            ['Purchase of equity', 'Use'],
          ],
          'Sources is where money comes from, uses is where it goes. The two totals must be equal.'
        ),
        mc(
          'In a paper LBO, which number do you most often have to assume or be given?',
          ['The exit multiple', 'Tax law', 'The company’s founding year', 'The share price of peers'],
          0,
          'Interviewers usually say “assume exit at the entry multiple”, so returns come from EBITDA growth and debt paydown.'
        ),
        num(
          'EBITDA 100, interest 30, capex 20, taxes 10, no change in working capital. What is free cash flow for debt paydown?',
          40,
          'FCF = 100 − 30 − 20 − 10 = 40.'
        ),
        mc(
          'Entry and exit multiples are the same and EBITDA does not grow. Where can returns still come from?',
          ['Paying down debt with free cash flow', 'Multiple expansion', 'Higher entry price', 'Nowhere, returns are always zero'],
          0,
          'Each dollar of debt repaid becomes a dollar of equity value at exit.'
        ),
      ]),
    ],
  },
];
