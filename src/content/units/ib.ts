import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const IB_UNITS: Unit[] = [
  {
    id: 'ib1',
    title: 'Valuation',
    description: 'Enterprise value, multiples and DCF',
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
      ]),
    ],
  },
  {
    id: 'ib2',
    title: 'M&A basics',
    description: 'Premiums, accretion/dilution and the sale process',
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
      ]),
    ],
  },
  {
    id: 'ib3',
    title: 'LBO basics',
    description: 'How leveraged buyouts create returns',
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
      ]),
    ],
  },
];
