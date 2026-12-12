// Interview tracks: one persona, stage plan, rubric and question bank per role.
// This is content, not logic. Every track is a draft until a practitioner has reviewed it.
// Rules for editing:
// - Numeric references must be recomputed in tests/interview-content.test.ts.
// - No real companies, deals or people. Cases use made-up businesses and say so.
// - Rules that change (regulation, recruiting timelines) carry an as-of date or stay out.

import { PAPER_LBO_CASES, paperLboPrompt, paperLboReference } from './cases.ts';
import type { BankItem, Criterion, PathId, Topic, Track, TrackId } from './types.ts';
import { EXTRA_BANK } from './bankExtra.ts';

const crit = (key: string, label: string, weight: number, description: string, a1: string, a3: string, a5: string): Criterion => ({
  key,
  label,
  weight,
  description,
  anchors: { 1: a1, 3: a3, 5: a5 },
});

const q = (id: string, stage: string, topic: string, question: string, reference: string, followUps: string[] = []): BankItem => ({
  id,
  stage,
  topic,
  question,
  reference,
  followUps,
});

const COMMUNICATION = (weight: number) =>
  crit(
    'communication',
    'Communication',
    weight,
    'Clear, concise, answers the question that was asked, thinks out loud in a way an interviewer can follow.',
    'Rambling or one-word answers; the interviewer has to guess what is meant.',
    'Understandable but wordy or unstructured in places.',
    'Top-down, concise, signposts the answer, checks assumptions out loud.'
  );

// Topics map to units that exist in src/content/units (checked in tests).
const T = {
  accounting: { id: 'accounting', label: 'Accounting and the three statements', unitIds: ['f2', 'ib4'] },
  valuation: { id: 'valuation', label: 'Valuation and DCF', unitIds: ['ib1', 'ib5'] },
  equityValue: { id: 'equity-value', label: 'Equity value and dilution', unitIds: ['ib6'] },
  mna: { id: 'mna', label: 'M&A and merger models', unitIds: ['ib2', 'ib7'] },
  lbo: { id: 'lbo', label: 'LBO modelling', unitIds: ['ib3', 'ib8', 'pe2'] },
  levfin: { id: 'levfin', label: 'Leveraged finance', unitIds: ['ib9'] },
  markets: { id: 'markets', label: 'Markets and instruments', unitIds: ['f3'] },
  peModel: { id: 'pe-model', label: 'The PE business model and fund economics', unitIds: ['pe1', 'pe4'] },
  peReturns: { id: 'pe-returns', label: 'Deal returns and exits', unitIds: ['pe5', 'pe6'] },
  dealEval: { id: 'deal-evaluation', label: 'Deal evaluation and IC judgement', unitIds: ['pe3', 'pe8'] },
  probability: { id: 'probability', label: 'Probability', unitIds: ['q1', 'q4'] },
  statistics: { id: 'statistics', label: 'Statistics', unitIds: ['q2', 'q6'] },
  mentalMath: { id: 'mental-math', label: 'Mental math and brain teasers', unitIds: ['q3'] },
  marketMaking: { id: 'market-making', label: 'Market making and EV games', unitIds: ['qt1', 'qt3'] },
  options: { id: 'options', label: 'Options and volatility', unitIds: ['qt2', 'qt4'] },
  regression: { id: 'regression', label: 'Regression and time series', unitIds: ['qr1', 'qr3'] },
  backtesting: { id: 'backtesting', label: 'Signals and backtesting', unitIds: ['qr2'] },
  portfolio: { id: 'portfolio', label: 'Portfolio construction and CAPM', unitIds: ['q8', 'qr4'] },
  risk: { id: 'risk', label: 'Risk, sizing and tail risk', unitIds: ['q6', 'q9'] },
  fixedIncome: { id: 'fixed-income', label: 'Fixed income and credit math', unitIds: ['q5'] },
  returns: { id: 'returns', label: 'Returns, random walks and volatility', unitIds: ['q7'] },
} satisfies Record<string, Topic>;

// ---------------------------------------------------------------------------
// Investment Banking
// ---------------------------------------------------------------------------

const ib: Track = {
  id: 'ib',
  path: 'ib',
  title: 'Investment Banking',
  subtitle: 'Analyst interview: fit, accounting, valuation, M&A and LBO',
  persona: {
    role: 'a vice president in the M&A team of a large investment bank',
    candidateRole: 'an analyst internship (summer or off-cycle)',
    style:
      'Friendly but short on time. Expects top-down answers. Presses on memorised answers with "why?" and "what changes if ...?" until the candidate either shows real understanding or runs out.',
  },
  stages: [
    { id: 'fit', title: 'Story and motivation', goal: 'Does the candidate have a coherent story and a real reason for banking?', turns: 2 },
    { id: 'accounting', title: 'Accounting', goal: 'Can they move an item through all three statements without help?', turns: 2 },
    { id: 'valuation', title: 'Valuation', goal: 'Do they understand what drives value, beyond reciting the DCF steps?', turns: 3 },
    { id: 'deals', title: 'M&A and LBO', goal: 'Can they reason about accretion, premiums and leverage?', turns: 2 },
    { id: 'commercial', title: 'Deals and markets', goal: 'Do they follow markets and have a view they can defend?', turns: 1 },
    { id: 'behavioural', title: 'Behavioural', goal: 'How do they handle pressure, mistakes and teamwork?', turns: 1 },
  ],
  rubric: [
    crit(
      'technical',
      'Technical accuracy',
      0.35,
      'Accounting, valuation, M&A and LBO answers are correct and complete.',
      'Core concepts wrong (e.g. mixes up enterprise and equity value) or no answer.',
      'Standard questions right, breaks down on the first follow-up.',
      'Correct through follow-ups, states assumptions (tax rate, capital structure) unprompted.'
    ),
    crit(
      'structure',
      'Structure',
      0.2,
      'Answers are organised: headline first, then steps in a sensible order.',
      'No visible order; jumps between points.',
      'Usually ordered, loses the thread on longer answers.',
      'Every answer is top-down, numbered where useful, lands on a conclusion.'
    ),
    COMMUNICATION(0.15),
    crit(
      'commercial',
      'Commercial awareness',
      0.15,
      'Follows deals and markets and can explain why a transaction makes sense.',
      'Cannot name or discuss any deal or market theme.',
      'Describes a deal but without rationale or a view.',
      'Explains rationale, valuation and risks of a deal and defends a view.'
    ),
    crit(
      'fit',
      'Fit and motivation',
      0.15,
      'Credible reasons for banking, self-awareness, evidence of drive and teamwork.',
      'Generic ("I like finance") with no personal evidence.',
      'Reasonable story, examples thin or rehearsed.',
      'Specific story with concrete examples and honest reflection.'
    ),
  ],
  bank: [
    q(
      'ib-fit-why',
      'fit',
      'valuation',
      'Walk me through your background and tell me why investment banking.',
      'No single right answer. Strong: a two-minute chronological story with a clear thread, concrete experiences, a reason for banking that goes beyond money or prestige, and a reason for this role now.',
      ['What do you think an analyst actually does on a Tuesday night?', 'Why banking and not consulting or asset management?']
    ),
    q(
      'ib-acc-links',
      'accounting',
      'accounting',
      'How are the three financial statements linked?',
      'Net income from the income statement is the first line of the cash flow statement and flows into retained earnings on the balance sheet. The cash flow statement adjusts net income for non-cash items and working capital, adds investing and financing flows, and its ending cash is the cash line on the balance sheet. Capex and depreciation move PP&E; debt and equity issuance move the liabilities and equity side.',
      ['Where does depreciation appear on each statement?', 'If a company is profitable, how can it still run out of cash?']
    ),
    q(
      'ib-acc-dep',
      'accounting',
      'accounting',
      'Depreciation goes up by 10. Walk me through the three statements. Assume a 25% tax rate.',
      'Income statement: pre-tax income down 10, tax down 2.5, net income down 7.5. Cash flow statement: net income down 7.5, add back 10 of non-cash depreciation, cash up 2.5. Balance sheet: PP&E down 10, cash up 2.5, so assets down 7.5; retained earnings down 7.5, so it balances.',
      ['Why does cash go up when profit went down?', 'What changes if the tax rate is 40%? (net income down 6, cash up 4)']
    ),
    q(
      'ib-acc-inventory',
      'accounting',
      'accounting',
      'A company buys 10 of inventory with cash. What happens on the three statements? Then it sells that inventory for 20.',
      'Purchase: no income statement effect. Cash flow: working capital outflow of 10. Balance sheet: inventory up 10, cash down 10. Sale at a 25% tax rate: revenue 20, COGS 10, pre-tax profit 10, net income 7.5. Cash flow: net income 7.5 plus inventory decrease of 10, cash up 17.5 on the sale. Balance sheet after both steps: cash up 7.5, inventory unchanged, retained earnings up 7.5.',
      ['What if the customer has not paid yet?']
    ),
    q(
      'ib-val-ev',
      'valuation',
      'valuation',
      'What is the difference between enterprise value and equity value, and how do you get from one to the other?',
      'Equity value is the value to shareholders (market cap on a diluted basis). Enterprise value is the value of the operating business to all capital providers. EV = equity value + debt + preferred stock + non-controlling interests - cash (and less non-operating assets such as associates). EV is independent of capital structure, so it pairs with EBITDA, EBIT or revenue; equity value pairs with net income.',
      ['A company issues 100 of debt and keeps the cash. What happens to EV? (nothing)', 'Why add non-controlling interests?']
    ),
    q(
      'ib-val-dcf',
      'valuation',
      'valuation',
      'Walk me through a DCF.',
      'Project unlevered free cash flow for 5 to 10 years (EBIT less taxes, plus D&A, less capex, less increase in net working capital). Compute a terminal value with a perpetuity growth rate or an exit multiple. Discount both at WACC to get enterprise value. Subtract net debt and other claims to get equity value, divide by diluted shares for value per share. Sanity-check the share of value in the terminal value and the implied multiple.',
      ['Which has a bigger effect on the value, a 1 point change in WACC or in terminal growth?', 'Why unlevered and not levered cash flow?']
    ),
    q(
      'ib-val-tv',
      'valuation',
      'valuation',
      'Final year free cash flow is 100, long-term growth is 2% and WACC is 8%. What is the terminal value at the end of the forecast?',
      'Gordon growth: TV = FCF x (1 + g) / (WACC - g) = 102 / 0.06 = 1,700. It still has to be discounted back to today.',
      ['What if growth were 3%? (103 / 0.05 = 2,060)', 'Why can growth not be above the long-run growth of the economy forever?']
    ),
    q(
      'ib-val-wacc',
      'valuation',
      'valuation',
      'How do you calculate WACC, and where does the cost of equity come from?',
      'WACC = E/(D+E) x cost of equity + D/(D+E) x cost of debt x (1 - tax rate), using market values and a target capital structure. Cost of equity from CAPM: risk-free rate + beta x equity risk premium. Beta is taken from comparable companies, unlevered and relevered to the target structure.',
      ['Why is debt cheaper than equity?', 'Does more debt always lower WACC?']
    ),
    q(
      'ib-eq-dilution',
      'valuation',
      'equity-value',
      'A company has 100 million shares at 20 per share and 10 million options with a strike of 10. What is the diluted share count?',
      'Treasury stock method: exercise brings in 10m x 10 = 100m, which buys back 100m / 20 = 5m shares. Net new shares 5m, diluted count 105m. Diluted equity value 2,100m.',
      ['What if the strike were 25? (out of the money, no dilution)']
    ),
    q(
      'ib-deal-accretion',
      'deals',
      'mna',
      'A buyer trading at a P/E of 20 acquires a target at a P/E of 10 in an all-stock deal. Is the deal accretive or dilutive to EPS, and why?',
      'Accretive, ignoring synergies and deal costs: the buyer pays with shares valued at 20x earnings for earnings bought at 10x, so each new share brings more earnings than an existing share. In an all-stock deal the deal is accretive when the buyer P/E is above the purchase P/E of the target (including the premium).',
      ['And in an all-cash deal financed with debt at 6% pre-tax and a 25% tax rate? (after-tax cost of debt 4.5% vs earnings yield 10%: accretive)', 'Is an accretive deal always a good deal?']
    ),
    q(
      'ib-deal-lbo',
      'deals',
      'lbo',
      'Why does leverage increase returns in an LBO, and what makes a good LBO candidate?',
      'The sponsor puts in less equity for the same asset, so the same value gain is earned on a smaller base, and cash flow repays debt, which moves value to equity. Interest is tax-deductible. Leverage also magnifies losses. Good candidate: stable, predictable cash flows, low capex and working capital needs, strong market position, room for operational improvement, a clear exit, and a reasonable entry price.',
      ['What are the three sources of value creation in an LBO?', 'What happens to IRR if the exit slips by two years at the same exit value?']
    ),
    q(
      'ib-commercial-deal',
      'commercial',
      'mna',
      'Tell me about a deal or a market theme you have followed recently.',
      'The interviewer cannot verify details of real deals and must not confirm or correct specific figures. Judge the shape of the answer: who bought whom and why, how it was financed, how the price compares with peers, what the risks are, and whether the candidate has their own view.',
      ['Would you have done that deal at that price? Why?', 'Who else could have been a buyer?']
    ),
    q(
      'ib-beh-pressure',
      'behavioural',
      'valuation',
      'Tell me about a time you worked under real time pressure and something went wrong.',
      'No single right answer. Strong: a specific situation, what the candidate personally did, the result, and what they would do differently. Owning a mistake counts for more than a perfect outcome.',
      ['What did the others on the team think of how you handled it?']
    ),
  ],
  topics: [T.accounting, T.valuation, T.equityValue, T.mna, T.lbo, T.levfin, T.markets],
  maxTurns: 11,
  voice: 'measured',
  draft: true,
};

// ---------------------------------------------------------------------------
// Quant
// ---------------------------------------------------------------------------

const quantTrader: Track = {
  id: 'quant-trader',
  path: 'quant',
  title: 'Quant Trader',
  subtitle: 'Mental math, expected value, betting games and making markets',
  persona: {
    role: 'a senior trader at a proprietary trading firm',
    candidateRole: 'a quantitative trading internship',
    style:
      'Fast and direct. Wants a number first and the reasoning second. Likes to turn a question into a game: quotes, trades against the candidate, then asks how their fair value changed. Does not mind wrong answers, minds slow or unexamined ones.',
  },
  stages: [
    { id: 'warmup', title: 'Mental math', goal: 'Speed and accuracy under light pressure.', turns: 2 },
    { id: 'probability', title: 'Probability and expected value', goal: 'Clean reasoning about odds and EV.', turns: 3 },
    { id: 'market-making', title: 'Market making game', goal: 'Can they quote a two-sided market, size it to their uncertainty and update after a trade?', turns: 3 },
    { id: 'risk', title: 'Sizing and options intuition', goal: 'Do they think about edge, variance and position size?', turns: 2 },
    { id: 'fit', title: 'Motivation', goal: 'Why trading, and how do they handle losing?', turns: 1 },
  ],
  rubric: [
    crit(
      'probability',
      'Probability and expected value',
      0.3,
      'Sets up the sample space correctly, conditions properly, computes EV.',
      'Guesses or uses the wrong sample space.',
      'Right on direct questions, needs hints on conditional or sequential ones.',
      'Correct and fast, spots the trick, generalises when asked.'
    ),
    crit(
      'mental_math',
      'Mental math',
      0.2,
      'Quick, accurate arithmetic and sensible approximations.',
      'Slow and wrong, or refuses to estimate.',
      'Right after a pause or with one slip that is self-corrected.',
      'Immediate and exact, or a tight estimate with the method stated.'
    ),
    crit(
      'market_making',
      'Market making and risk judgement',
      0.25,
      'Quotes around fair value, width reflects uncertainty, updates after being traded against.',
      'Cannot give a two-sided quote or quotes away from fair value.',
      'Reasonable first quote, does not update after a trade or new information.',
      'Tight, justified quotes; moves fair value and skews after trades; thinks about adverse selection.'
    ),
    crit(
      'decisions',
      'Decisions under uncertainty',
      0.15,
      'Thinks in edge and variance, sizes bets, changes their mind when the facts change.',
      'Treats bets as all-or-nothing; anchored on the first answer.',
      'Mentions edge or risk but does not connect them to size.',
      'Sizes to edge and bankroll, names what would change their mind.'
    ),
    COMMUNICATION(0.1),
  ],
  bank: [
    q('qt-mm-17x23', 'warmup', 'mental-math', 'Quick ones, answer as fast as you can. What is 17 times 23?', '391 (17 x 20 = 340, plus 17 x 3 = 51).', ['And 48 squared? (2,304)', '15% of 240? (36)']),
    q('qt-mm-fraction', 'warmup', 'mental-math', 'What is 1 divided by 7, to three decimals? And 5 divided by 8?', '1/7 is about 0.143. 5/8 = 0.625.', ['What is 0.2 x 0.35? (0.07)']),
    q(
      'qt-p-reroll',
      'probability',
      'probability',
      'I roll a fair die and pay you the face value in dollars. What would you pay to play? Now you may re-roll once if you do not like the first roll. What is the game worth?',
      'One roll: EV 3.5. With one optional re-roll: keep 4, 5 or 6 (average 5), re-roll 1, 2 or 3 (worth 3.5). EV = 0.5 x 5 + 0.5 x 3.5 = 4.25.',
      ['And with two re-rolls? (keep 5 or 6 on the first roll: 1/3 x 5.5 + 2/3 x 4.25 = 4.67)']
    ),
    q(
      'qt-p-children',
      'probability',
      'probability',
      'A family has two children and at least one is a boy. What is the probability both are boys?',
      '1/3. The equally likely cases are BB, BG, GB; only one is two boys.',
      ['What if I tell you the older child is a boy? (1/2)']
    ),
    q(
      'qt-p-flips',
      'probability',
      'probability',
      'On average, how many flips of a fair coin until the first head? And until two heads in a row?',
      'First head: 2. Two heads in a row: 6. (Let E be the answer: E = 0.5 x (1 + E) + 0.25 x (2 + E) + 0.25 x 2, so E = 6.)',
      ['And until heads then tails? (4)']
    ),
    q(
      'qt-mk-dice',
      'market-making',
      'market-making',
      'Make me a market on the sum of two dice. I will trade one unit against you.',
      'Fair value 7. A sensible quote is around 6.5 bid, 7.5 offered; tighter is fine if justified. If the interviewer then reveals one die shows 6, the new fair value is 6 + 3.5 = 9.5 and the quote must move there. If the interviewer buys the offer repeatedly, the candidate should move the quote up or widen (adverse selection).',
      ['I lift your offer. The first die shows 6. What is your market now?', 'Why did you choose that width?']
    ),
    q(
      'qt-mk-unknown',
      'market-making',
      'market-making',
      'Make me a market on a number you cannot know exactly, say the number of piano tuners in a city of one million people. I only care about your reasoning and your width.',
      'There is no checked true value and the interviewer must not state one. Strong: a quick Fermi estimate with explicit assumptions (households, share with pianos, tunings per year, tunings per tuner per year), a quote whose width honestly reflects the uncertainty, and a readiness to move after a trade.',
      ['I sell at your bid. Do you change your market? Why?']
    ),
    q(
      'qt-risk-kelly',
      'risk',
      'risk',
      'You can bet repeatedly at even odds on a coin that lands heads 60% of the time. What fraction of your bankroll do you bet each time?',
      'Kelly fraction for even odds: f = 2p - 1 = 0.2, so 20% of the bankroll. Betting more raises variance and lowers long-run growth; many traders bet a fraction of Kelly because the edge is never known exactly.',
      ['What happens if you bet 50% every time?']
    ),
    q(
      'qt-risk-straddle',
      'risk',
      'options',
      'A stock trades at 100 with 20% annual volatility. Roughly what is a one-year at-the-money straddle worth? Ignore rates.',
      'Rule of thumb: ATM call is about 0.4 x S x sigma x sqrt(T) = 8, so the straddle is about 0.8 x 100 x 0.2 = 16.',
      ['And for three months? (about 8, since sqrt(0.25) = 0.5)', 'Are you long or short gamma if you buy it?']
    ),
    q(
      'qt-fit',
      'fit',
      'market-making',
      'Why trading, and tell me about a decision you got wrong.',
      'No single right answer. Strong: a concrete interest in games, markets or probabilistic decisions with evidence (poker, competitions, own projects), and an honest post-mortem that separates a bad decision from a bad outcome.',
      []
    ),
  ],
  topics: [T.mentalMath, T.probability, T.marketMaking, T.options, T.risk],
  maxTurns: 11,
  voice: 'brisk',
  draft: true,
};

const quantResearcher: Track = {
  id: 'quant-researcher',
  path: 'quant',
  title: 'Quant Researcher',
  subtitle: 'Statistics, signals, backtesting and research judgement',
  persona: {
    role: 'a senior quantitative researcher at a systematic hedge fund',
    candidateRole: 'a quantitative research internship',
    style:
      'Calm and precise. Cares about how the candidate knows something is true. Asks "how would you test that?" and "what could fool you here?" more than for formulas.',
  },
  stages: [
    { id: 'probability', title: 'Probability', goal: 'Solid foundations, conditional reasoning.', turns: 2 },
    { id: 'statistics', title: 'Statistics and regression', goal: 'Do they understand assumptions and what breaks when they fail?', turns: 3 },
    { id: 'research', title: 'Signal research and backtesting', goal: 'Can they design a test that would not fool them?', turns: 3 },
    { id: 'implementation', title: 'Implementation', goal: 'Can they turn an idea into correct, efficient code in words?', turns: 1 },
    { id: 'fit', title: 'Research project', goal: 'Depth and honesty about their own work.', turns: 1 },
  ],
  rubric: [
    crit(
      'statistics',
      'Probability and statistics',
      0.3,
      'Correct use of distributions, estimators, regression assumptions and inference.',
      'Formulas without understanding; basic errors.',
      'Standard results right, unsure about assumptions and failure cases.',
      'Correct, knows when results stop holding and what to do then.'
    ),
    crit(
      'methodology',
      'Research methodology',
      0.25,
      'Guards against overfitting, look-ahead, survivorship and multiple testing; designs honest out-of-sample tests.',
      'Takes an in-sample backtest at face value.',
      'Knows the biases by name, vague on how to control them.',
      'Proposes a concrete validation design and names the remaining ways to be wrong.'
    ),
    crit(
      'rigor',
      'Mathematical rigour',
      0.2,
      'Derives rather than recalls; states assumptions; checks units and limits.',
      'Hand-waving; cannot derive anything.',
      'Derivations with gaps that close after a hint.',
      'Clean derivations, sanity checks by limiting cases.'
    ),
    COMMUNICATION(0.15),
    crit(
      'implementation',
      'Implementation thinking',
      0.1,
      'Can describe a correct, vectorised, testable implementation.',
      'No idea how it would be coded.',
      'Workable but slow or fragile approach.',
      'Efficient approach, mentions complexity, edge cases and tests.'
    ),
  ],
  bank: [
    q(
      'qr-p-bayes',
      'probability',
      'probability',
      'A disease affects 1% of people. A test catches 99% of true cases and has a 5% false positive rate. You test positive. What is the probability you have the disease?',
      'About 1/6, or 16.7%. P = 0.01 x 0.99 / (0.01 x 0.99 + 0.99 x 0.05) = 0.0099 / 0.0594.',
      ['How does this relate to judging a trading signal that fires rarely?']
    ),
    q(
      'qr-p-max',
      'probability',
      'probability',
      'X and Y are independent and uniform on 0 to 1. What is the expected value of the larger of the two?',
      '2/3. P(max <= t) = t squared, density 2t, expectation integral of 2t squared from 0 to 1 = 2/3. For n draws it is n / (n + 1).',
      ['And the expected minimum? (1/3)']
    ),
    q(
      'qr-s-ols',
      'statistics',
      'regression',
      'What are the assumptions behind ordinary least squares, and what happens if the errors are heteroskedastic?',
      'Linearity, exogeneity (errors have zero mean given the regressors), no perfect multicollinearity, and for the usual standard errors homoskedastic, uncorrelated errors. With heteroskedasticity the coefficients stay unbiased and consistent but are no longer efficient, and the usual standard errors are wrong, so use robust (White) standard errors or weighted least squares.',
      ['And if the errors are autocorrelated, as in overlapping returns?', 'What does multicollinearity do to your estimates?']
    ),
    q(
      'qr-s-variance',
      'statistics',
      'portfolio',
      'Two assets each have 20% volatility and a correlation of 0.5. What is the volatility of a 50/50 portfolio?',
      'Variance = 0.25 x 0.04 + 0.25 x 0.04 + 2 x 0.25 x 0.5 x 0.04 = 0.03, volatility about 17.3%.',
      ['What if the correlation is zero? (about 14.1%)', 'At what correlation is there no diversification benefit?']
    ),
    q(
      'qr-s-sharpe',
      'statistics',
      'backtesting',
      'A strategy has an annualised Sharpe ratio of 1 measured over four years of daily data. Is that statistically significant?',
      'The t-statistic of the mean return is roughly Sharpe x sqrt(years) = 1 x 2 = 2, so borderline at the 5% level before any adjustment. If this strategy was the best of many that were tried, it is not significant after correcting for multiple testing.',
      ['How do you annualise a daily Sharpe ratio? (times the square root of 252)', 'How many years would you need for a t-statistic of 3 at Sharpe 1? (9)']
    ),
    q(
      'qr-r-backtest',
      'research',
      'backtesting',
      'You find a signal with a great backtest. What do you check before you believe it?',
      'Look-ahead bias (data timestamps, restated fundamentals), survivorship bias in the universe, how many variants were tried (multiple testing), transaction costs, market impact and capacity, performance out of sample and in different periods, sensitivity to parameters, whether the return is a known factor in disguise, and whether there is an economic reason for it to exist.',
      ['How would you split the data to test it?', 'It works in the US but not in Europe. What do you conclude?']
    ),
    q(
      'qr-r-overfit',
      'research',
      'regression',
      'What is overfitting, and how do you control it when you have little data, as in finance?',
      'Fitting noise instead of signal: good in-sample fit, poor out of sample. Controls: simple models with few parameters, regularisation, cross-validation that respects time order (walk-forward, purged and embargoed folds), a final untouched hold-out, limiting and recording the number of trials, and priors from economic reasoning.',
      ['Why can you not use ordinary k-fold cross-validation on time series?']
    ),
    q(
      'qr-r-stationarity',
      'research',
      'regression',
      'Why do we model returns instead of prices?',
      'Prices are non-stationary (close to a random walk), so regressions of prices on prices give spurious relationships. Returns are roughly stationary, with a stable mean and variance, which the usual statistics need. Cointegration is the exception where a combination of prices is stationary.',
      ['How would you test whether a series is stationary?']
    ),
    q(
      'qr-i-rolling',
      'implementation',
      'backtesting',
      'How would you compute a 20-day rolling mean of returns for 3,000 stocks over 10 years efficiently, and what would you test?',
      'Keep a dates by stocks matrix and use a cumulative sum (or a library rolling window), which is linear in the number of observations instead of recomputing each window. Handle missing values and stocks that list or delist. Tests: compare against a naive loop on a small sample, check the first 19 rows are empty, and make sure the value on day t uses data up to day t only.',
      ['Where could look-ahead slip into this calculation?']
    ),
    q(
      'qr-fit',
      'fit',
      'backtesting',
      'Tell me about a research project you did. What was the question, and what would you do differently?',
      'No single right answer. Strong: a clear question, the data and method, a result with its uncertainty, what did not work, and an honest account of the limits.',
      ['What was the weakest part of that analysis?']
    ),
  ],
  topics: [T.probability, T.statistics, T.regression, T.backtesting, T.portfolio, T.returns],
  maxTurns: 10,
  voice: 'measured',
  draft: true,
};

const quantDeveloper: Track = {
  id: 'quant-developer',
  path: 'quant',
  title: 'Quant Developer',
  subtitle: 'Algorithms, low-latency systems and correct code',
  persona: {
    role: 'a lead engineer on the trading systems team of a market-making firm',
    candidateRole: 'a quantitative developer internship',
    style:
      'Practical. Asks the candidate to describe solutions in words or short pseudocode, then pushes on complexity, edge cases and how they would test it. Dislikes buzzwords without numbers.',
  },
  stages: [
    { id: 'algorithms', title: 'Algorithms and data structures', goal: 'Right tool, right complexity, edge cases.', turns: 3 },
    { id: 'systems', title: 'Systems and performance', goal: 'Do they know where latency comes from and how to measure it?', turns: 3 },
    { id: 'correctness', title: 'Correctness and testing', goal: 'Do they write code that can be trusted with money?', turns: 2 },
    { id: 'math', title: 'Quick math', goal: 'Basic probability and estimation.', turns: 1 },
    { id: 'fit', title: 'Engineering story', goal: 'Ownership and debugging method.', turns: 1 },
  ],
  rubric: [
    crit(
      'algorithms',
      'Algorithms and data structures',
      0.3,
      'Chooses suitable structures, states time and space complexity, handles edge cases.',
      'Brute force only, cannot state complexity.',
      'Finds a working approach, misses the optimal one or an edge case.',
      'Optimal approach, correct complexity, edge cases named before being asked.'
    ),
    crit(
      'systems',
      'Systems and performance',
      0.25,
      'Understands memory, caches, concurrency, networking and how to measure performance.',
      'No model of what makes code slow.',
      'Knows the concepts, cannot apply them to a concrete design.',
      'Reasons from hardware up, measures with percentiles, names trade-offs.'
    ),
    crit(
      'correctness',
      'Correctness and testing',
      0.2,
      'Thinks about invariants, failure modes, determinism and tests.',
      'Does not mention testing or failure cases.',
      'Unit tests for the happy path only.',
      'Invariants, property or replay tests, failure handling, safe rollout.'
    ),
    COMMUNICATION(0.15),
    crit(
      'math',
      'Math basics',
      0.1,
      'Comfortable with simple probability and order-of-magnitude estimates.',
      'Cannot estimate or compute simple expectations.',
      'Gets there with a hint.',
      'Quick and correct.'
    ),
  ],
  bank: [
    q(
      'qd-a-twosum',
      'algorithms',
      'statistics',
      'Given an array of integers and a target, find whether two numbers sum to the target. What is your approach and its complexity?',
      'One pass with a hash set: for each x check whether target - x was seen. O(n) time, O(n) space. If the array is sorted, two pointers from both ends give O(n) time and O(1) space. Edge cases: duplicates, using the same element twice, overflow.',
      ['The array is sorted and memory is tight. What changes?', 'How would you return all pairs without duplicates?']
    ),
    q(
      'qd-a-orderbook',
      'algorithms',
      'market-making',
      'How would you design the data structure for a limit order book that needs fast add, cancel and best bid and offer?',
      'Per side, price levels in an ordered structure (a balanced tree or, for a bounded tick range, an array indexed by tick), each level a FIFO queue of orders (for example an intrusive doubly linked list). A hash map from order id to its node gives O(1) cancel. Keep a pointer to the best level so best bid and offer are O(1). Trade-off: the array is cache-friendly and O(1), the tree handles sparse prices.',
      ['What is the cost of a cancel in your design?', 'Which operations are the most frequent in practice, and does that change your choice?']
    ),
    q(
      'qd-a-binary',
      'algorithms',
      'mental-math',
      'About how many comparisons does binary search need on one million sorted items, and why?',
      'About 20, because 2 to the power 20 is 1,048,576. Each comparison halves the remaining range.',
      ['When is a linear scan faster than binary search in practice? (small arrays, cache and branch prediction)']
    ),
    q(
      'qd-s-latency',
      'systems',
      'statistics',
      'Your order gateway is too slow. Where can the latency come from, and how do you measure it?',
      'Network (hops, serialisation, kernel network stack), system calls and context switches, memory allocation and garbage, cache misses and poor data layout, lock contention, logging on the hot path. Measure with timestamps at each stage, report the distribution (median, 99th and 99.9th percentile), not the mean, under realistic load, and avoid coordinated omission.',
      ['Why percentiles and not the average?', 'What would you do about allocation on the hot path?']
    ),
    q(
      'qd-s-vector',
      'systems',
      'statistics',
      'In C++, why is iterating over a std::vector usually much faster than over a std::list, even though both are O(n)?',
      'A vector stores elements contiguously, so the hardware prefetcher and cache work in its favour; a list chases pointers to nodes scattered in memory and pays a cache miss per element, plus allocation overhead per node. Big-O hides the constant.',
      ['When would you still choose a list?']
    ),
    q(
      'qd-s-concurrency',
      'systems',
      'statistics',
      'What is a data race, and what options do you have to share data between a market data thread and a strategy thread?',
      'A data race is two threads accessing the same memory without synchronisation where at least one writes; in C++ it is undefined behaviour. Options: a mutex (simple, may block), atomics, a lock-free single-producer single-consumer ring buffer (common for this case), or message passing with ownership transfer. Watch for false sharing: keep the indices of the two threads on separate cache lines.',
      ['What is false sharing?']
    ),
    q(
      'qd-c-testing',
      'correctness',
      'backtesting',
      'How would you test a function that prices an option before it goes into production?',
      'Known values and limiting cases (zero volatility, deep in and out of the money, zero time), put-call parity, monotonicity in each input, comparison with an independent implementation, property-based tests over random inputs, behaviour on invalid inputs, numerical stability, and a regression suite replayed on historical inputs. Roll out behind a flag and compare with the old pricer in shadow mode.',
      ['What invariants should always hold?']
    ),
    q(
      'qd-c-determinism',
      'correctness',
      'backtesting',
      'Why does determinism matter in a trading system, and how do you get it?',
      'A deterministic system gives the same outputs for the same input sequence, which makes bugs reproducible by replaying recorded messages and makes backtest and production behave the same. Get it with a single-threaded event loop per strategy, timestamps taken from the input stream rather than the wall clock, seeded randomness, and no dependence on hash iteration order.',
      []
    ),
    q('qd-m-six', 'math', 'probability', 'On average, how many rolls of a die until you see a six?', '6. Geometric distribution with p = 1/6, mean 1/p.', ['And until you have seen every face at least once? (14.7)']),
    q(
      'qd-fit',
      'fit',
      'statistics',
      'Tell me about the hardest bug you have tracked down.',
      'No single right answer. Strong: a concrete system, a methodical narrowing down (reproduce, bisect, measure), the root cause, and what was changed so that it cannot return.',
      []
    ),
  ],
  topics: [T.probability, T.statistics, T.mentalMath, T.marketMaking, T.backtesting],
  maxTurns: 10,
  voice: 'brisk',
  draft: true,
};

const quantRisk: Track = {
  id: 'quant-risk',
  path: 'quant',
  title: 'Risk Quant',
  subtitle: 'VaR and expected shortfall, Greeks, credit and model validation',
  persona: {
    role: 'a director in the market risk methodology team of a bank',
    candidateRole: 'a quantitative risk analyst role',
    style:
      'Sceptical in a polite way. Asks what a number means, what it leaves out and how the candidate would explain it to a trader who disagrees.',
  },
  stages: [
    { id: 'measures', title: 'Risk measures', goal: 'VaR, expected shortfall, scaling and their limits.', turns: 3 },
    { id: 'sensitivities', title: 'Greeks and rates', goal: 'Sensitivities and what a hedged book still loses money on.', turns: 2 },
    { id: 'validation', title: 'Backtesting and model validation', goal: 'How do you know the model is wrong?', turns: 2 },
    { id: 'credit', title: 'Credit and stress', goal: 'Expected loss, stress testing versus VaR.', turns: 2 },
    { id: 'fit', title: 'Judgement', goal: 'Independence and communication under pushback.', turns: 1 },
  ],
  rubric: [
    crit(
      'risk_measures',
      'Risk measures',
      0.3,
      'Defines and computes VaR and expected shortfall, knows scaling rules and their assumptions.',
      'Cannot define VaR correctly.',
      'Computes parametric VaR, unclear on assumptions and limits.',
      'Correct numbers, explains tail risk, subadditivity and when square-root-of-time fails.'
    ),
    crit(
      'derivatives',
      'Sensitivities',
      0.2,
      'Greeks, duration and what they miss.',
      'Confuses the Greeks.',
      'Defines them, cannot explain the P&L of a hedged position.',
      'Explains gamma against theta, vega and second-order effects with numbers.'
    ),
    crit(
      'validation',
      'Statistics and model validation',
      0.25,
      'Backtesting, exceptions, distributional assumptions, data quality.',
      'No idea how a risk model is checked.',
      'Counts exceptions, no view on independence or power.',
      'Tests frequency and clustering, challenges assumptions, proposes benchmarks.'
    ),
    crit(
      'judgement',
      'Practical judgement',
      0.1,
      'Knows what the number is for, stress tests, limits and escalation.',
      'Treats the model output as the truth.',
      'Aware of limits but passive.',
      'Combines models with stress scenarios and holds a position under pushback.'
    ),
    COMMUNICATION(0.15),
  ],
  bank: [
    q(
      'rq-var-def',
      'measures',
      'risk',
      'What is value at risk? A desk holds a 100 million position with a daily volatility of 1%. What is the one-day 99% VaR assuming normal returns?',
      'VaR is the loss that will not be exceeded with a given confidence over a given horizon. 99% normal quantile is 2.33, so VaR is about 2.33 million. It says nothing about how large losses are beyond that level.',
      ['And the 10-day VaR? (times the square root of 10: about 7.4 million)', 'When does square-root-of-time scaling fail?']
    ),
    q(
      'rq-var-es',
      'measures',
      'risk',
      'What is expected shortfall, and why do many risk managers prefer it to VaR?',
      'Expected shortfall is the average loss in the cases beyond the VaR level. It looks into the tail and is subadditive (coherent): the ES of a portfolio is never more than the sum of the parts, which VaR can violate. It is harder to backtest because it is an average over rare events.',
      ['Give me an example where VaR is not subadditive.']
    ),
    q(
      'rq-var-methods',
      'measures',
      'risk',
      'Compare historical simulation, parametric and Monte Carlo VaR.',
      'Historical: replays past moves on the current portfolio; no distribution assumption, but limited to the window and slow to react. Parametric (variance-covariance): fast, assumes normality and linear exposures, poor for options. Monte Carlo: simulates risk factors from a chosen model and reprices; flexible for non-linear books, costly and exposed to model risk.',
      ['Which would you use for an options book, and why?']
    ),
    q(
      'rq-sens-gamma',
      'sensitivities',
      'options',
      'A trader is long options and delta-hedged. Where does the daily profit or loss come from?',
      'Roughly one half gamma times the squared move in the underlying, minus theta (time decay), plus vega times the change in implied volatility. Long gamma earns when realised volatility is above the implied volatility that was paid.',
      ['What is the break-even daily move?']
    ),
    q(
      'rq-sens-duration',
      'sensitivities',
      'fixed-income',
      'A bond has a modified duration of 5. Yields rise by 100 basis points. What happens to the price?',
      'It falls by about 5% (price change is roughly minus duration times the yield change). Convexity makes the true fall slightly smaller.',
      ['What is the DV01 of a 10 million position in that bond? (about 5,000 per basis point)']
    ),
    q(
      'rq-val-backtest',
      'validation',
      'risk',
      'You backtest a 99% one-day VaR over 250 trading days. How many exceptions do you expect, and when would you worry?',
      'Expected 2.5. In the Basel traffic-light approach up to 4 is the green zone, 5 to 9 yellow and 10 or more red. Also check that exceptions are not clustered in time, which would mean the model reacts too slowly to volatility.',
      ['You see zero exceptions in two years. Good news?']
    ),
    q(
      'rq-val-model',
      'validation',
      'statistics',
      'You are asked to validate a new pricing or risk model. What do you look at?',
      'Purpose and scope, assumptions and their fit to the product, data quality, implementation checks against an independent build, benchmarking against alternative models, sensitivity and stress behaviour, limiting cases, backtesting or P&L attribution, known weaknesses, and the limits or reserves needed where the model is weak.',
      ['The desk says the model is market standard. Does that end the discussion?']
    ),
    q(
      'rq-credit-el',
      'credit',
      'fixed-income',
      'A 10 million loan has a 2% probability of default and a loss given default of 40%. What is the expected loss? Why is that not the risk?',
      'Expected loss = PD x LGD x EAD = 0.02 x 0.4 x 10 million = 80,000. Expected loss is a cost that should be priced in; the risk is the unexpected loss, the variation around it, driven by default correlation and concentration.',
      ['What happens to portfolio risk if defaults become more correlated?']
    ),
    q(
      'rq-credit-stress',
      'credit',
      'risk',
      'Why do banks run stress tests when they already have VaR?',
      'VaR is based on a recent window and a confidence level, so it misses events outside the sample, changes in correlation, and liquidity drying up. Stress tests ask what the portfolio loses in specific severe but plausible scenarios, historical or hypothetical, without attaching a probability.',
      ['How would you design a stress scenario for a book that is long credit and short volatility?']
    ),
    q(
      'rq-fit',
      'fit',
      'risk',
      'A senior trader tells you your risk number is nonsense and wants the limit raised today. What do you do?',
      'No single right answer. Strong: listen and check whether the trader has a point (data, model limits), explain the number plainly, keep the limit until the case is made through the proper process, and escalate rather than give way to pressure.',
      []
    ),
  ],
  topics: [T.risk, T.options, T.fixedIncome, T.statistics, T.returns],
  maxTurns: 10,
  voice: 'measured',
  draft: true,
};

const quantDesk: Track = {
  id: 'quant-desk',
  path: 'quant',
  title: 'Desk Quant',
  subtitle: 'Derivatives pricing, numerical methods and working with traders',
  persona: {
    role: 'the head of the quantitative strats team on an equity derivatives desk',
    candidateRole: 'a desk quant (strats) analyst role',
    style:
      'Thinks like a trader with a PhD. Wants the intuition before the formula and asks what the candidate would tell a trader who needs an answer in five minutes.',
  },
  stages: [
    { id: 'pricing', title: 'Pricing fundamentals', goal: 'No-arbitrage, replication and risk-neutral pricing.', turns: 3 },
    { id: 'stochastic', title: 'Stochastic calculus', goal: 'Can they use Ito correctly?', turns: 2 },
    { id: 'numerics', title: 'Numerical methods', goal: 'Monte Carlo, trees, finite differences and their errors.', turns: 2 },
    { id: 'desk', title: 'Desk practice', goal: 'Hedging, the smile and P&L explain.', turns: 2 },
    { id: 'fit', title: 'Working with traders', goal: 'Speed, pragmatism and clear explanations.', turns: 1 },
  ],
  rubric: [
    crit(
      'pricing',
      'Pricing theory',
      0.3,
      'No-arbitrage, replication, Black-Scholes and stochastic calculus used correctly.',
      'Recites formulas, cannot explain where they come from.',
      'Knows the results, shaky on the derivation or the measure.',
      'Derives from replication, explains each term and the assumptions.'
    ),
    crit(
      'numerics',
      'Numerical methods',
      0.2,
      'Chooses a suitable method and understands convergence and error.',
      'Knows one method by name only.',
      'Can describe the methods, vague on error and cost.',
      'Picks the method by product and dimension, quantifies error, knows variance reduction.'
    ),
    crit(
      'desk_judgement',
      'Desk judgement',
      0.25,
      'Connects models to hedging, the volatility surface and daily P&L.',
      'Purely academic view.',
      'Knows the Greeks, cannot explain a P&L or a smile.',
      'Explains P&L by Greek, model limits and what to hedge with.'
    ),
    crit(
      'implementation',
      'Implementation',
      0.1,
      'Can describe how the pricing would be coded and checked.',
      'No implementation sense.',
      'Workable outline.',
      'Clear outline with tests and performance in mind.'
    ),
    COMMUNICATION(0.15),
  ],
  bank: [
    q(
      'dq-p-parity',
      'pricing',
      'options',
      'State put-call parity. A stock is at 100, rates are zero, and a one-year call struck at 100 costs 10. What is the put worth?',
      'C - P = S - K x exp(-rT). With zero rates and S = K, the put is worth the same as the call: 10. Parity follows from no-arbitrage: long call and short put replicate a forward.',
      ['The put trades at 12. What do you do?', 'Does parity depend on the model?']
    ),
    q(
      'dq-p-binomial',
      'pricing',
      'options',
      'A stock is at 100 and will be 110 or 90 in one period. Rates are zero. Price a call struck at 100. What is the hedge?',
      'Risk-neutral probability of up is 0.5, so the call is worth 0.5 x 10 = 5. Delta is (10 - 0) / (110 - 90) = 0.5: buy half a share against a short call. The real-world probability does not enter.',
      ['Why does the real-world probability of an up move not matter?']
    ),
    q(
      'dq-p-bs',
      'pricing',
      'options',
      'What are the assumptions of Black-Scholes, and what do N(d1) and N(d2) mean?',
      'Lognormal price with constant volatility, constant rates, continuous frictionless trading, no jumps, no arbitrage. N(d2) is the risk-neutral probability that the call finishes in the money; N(d1) is the delta of the call (for no dividends).',
      ['Which assumption fails most visibly in the market?', 'Why is the drift of the stock not in the formula?']
    ),
    q(
      'dq-s-ito',
      'stochastic',
      'returns',
      'S follows geometric Brownian motion, dS = mu S dt + sigma S dW. What is the dynamics of S squared?',
      'By Ito: d(S^2) = 2S dS + (dS)^2 = (2 mu + sigma^2) S^2 dt + 2 sigma S^2 dW.',
      ['And of log S? (d log S = (mu - sigma^2 / 2) dt + sigma dW)', 'Where does the extra term come from?']
    ),
    q(
      'dq-s-riskneutral',
      'stochastic',
      'options',
      'Why do we price derivatives under the risk-neutral measure?',
      'Because a derivative that can be replicated by trading the underlying and cash must cost the same as the replicating portfolio, whatever investors expect or prefer. Under the risk-neutral measure every traded asset grows at the risk-free rate, and the price is the discounted expected payoff. It is a calculation device that follows from no-arbitrage, not a forecast.',
      ['What breaks if the market is incomplete?']
    ),
    q(
      'dq-n-mc',
      'numerics',
      'risk',
      'How does the error of a Monte Carlo price shrink with the number of paths, and how can you reduce it without more paths?',
      'The standard error falls with one over the square root of the number of paths: four times the paths for half the error. Variance reduction: antithetic variates, control variates (for example a geometric Asian option for an arithmetic one), importance sampling, quasi-random sequences.',
      ['How would you compute a delta in Monte Carlo?']
    ),
    q(
      'dq-n-methods',
      'numerics',
      'options',
      'When would you use a finite-difference grid, a tree, or Monte Carlo?',
      'Grids and trees work well in one or two dimensions and handle early exercise naturally. Monte Carlo scales to many underlyings and path-dependent payoffs, but early exercise needs regression methods such as Longstaff-Schwartz and Greeks are noisier.',
      ['How would you price an American put?']
    ),
    q(
      'dq-d-smile',
      'desk',
      'options',
      'Why is there a volatility smile or skew, and how do models deal with it?',
      'The market does not believe in constant volatility: fat tails, jumps, demand for downside protection, and volatility that rises when prices fall. Local volatility models fit the surface exactly but give unrealistic forward smiles; stochastic volatility models give better dynamics but fit less exactly; many desks combine them.',
      ['Which model would you use for a barrier option, and why does the choice matter?']
    ),
    q(
      'dq-d-pnl',
      'desk',
      'options',
      'A trader says yesterday the book lost money and the Greeks do not explain it. How do you investigate?',
      'P&L explain: delta, gamma, vega, theta, rates, dividends and new trades. Check the unexplained remainder for large moves where second-order and cross terms (vanna, volga) matter, marking changes in the surface, bad market data, booking errors and model changes.',
      []
    ),
    q(
      'dq-fit',
      'fit',
      'options',
      'A trader needs a price for an unusual payoff in ten minutes and your model for it is not finished. What do you do?',
      'No single right answer. Strong: bound the price with simple replication or a conservative approximation, say clearly what is uncertain and add a margin for it, agree limits on size, and follow up with the proper model.',
      []
    ),
  ],
  topics: [T.options, T.returns, T.risk, T.probability, T.fixedIncome],
  maxTurns: 10,
  voice: 'measured',
  draft: true,
};

// ---------------------------------------------------------------------------
// Private Equity
// ---------------------------------------------------------------------------

const peFit: Track = {
  id: 'pe-fit',
  path: 'pe',
  title: 'PE Fit and deal experience',
  subtitle: 'Why PE, your deals and how you think as an investor',
  persona: {
    role: 'a partner at a mid-market buyout fund',
    candidateRole: 'an associate role',
    style:
      'Relaxed on the surface, listening for whether the candidate thinks like an owner or like an adviser. Interrupts long answers with "so would you have invested?"',
  },
  stages: [
    { id: 'motivation', title: 'Why private equity', goal: 'Real reasons and an understanding of the job.', turns: 2 },
    { id: 'deal', title: 'Deal walk-through', goal: 'Can they tell a deal as an investor, not as a process manager?', turns: 3 },
    { id: 'investor', title: 'Investor mindset', goal: 'Do they have a view on what makes a good business?', turns: 2 },
    { id: 'self', title: 'Self-awareness', goal: 'Strengths, weaknesses and how they work with management teams.', turns: 2 },
  ],
  rubric: [
    crit(
      'motivation',
      'Motivation',
      0.25,
      'Specific, credible reasons for the buy side and for this kind of fund.',
      'Wants "the next step" or better hours.',
      'Sensible reasons, not tied to own experience.',
      'Reasons rooted in own experience, realistic about the job.'
    ),
    crit(
      'deal_story',
      'Deal experience',
      0.3,
      'Explains a transaction with its investment merits, risks, valuation and outcome.',
      'Lists process steps and own tasks only.',
      'Describes the business and the deal, no view on merits.',
      'Thesis, key risks, valuation logic and a clear own opinion.'
    ),
    crit(
      'investor_mindset',
      'Investor mindset',
      0.2,
      'Thinks about downside, cash generation, management and exit.',
      'Thinks only about the transaction fee or the model.',
      'Names upside drivers, light on downside.',
      'Starts from what can go wrong and what one has to believe.'
    ),
    COMMUNICATION(0.15),
    crit(
      'self_awareness',
      'Self-awareness',
      0.1,
      'Honest about gaps and how they are being closed.',
      'No weakness, or a disguised strength.',
      'Real weakness, no evidence of working on it.',
      'Real weakness with concrete steps and feedback received.'
    ),
  ],
  bank: [
    q(
      'pf-why',
      'motivation',
      'pe-model',
      'Why private equity, and why now?',
      'No single right answer. Strong: wanting to own decisions and live with the outcome, interest in how businesses improve over several years, grounded in specific deal or work experience, and a realistic picture of the associate job (modelling, diligence, portfolio work).',
      ['What will you miss about your current job?', 'What kind of fund fits you: large-cap, mid-market, growth? Why?']
    ),
    q(
      'pf-deal',
      'deal',
      'deal-evaluation',
      'Walk me through a deal or a company analysis you have worked on. You can change the names.',
      'The interviewer cannot verify the facts and must not add any. Judge the shape: what the business does and how it makes money, why it was attractive, the main risks, how it was valued and financed, the outcome, and the candidate\'s own role and opinion.',
      ['Would you have invested your own money at that price?', 'What was the one thing you had to believe for it to work?', 'What did the model get wrong?']
    ),
    q(
      'pf-good-business',
      'investor',
      'deal-evaluation',
      'What makes a business a good investment for a buyout fund?',
      'Recurring or predictable cash flow, a defensible market position and pricing power, low capital intensity, a fragmented market or clear levers for improvement, a strong management team, and a believable exit, all at a price that leaves a margin of safety.',
      ['Name an industry you would avoid and why.', 'Would you rather buy a great business at a full price or an average one cheaply?']
    ),
    q(
      'pf-idea',
      'investor',
      'deal-evaluation',
      'Pitch me a type of company you would like to buy. No need for a real name.',
      'No single right answer and the interviewer must not confirm facts about real companies. Strong: a clear thesis, how value is created, the two or three risks that matter, and what would be checked in diligence.',
      ['What would make you walk away?']
    ),
    q(
      'pf-weakness',
      'self',
      'pe-model',
      'What would your last manager say you need to work on?',
      'No single right answer. Strong: a real development point with an example and what has been done about it.',
      ['How do you react when a chief executive twice your age disagrees with your analysis?']
    ),
  ],
  topics: [T.peModel, T.dealEval, T.peReturns],
  maxTurns: 9,
  voice: 'warm',
  draft: true,
};

const peTechnicals: Track = {
  id: 'pe-technicals',
  path: 'pe',
  title: 'PE Technicals',
  subtitle: 'LBO mechanics, returns maths, debt and fund economics',
  persona: {
    role: 'a principal at a mid-market buyout fund',
    candidateRole: 'an associate role',
    style: 'Brisk and exact. Moves from mechanics to "what does that do to the IRR?" within one follow-up.',
  },
  stages: [
    { id: 'mechanics', title: 'LBO mechanics', goal: 'Sources and uses, the debt schedule, how the model hangs together.', turns: 3 },
    { id: 'returns', title: 'Returns', goal: 'Drivers, quick IRR maths, sensitivities.', turns: 3 },
    { id: 'debt', title: 'Debt and structure', goal: 'Instruments, covenants and what lenders care about.', turns: 2 },
    { id: 'fund', title: 'Fund economics', goal: 'Fees, carry and what they do to incentives.', turns: 1 },
  ],
  rubric: [
    crit(
      'lbo_mechanics',
      'LBO mechanics',
      0.35,
      'Sources and uses, debt schedule, cash sweep and the links between statements.',
      'Cannot lay out the steps of an LBO.',
      'Knows the steps, loses track on fees, cash sweep or rollover.',
      'Complete and correct, including the less common items.'
    ),
    crit(
      'valuation',
      'Accounting and valuation',
      0.25,
      'Enterprise to equity bridge, purchase price, accounting effects of the deal.',
      'Basic errors in the bridge.',
      'Right on standard cases.',
      'Right on non-standard items and explains why.'
    ),
    crit(
      'returns',
      'Return drivers',
      0.2,
      'IRR and MOIC rules of thumb, attribution and sensitivities.',
      'Cannot relate MOIC and IRR.',
      'Knows the rules, slow on sensitivities.',
      'Immediate and can say which lever matters most in a given case.'
    ),
    crit('structure', 'Structure', 0.1, 'Ordered, step-by-step answers.', 'No visible order; jumps between steps.', 'Mostly ordered, loses the thread on longer answers.', 'Consistently top-down and lands on a conclusion.'),
    COMMUNICATION(0.1),
  ],
  bank: [
    q(
      'pt-walk',
      'mechanics',
      'lbo',
      'Walk me through a basic LBO model.',
      'Set the purchase price and the sources and uses (debt tranches, sponsor equity, fees, refinanced debt). Project the operating model to free cash flow. Build the debt schedule with interest and repayment from cash flow. Assume an exit multiple and year, compute exit equity after remaining net debt, then MOIC and IRR. Run sensitivities on entry price, leverage, growth and exit multiple.',
      ['What goes into the uses side?', 'How does a cash sweep work?']
    ),
    q(
      'pt-rollover',
      'mechanics',
      'lbo',
      'Management rolls over 10% of their equity in the deal. Where does that show up, and why does the sponsor want it?',
      'It appears as a source of funds (rollover equity) and reduces the cash equity the sponsor has to put in; management owns part of the new company. The sponsor wants it for alignment: management keeps money at risk alongside the fund.',
      []
    ),
    q(
      'pt-drivers',
      'returns',
      'pe-returns',
      'What are the sources of returns in an LBO, and which do you trust most?',
      'EBITDA growth (revenue and margin), multiple expansion, and debt paydown or cash generation; dividends along the way add to returns. Growth and cash generation are under some control; multiple expansion depends on the market at exit, so a prudent case assumes exit at or below the entry multiple.',
      ['A deal makes 3x and two thirds of it comes from multiple expansion. How do you judge it?']
    ),
    q(
      'pt-irr',
      'returns',
      'pe-returns',
      'Quick maths. What IRR is 2x in five years? 3x in five years? 2x in three years?',
      'About 15%, about 25%, about 26%.',
      ['And 2.5x in five years? (about 20%)', 'Why does a dividend recap raise IRR more than MOIC?']
    ),
    q(
      'pt-recap',
      'returns',
      'pe-returns',
      'What is a dividend recapitalisation, and what does it do to returns?',
      'The company raises new debt and pays the proceeds to shareholders. The fund gets cash back early, which raises IRR because of the time value of money, while MOIC changes little; it also takes money off the table. The company carries more leverage and risk.',
      []
    ),
    q(
      'pt-debt',
      'debt',
      'levfin',
      'What types of debt might you see in a buyout, from most senior to most junior, and how do they differ?',
      'Revolving credit facility and senior secured term loans (lowest cost, floating rate, first lien, covenants or covenant-lite), second lien, senior unsecured or high-yield bonds (fixed rate, bullet, incurrence covenants), mezzanine or PIK notes (highest cost, may include warrants). Unitranche combines senior and junior into one loan from a private credit lender. Cost and flexibility rise with risk.',
      ['What is the difference between maintenance and incurrence covenants?', 'What is PIK interest and when would you use it?']
    ),
    q(
      'pt-leverage',
      'debt',
      'levfin',
      'How do you decide how much debt a company can carry?',
      'Start from the cash flow: stability, cash conversion, capex and working capital needs, cyclicality. Look at leverage and interest cover against comparable deals and what lenders will offer, and test a downside case to see whether the company still services its debt and stays within covenants.',
      []
    ),
    q(
      'pt-fund',
      'fund',
      'pe-model',
      'Explain "2 and 20" and how a hurdle rate and catch-up work.',
      'A management fee of around 2% a year on committed (later invested) capital and carried interest of 20% of profits. Investors first get their capital back plus a preferred return, commonly 8% a year; then the manager receives most or all distributions until it has 20% of total profits (catch-up); after that profits split 80/20.',
      ['How does carry change the incentives of the manager near the end of a fund?']
    ),
  ],
  topics: [T.lbo, T.peReturns, T.levfin, T.peModel, T.valuation],
  maxTurns: 9,
  voice: 'brisk',
  draft: true,
};

const peCase: Track = {
  id: 'pe-case',
  path: 'pe',
  title: 'PE Case',
  subtitle: 'An investment case on a made-up company: thesis, risks, price, recommendation',
  persona: {
    role: 'a principal at a mid-market buyout fund running a case interview',
    candidateRole: 'an associate role',
    style:
      'Gives a short description of a made-up company and then lets the candidate lead. Answers questions for more information with plausible made-up data, clearly as part of the case. Ends by asking for a yes or no and a price.',
  },
  stages: [
    { id: 'brief', title: 'Case brief', goal: 'Present the case; see what the candidate asks for first.', turns: 1 },
    { id: 'business', title: 'Business and market', goal: 'Quality of the business, market, customers, competition.', turns: 2 },
    { id: 'thesis', title: 'Investment thesis', goal: 'How would the fund make money?', turns: 2 },
    { id: 'risks', title: 'Risks and diligence', goal: 'What can go wrong and what must be checked?', turns: 2 },
    { id: 'recommendation', title: 'Valuation and recommendation', goal: 'A price, a structure and a clear decision.', turns: 2 },
  ],
  rubric: [
    crit(
      'thesis',
      'Investment thesis',
      0.3,
      'A clear view of how value is created and what has to be true.',
      'No thesis; lists facts.',
      'A thesis without the levers quantified.',
      'Two or three levers, rough numbers, the key belief stated.'
    ),
    crit(
      'business_analysis',
      'Business and market analysis',
      0.25,
      'Understands the business model, unit economics, customers and competition; asks for the right data.',
      'Asks nothing or only generic questions.',
      'Covers the standard checklist.',
      'Goes straight to what drives this particular business.'
    ),
    crit(
      'risk',
      'Risks and diligence',
      0.2,
      'Identifies the risks that matter and how to test or mitigate them.',
      'No risks, or a generic list.',
      'Relevant risks, no plan to test them.',
      'Ranks risks, proposes diligence and structural protection.'
    ),
    crit(
      'valuation',
      'Valuation and returns',
      0.15,
      'Forms a view on price and returns from the case numbers.',
      'No view on price.',
      'A multiple without support.',
      'Price tied to returns and downside, with sensible leverage.'
    ),
    crit(
      'recommendation',
      'Recommendation',
      0.1,
      'Commits to a decision and conditions.',
      'Will not commit.',
      'Commits, conditions unclear.',
      'Clear yes or no, price, and what would change it.'
    ),
  ],
  bank: [
    q(
      'pc-software',
      'brief',
      'deal-evaluation',
      'Case, with a made-up company. A Swiss software firm sells scheduling software to physiotherapy and dental practices. Revenue 50 million francs, growing 10% a year, 95% of it recurring subscriptions, EBITDA margin 30%. The founder owns 100% and wants to sell a majority. The asking price is 14 times EBITDA. How do you think about this?',
      'EBITDA is 15 million, so the ask is an enterprise value of 210 million. Strong answers ask for churn and net revenue retention, customer concentration, pricing power, market share and competition, the founder\'s role after the deal and the depth of management, R&D needs, and cash conversion. Thesis levers: price increases, cross-selling (payments, billing), expansion into neighbouring countries or professions, add-on acquisitions. Risks: dependence on the founder, a larger competitor, growth limits in a small home market, a high entry multiple with exit multiple risk. A sensible view links price to returns: at 14x with moderate leverage the return needs growth to carry on and the exit multiple to hold.',
      [
        'Churn is 4% a year and the largest customer is under 1% of revenue. Does that change your view?',
        'The founder wants to stay as chief executive and keep 30%. Good or bad?',
        'What is the most you would pay, and why?',
      ]
    ),
    q(
      'pc-distributor',
      'brief',
      'deal-evaluation',
      'Case, with a made-up company. A German distributor of industrial fasteners has revenue of 200 million euros, flat for three years, an EBITDA margin of 8%, and its top three customers make up 45% of sales. A corporate owner is selling it at 6 times EBITDA. Is this interesting?',
      'EBITDA is 16 million, enterprise value 96 million. Strong answers probe customer concentration and contract terms, gross margin and pricing against suppliers and customers, working capital (inventory is the main asset), cyclicality, why the parent is selling and what a stand-alone cost base looks like. Thesis levers: procurement and pricing, working capital release, add-ons in a fragmented market, digital ordering. Risks: losing a top customer, carve-out costs, cyclical end markets, low margin for error. A low multiple is not cheap if earnings are fragile; structure matters (moderate leverage, a transitional services agreement with the seller).',
      ['One of the top three customers has a contract ending next year. What do you do?', 'How much debt would you put on this business?']
    ),
    q(
      'pc-clinics',
      'brief',
      'deal-evaluation',
      'Case, with a made-up company. A group of 40 veterinary clinics in France has grown by buying two or three clinics a year. Revenue 80 million euros, EBITDA margin 18%. The seller is another fund, asking 13 times EBITDA. What do you want to know?',
      'EBITDA is 14.4 million, enterprise value about 187 million. Strong answers separate organic growth from acquired growth, ask about like-for-like clinic performance, the retention of vets after acquisition and how they are paid, the price paid for add-ons against the platform multiple, integration, the pipeline of further clinics, and regulation of ownership. Thesis: multiple arbitrage on add-ons plus central purchasing and services. Risks: the previous owner has already taken the easy gains, staff shortages and wage inflation, paying a full price for acquired EBITDA that is adjusted upward, and dependence on continued acquisitions.',
      ['Reported EBITDA includes 3 million of "run-rate" earnings from clinics bought this year. How do you treat that?', 'What does the previous fund know that you do not?']
    ),
  ],
  topics: [T.dealEval, T.peReturns, T.lbo, T.peModel],
  maxTurns: 9,
  voice: 'warm',
  draft: true,
};

const pePaperLbo: Track = {
  id: 'pe-paper-lbo',
  path: 'pe',
  title: 'Paper LBO',
  subtitle: 'A full paper LBO in your head: entry, exit, MOIC and IRR in under ten minutes',
  persona: {
    role: 'a vice president at a buyout fund',
    candidateRole: 'an associate role',
    style:
      'Reads the numbers once, slowly, and repeats them on request. Lets the candidate work without interruption, then asks for each intermediate number and what drives the result. Notices how long the candidate takes.',
  },
  stages: [
    { id: 'setup', title: 'Setup', goal: 'Give the case; does the candidate organise the numbers before calculating?', turns: 1 },
    { id: 'entry', title: 'Entry', goal: 'Purchase price, debt and equity.', turns: 1 },
    { id: 'exit', title: 'Exit', goal: 'Exit value, remaining debt, exit equity.', turns: 2 },
    { id: 'returns', title: 'Returns', goal: 'MOIC and IRR, with a sense check.', turns: 2 },
    { id: 'interpretation', title: 'Interpretation', goal: 'Where did the return come from and what would break it?', turns: 2 },
  ],
  rubric: [
    crit(
      'method',
      'Setup and method',
      0.25,
      'Lays out entry, exit and returns in order before calculating.',
      'Starts calculating at random.',
      'Right steps, needs prompting between them.',
      'States the plan, then executes it without prompting.'
    ),
    crit(
      'accuracy',
      'Numerical accuracy',
      0.35,
      'Entry and exit equity, MOIC and IRR are right.',
      'Several wrong numbers, or no result.',
      'One slip, corrected after a hint.',
      'All numbers right the first time.'
    ),
    crit(
      'speed',
      'Speed and efficiency',
      0.15,
      'Uses round numbers and rules of thumb, does not get lost in detail.',
      'Very slow or stuck on arithmetic.',
      'Finishes with pauses and restarts.',
      'Fluent, uses shortcuts such as the rule of 72.'
    ),
    crit(
      'interpretation',
      'Interpretation',
      0.15,
      'Explains the drivers of the return and the sensitivities.',
      'Cannot say where the return comes from.',
      'Names the drivers without sizes.',
      'Sizes each driver and names the biggest risk to the return.'
    ),
    COMMUNICATION(0.1),
  ],
  bank: [
    ...PAPER_LBO_CASES.map((c) =>
      q(c.id, 'setup', 'lbo', paperLboPrompt(c), paperLboReference(c), [
        'How much of the return comes from growth, from the multiple and from paying down debt?',
        'What happens to the IRR if the exit takes two years longer at the same value?',
        'What is the lowest exit multiple at which you still get your money back?',
      ])
    ),
    q(
      'plbo-rules',
      'returns',
      'pe-returns',
      'Without a calculator, how do you get from a MOIC to an IRR?',
      'Rules of thumb: 2x in 3 years is about 26%, 2x in 5 years about 15%, 2.5x in 5 years about 20%, 3x in 5 years about 25%. The rule of 72: money doubles in roughly 72 divided by the rate in years.',
      []
    ),
  ],
  topics: [T.lbo, T.peReturns, T.mentalMath],
  maxTurns: 8,
  voice: 'measured',
  draft: true,
};

export const TRACKS: Record<TrackId, Track> = {
  ib,
  'quant-researcher': quantResearcher,
  'quant-trader': quantTrader,
  'quant-developer': quantDeveloper,
  'quant-risk': quantRisk,
  'quant-desk': quantDesk,
  'pe-fit': peFit,
  'pe-technicals': peTechnicals,
  'pe-case': peCase,
  'pe-paper-lbo': pePaperLbo,
};

export const TRACK_IDS = Object.keys(TRACKS) as TrackId[];

// Second round of questions (bankExtra.ts), appended so that the first-round order, and with it
// the questions of a candidate's first mock, stays the same.
for (const id of TRACK_IDS) TRACKS[id].bank.push(...EXTRA_BANK[id]);

export function isTrackId(x: unknown): x is TrackId {
  return typeof x === 'string' && Object.prototype.hasOwnProperty.call(TRACKS, x);
}

export function tracksOfPath(path: PathId): Track[] {
  return TRACK_IDS.map((id) => TRACKS[id]).filter((t) => t.path === path);
}

/** Track a v1 path maps to when the app only knows the path. */
export const DEFAULT_TRACK: Record<PathId, TrackId> = { ib: 'ib', quant: 'quant-trader', pe: 'pe-technicals' };

/** Candidate answers in a short mock (free tier and the 4-week sprint). */
export const SHORT_TURNS = 6;

export function turnBudget(track: Track, length: 'short' | 'full'): number {
  return length === 'short' ? Math.min(SHORT_TURNS, track.maxTurns) : track.maxTurns;
}

/**
 * Bank items the interviewer should draw on in mock number n. Rotates through the bank per stage,
 * so the first and a later mock ask different questions on the same rubric.
 */
export function bankForMock(track: Track, mockNumber: number, perStage = 2): BankItem[] {
  const n = Math.max(1, Math.floor(mockNumber)) - 1;
  const out: BankItem[] = [];
  for (const stage of track.stages) {
    const items = track.bank.filter((b) => b.stage === stage.id);
    if (items.length === 0) continue;
    const take = Math.min(perStage, items.length);
    for (let i = 0; i < take; i++) out.push(items[(n * take + i) % items.length]);
  }
  // Case tracks need exactly one case, not two.
  if (track.id === 'pe-case' || track.id === 'pe-paper-lbo') {
    const first = track.stages[0].id;
    const cases = track.bank.filter((b) => b.stage === first);
    const chosen = cases[n % cases.length];
    return [chosen, ...out.filter((b) => b.stage !== first)];
  }
  return out;
}
