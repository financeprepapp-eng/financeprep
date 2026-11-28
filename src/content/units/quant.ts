import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const QUANT_UNITS: Unit[] = [
  {
    id: 'q1',
    title: 'Probability and combinatorics',
    description: 'Counting, conditional probability, expected value',
    draft: true,
    lessons: [
      lesson('q1-l1', 'Counting and basic probability', [
        num('You flip two fair coins. What is the probability of two heads?', 0.25, '1/2 × 1/2 = 1/4 = 0.25.', { tolerance: 0.001 }),
        num(
          'You roll two fair dice. What is the probability the sum is 7? (decimal)',
          0.1667,
          '6 of 36 outcomes sum to 7: 6/36 = 1/6 ≈ 0.167.',
          { tolerance: 0.005 }
        ),
        mc(
          'What is the probability of at least one six in four rolls of a die?',
          ['About 0.52', 'About 0.67', 'Exactly 0.5', 'About 0.17'],
          0,
          'Use the complement: 1 − (5/6)⁴ ≈ 1 − 0.482 = 0.518.'
        ),
        num('In how many ways can you arrange 5 different books on a shelf?', 120, '5! = 5 × 4 × 3 × 2 × 1 = 120.'),
        num('How many ways can you choose 2 people from 6?', 15, 'C(6,2) = 6 × 5 / 2 = 15.'),
      ]),
      lesson('q1-l2', 'Conditional probability', [
        match(
          'Match each term',
          [
            ['Independent', 'One event does not change the other’s probability'],
            ['Mutually exclusive', 'The events cannot both happen'],
            ['Complement', 'Everything that is not A'],
            ['Conditional', 'Probability of A given that B happened'],
          ],
          'Careful: mutually exclusive events (with nonzero probability) are never independent.'
        ),
        num(
          'A family has two children and at least one is a boy. What is the probability both are boys? (decimal)',
          0.3333,
          'Outcomes with at least one boy: BB, BG, GB. Only BB works: 1/3.',
          { tolerance: 0.005 }
        ),
        num(
          '1% of people have a disease. A test catches 90% of cases and gives 10% false positives. You test positive. Probability you have it? (decimal)',
          0.0833,
          'Bayes: 0.01 × 0.9 = 0.009 true positives, 0.99 × 0.1 = 0.099 false positives. 0.009 / 0.108 ≈ 0.083.',
          { tolerance: 0.005 }
        ),
        mc(
          'A and B are independent. What is P(A and B)?',
          ['P(A) × P(B)', 'P(A) + P(B)', 'P(A) / P(B)', 'P(A) + P(B) − 1'],
          0,
          'That is the definition of independence.'
        ),
      ]),
      lesson('q1-l3', 'Expected value', [
        num('What is the expected value of one roll of a fair die?', 3.5, '(1 + 2 + 3 + 4 + 5 + 6) / 6 = 3.5.', { tolerance: 0.001 }),
        num(
          'A game: win $10 with probability 0.3, otherwise lose $5. What is the expected value?',
          -0.5,
          '0.3 × 10 − 0.7 × 5 = 3 − 3.5 = −0.5. Do not play.',
          { unit: '$', tolerance: 0.001 }
        ),
        num('On average, how many flips of a fair coin until the first head?', 2, 'Geometric distribution: 1 / p = 1 / 0.5 = 2.', {
          tolerance: 0.001,
        }),
        num(
          'How many sixes do you expect in 12 rolls of a die?',
          2,
          'Linearity of expectation: 12 × 1/6 = 2.',
          { tolerance: 0.001 }
        ),
        mc(
          'Linearity of expectation says E[X + Y] = E[X] + E[Y]. When does it hold?',
          ['Always, even if X and Y are dependent', 'Only if X and Y are independent', 'Only for normal distributions', 'Only for positive values'],
          0,
          'This makes many interview puzzles easy: split the count into simple indicator variables.'
        ),
      ]),
    ],
  },
  {
    id: 'q2',
    title: 'Statistics and linear algebra',
    description: 'Moments, distributions, vectors and matrices',
    draft: true,
    lessons: [
      lesson('q2-l1', 'Describing data', [
        num('What is the mean of 2, 4, 6, 8?', 5, '(2 + 4 + 6 + 8) / 4 = 5.', { tolerance: 0.001 }),
        num(
          'What is the (population) variance of 2, 4, 6, 8?',
          5,
          'Squared deviations from 5: 9, 1, 1, 9. Average = 20 / 4 = 5.',
          { tolerance: 0.001 }
        ),
        mc(
          'Which measure is most robust to outliers?',
          ['Median', 'Mean', 'Variance', 'Range'],
          0,
          'One huge value moves the mean a lot but the median barely.'
        ),
        match(
          'Match each statistic',
          [
            ['Mean', 'The average value'],
            ['Median', 'The middle value when sorted'],
            ['Standard deviation', 'Typical distance from the mean'],
            ['Correlation', 'Strength of a linear relation, from −1 to 1'],
          ],
          'Standard deviation is the square root of variance.'
        ),
      ]),
      lesson('q2-l2', 'Distributions', [
        mc(
          'About what share of a normal distribution lies within one standard deviation of the mean?',
          ['68%', '50%', '95%', '99.7%'],
          0,
          'The 68-95-99.7 rule: 1, 2 and 3 standard deviations.'
        ),
        num(
          'About how many standard deviations from the mean cover 95% of a normal distribution?',
          2,
          'Exactly 1.96, so “about 2”.',
          { tolerance: 0.05 }
        ),
        num(
          'X and Y are independent with variances 4 and 9. What is the variance of X + Y?',
          13,
          'For independent variables, variances add: 4 + 9 = 13. Standard deviations do not add.',
          { tolerance: 0.001 }
        ),
        mc(
          'What does the central limit theorem say?',
          [
            'Averages of many independent draws are roughly normal',
            'All data is normally distributed',
            'The mean equals the median',
            'Variance always shrinks to zero',
          ],
          0,
          'That is why sample means and many test statistics are close to normal for large samples.'
        ),
      ]),
      lesson('q2-l3', 'Vectors and matrices', [
        num('What is the dot product of (1, 2, 3) and (4, 5, 6)?', 32, '1×4 + 2×5 + 3×6 = 4 + 10 + 18 = 32.'),
        num('What is the determinant of [[2, 1], [1, 3]]?', 5, 'ad − bc = 2×3 − 1×1 = 5.'),
        mc(
          'When is a square matrix invertible?',
          ['When its determinant is not zero', 'When all entries are positive', 'When it is symmetric', 'Always'],
          0,
          'A zero determinant means the columns are linearly dependent.'
        ),
        mc(
          'What is an eigenvector v of matrix A?',
          ['A nonzero vector with Av = λv for some number λ', 'A row of A', 'A vector with length 1', 'The inverse of A'],
          0,
          'A only stretches it. Eigenvectors of a covariance matrix are the principal components.'
        ),
      ]),
    ],
  },
  {
    id: 'q3',
    title: 'Mental math and brain teasers',
    description: 'Fast arithmetic, estimation and classic puzzles',
    draft: true,
    lessons: [
      lesson('q3-l1', 'Mental math', [
        num('What is 15% of 240?', 36, '10% is 24, 5% is 12, total 36.'),
        num('What is 25 × 48?', 1200, '25 × 4 = 100, so 25 × 48 = 100 × 12 = 1,200.'),
        num('What is 99 × 99?', 9801, '(100 − 1)² = 10,000 − 200 + 1 = 9,801.'),
        num('What is 1/8 as a percent?', 12.5, '1/8 = 0.125 = 12.5%.', { unit: '%', tolerance: 0.01 }),
        num('What is 7³?', 343, '7 × 7 = 49, 49 × 7 = 343.'),
      ]),
      lesson('q3-l2', 'Estimation', [
        num('Estimate √50 to two decimals.', 7.07, '√49 = 7, and √50 ≈ 7 + 1/14 ≈ 7.07.', { tolerance: 0.02 }),
        num('Estimate 1.05¹⁰ to two decimals.', 1.63, 'Rule of 72 says doubling takes ~14 years, so 10 years ≈ 1.6. Exactly 1.629.', {
          tolerance: 0.02,
        }),
        num('What is 0.2 × 0.35?', 0.07, '2 × 35 = 70, then shift three decimal places: 0.070.', { tolerance: 0.0001 }),
        mc(
          'How should you approach “How many piano tuners are in Chicago?”',
          [
            'Break it into estimable parts and multiply',
            'Refuse to guess',
            'Give a precise number immediately',
            'Ask for internet access',
          ],
          0,
          'Population → households → share with pianos → tunings per year → tunings per tuner. State assumptions out loud.'
        ),
      ]),
      lesson('q3-l3', 'Brain teasers', [
        num(
          'A bat and a ball cost $1.10. The bat costs $1.00 more than the ball. How much is the ball?',
          0.05,
          'Ball = x, bat = x + 1. 2x + 1 = 1.10, so x = 0.05.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'At 3:15, what is the angle between the hour and minute hands, in degrees?',
          7.5,
          'Minute hand at 90°. Hour hand at 90° + 15 × 0.5° = 97.5°. Difference 7.5°.',
          { unit: '°', tolerance: 0.01 }
        ),
        num('100 people each shake hands once with everyone else. How many handshakes?', 4950, 'C(100,2) = 100 × 99 / 2 = 4,950.'),
        num('How many trailing zeros does 25! have?', 6, 'Count factors of 5: 25/5 = 5, 25/25 = 1, total 6.'),
        mc(
          'Monty Hall: you pick door 1, the host opens a goat door. Should you switch?',
          ['Yes, switching wins 2/3 of the time', 'No, it is 50/50', 'No, staying wins 2/3', 'It does not matter'],
          0,
          'Your first pick is right 1/3 of the time. The host’s choice gives information, so the other door wins 2/3.'
        ),
      ]),
    ],
  },
];

export const QUANT_TRADER_UNITS: Unit[] = [
  {
    id: 'qt1',
    title: 'Market making and EV games',
    description: 'Quoting, edge, inventory and betting games',
    draft: true,
    lessons: [
      lesson('qt1-l1', 'Bid, ask and edge', [
        match(
          'Match each trading term',
          [
            ['Bid', 'The price you are willing to buy at'],
            ['Ask (offer)', 'The price you are willing to sell at'],
            ['Edge', 'Expected profit versus fair value'],
            ['Inventory', 'The position you are carrying'],
          ],
          'A market maker earns edge on both sides and manages inventory risk.'
        ),
        num(
          'Fair value is 10. You quote 9.90 / 10.10 and someone buys from you at your ask. What is your edge per share?',
          0.1,
          'You sold at 10.10 something worth 10: edge 0.10.',
          { unit: '$', tolerance: 0.001 }
        ),
        mc(
          'You are already very long. How should you adjust your quotes?',
          ['Lower both bid and ask', 'Raise both bid and ask', 'Widen only the bid', 'Stop quoting forever'],
          0,
          'Skewing down makes you more likely to sell and less likely to buy more.'
        ),
        mc(
          'Someone keeps buying everything you offer. What should you suspect?',
          ['They know something: raise your fair value', 'You are making easy money', 'The market is closed', 'Your bid is too high'],
          0,
          'This is adverse selection. Informed flow should move your estimate.'
        ),
      ]),
      lesson('qt1-l2', 'Expected value games', [
        num('A game pays the value of one fair die roll in dollars. What is a fair price?', 3.5, 'E[roll] = 3.5.', {
          unit: '$',
          tolerance: 0.001,
        }),
        num(
          'Same game, but after the first roll you may reroll once and must keep the second. Fair price with optimal play?',
          4.25,
          'Reroll if the first roll is below 3.5 (1, 2, 3). Value = 1/2 × E[4,5,6] + 1/2 × 3.5 = 1/2 × 5 + 1.75 = 4.25.',
          { unit: '$', tolerance: 0.001 }
        ),
        num('A coin flip pays $2 on heads and $0 on tails. What is a fair price?', 1, '0.5 × 2 = 1.', { unit: '$', tolerance: 0.001 }),
        mc(
          'What does the Kelly criterion tell you?',
          [
            'Bet a bigger fraction when your edge is bigger, nothing when it is negative',
            'Always bet everything on positive EV',
            'Always bet the same amount',
            'Bet more after losses',
          ],
          0,
          'For an even-money bet with win probability p, Kelly bets 2p − 1 of your bankroll.'
        ),
      ]),
      lesson('qt1-l3', 'Making markets on anything', [
        num('Make a market on the sum of two dice. What is your fair value (midpoint)?', 7, 'E[sum] = 3.5 + 3.5 = 7.', {
          tolerance: 0.001,
        }),
        num('Fair value is 50 and you want to quote 2 wide on each side. What is your ask?', 52, 'Bid 48, ask 52.', { tolerance: 0.001 }),
        mc(
          'You are asked for a market on something you know little about. What do you do?',
          ['Quote wide, then tighten as you learn', 'Refuse to quote', 'Quote very tight to look confident', 'Quote only a bid'],
          0,
          'Width reflects uncertainty. Interviewers then trade with you and watch how you update.'
        ),
        order(
          'Order how to answer “make me a market”',
          ['Estimate a fair value', 'Decide a width based on uncertainty', 'Quote a bid and an ask', 'Update after each trade'],
          'Talk through each step out loud.'
        ),
      ]),
    ],
  },
  {
    id: 'qt2',
    title: 'Options intuition and greeks',
    description: 'Payoffs, put-call parity and the greeks',
    draft: true,
    lessons: [
      lesson('qt2-l1', 'Payoffs', [
        num('A put has a $50 strike. At expiry the stock is $42. What is the payoff?', 8, 'Put payoff = max(K − S, 0) = 8.', { unit: '$' }),
        num(
          'You paid $5 for a call with a $100 strike. At expiry the stock is $103. What is your profit?',
          -2,
          'Payoff 3 minus premium 5 = −2.',
          { unit: '$' }
        ),
        mc(
          'A long straddle (long call and long put, same strike) profits when…',
          ['The stock moves a lot in either direction', 'The stock stays still', 'Only the stock rises', 'Rates rise'],
          0,
          'It is a bet on volatility, not direction.'
        ),
        match(
          'Match each term (for a call)',
          [
            ['In the money', 'Strike below the stock price'],
            ['At the money', 'Strike about equal to the stock price'],
            ['Out of the money', 'Strike above the stock price'],
            ['Intrinsic value', 'max(S − K, 0)'],
          ],
          'For puts, in and out of the money are reversed.'
        ),
      ]),
      lesson('qt2-l2', 'Parity and pricing', [
        mc(
          'Which is put-call parity (European options, no dividends)?',
          ['C − P = S − PV(K)', 'C + P = S', 'C = P', 'C − P = K − S'],
          0,
          'A long call plus short put is a synthetic forward.'
        ),
        num(
          'S = 100, K = 100, interest rates are zero. The call costs 6. What should the put cost?',
          6,
          'C − P = S − K = 0, so P = C = 6.',
          { unit: '$', tolerance: 0.001 }
        ),
        mc(
          'Implied volatility rises. What happens to call and put prices?',
          ['Both rise', 'Both fall', 'Calls rise, puts fall', 'No change'],
          0,
          'More volatility means a fatter chance of big payoffs for both.'
        ),
        mc(
          'Generally, a longer time to expiry makes an option…',
          ['More valuable', 'Less valuable', 'Worthless', 'Equal to intrinsic value'],
          0,
          'More time, more chance to finish in the money (with a few exceptions, e.g. deep ITM European puts).'
        ),
      ]),
      lesson('qt2-l3', 'The greeks', [
        match(
          'Match each greek',
          [
            ['Delta', 'Option price change per $1 move in the stock'],
            ['Gamma', 'Change in delta per $1 move'],
            ['Theta', 'Value lost per day from time decay'],
            ['Vega', 'Sensitivity to volatility'],
          ],
          'Traders manage books mainly by delta, gamma and vega.'
        ),
        num('Roughly what is the delta of an at-the-money call?', 0.5, 'About 0.5 (a bit above with positive rates).', { tolerance: 0.05 }),
        num(
          'You are long 10 call contracts (100 shares each) with delta 0.5. How many shares do you short to be delta neutral?',
          500,
          '10 × 100 × 0.5 = 500 shares.'
        ),
        mc(
          'If you are long options, you are…',
          ['Long gamma and short theta', 'Short gamma and long theta', 'Short vega', 'Delta neutral by default'],
          0,
          'You pay time decay for the right to benefit from big moves.'
        ),
      ]),
    ],
  },
];

export const QUANT_RESEARCHER_UNITS: Unit[] = [
  {
    id: 'qr1',
    title: 'Regression and time series',
    description: 'OLS, interpretation, stationarity',
    draft: true,
    lessons: [
      lesson('qr1-l1', 'Linear regression', [
        mc(
          'What does ordinary least squares minimize?',
          ['The sum of squared residuals', 'The sum of residuals', 'The largest residual', 'The number of variables'],
          0,
          'Squaring punishes large errors and gives a closed-form solution.'
        ),
        num('A fitted model is y = 2 + 3x. What is the prediction at x = 4?', 14, '2 + 3 × 4 = 14.'),
        mc(
          'What does R² measure?',
          ['Share of the variance of y explained by the model', 'The slope', 'Whether the model is causal', 'The p-value'],
          0,
          'A high R² does not mean the model will predict well out of sample.'
        ),
        num(
          'A stock’s beta to the market is 1.2. The market rises 5%. What is the expected stock move from beta alone?',
          6,
          '1.2 × 5% = 6%.',
          { unit: '%', tolerance: 0.05 }
        ),
      ]),
      lesson('qr1-l2', 'Reading results', [
        match(
          'Match each regression output',
          [
            ['Coefficient', 'Effect of a one-unit change in x on y'],
            ['Residual', 'Actual minus predicted value'],
            ['t-statistic', 'Coefficient divided by its standard error'],
            ['p-value', 'Chance of a result this extreme if the true effect is zero'],
          ],
          'A |t| above about 2 is roughly significant at 5%.'
        ),
        mc(
          'Two predictors are highly correlated with each other. What is the problem?',
          ['Multicollinearity: unstable, noisy coefficients', 'Heteroskedasticity', 'Look-ahead bias', 'No problem at all'],
          0,
          'Predictions may still be fine, but individual coefficients are hard to trust.'
        ),
        mc(
          'Ice cream sales and shark attacks are correlated. What is the most likely explanation?',
          ['A common cause: summer weather', 'Ice cream causes attacks', 'Attacks cause ice cream sales', 'Pure coincidence'],
          0,
          'Correlation is not causation. Look for confounders.'
        ),
      ]),
      lesson('qr1-l3', 'Time series', [
        mc(
          'What is a (weakly) stationary series?',
          ['Mean, variance and autocorrelation do not change over time', 'A series that never moves', 'A series that always trends up', 'Any price series'],
          0,
          'Most models need stationary inputs, so quants model returns rather than prices.'
        ),
        num(
          'AR(1): x(t) = 0.5 × x(t−1) + noise, with mean-zero noise. If x(0) = 8, what is the expected x(2)?',
          2,
          'E[x1] = 4, E[x2] = 2. The series decays toward its mean of 0.',
          { tolerance: 0.001 }
        ),
        mc(
          'Stock prices behave roughly like a random walk. What does that suggest about returns?',
          ['They are close to unpredictable from past returns', 'They always mean-revert', 'They trend forever', 'They are constant'],
          0,
          'Any predictability that survives costs is rare and valuable: that is a signal.'
        ),
      ]),
    ],
  },
  {
    id: 'qr2',
    title: 'Signals and backtesting',
    description: 'Alpha, Sharpe ratio, biases and overfitting',
    draft: true,
    lessons: [
      lesson('qr2-l1', 'Signals', [
        match(
          'Match each term',
          [
            ['Alpha', 'Return not explained by known risk factors'],
            ['Sharpe ratio', 'Excess return per unit of volatility'],
            ['Drawdown', 'Loss from a peak to the following low'],
            ['Turnover', 'How much of the portfolio trades over a period'],
          ],
          'High turnover strategies need low trading costs to survive.'
        ),
        num(
          'A strategy returns 12% a year with 20% volatility. The risk-free rate is 2%. What is its Sharpe ratio?',
          0.5,
          '(12% − 2%) / 20% = 0.5.',
          { tolerance: 0.01 }
        ),
        mc(
          'A momentum signal bets that…',
          ['Recent winners keep outperforming for a while', 'Recent winners will crash', 'All stocks revert to the mean daily', 'Cheap stocks always win'],
          0,
          'Mean reversion is the opposite bet, usually on shorter horizons.'
        ),
      ]),
      lesson('qr2-l2', 'Backtesting', [
        order(
          'Put a sound backtest workflow in order',
          [
            'Write down the hypothesis',
            'Collect clean, point-in-time data',
            'Split into in-sample and out-of-sample',
            'Build the model on in-sample data only',
            'Test once on out-of-sample data, with costs',
          ],
          'Touching the out-of-sample set repeatedly turns it into in-sample.'
        ),
        mc(
          'Your backtest uses quarterly earnings on the period-end date, before they were published. What bias is this?',
          ['Look-ahead bias', 'Survivorship bias', 'Selection bias', 'No bias'],
          0,
          'Only use data as it was known at the time.'
        ),
        mc(
          'Your universe only contains companies that still exist today. What bias is this?',
          ['Survivorship bias', 'Look-ahead bias', 'Confirmation bias', 'Recency bias'],
          0,
          'Dead companies are missing, so returns look too good.'
        ),
        num(
          'Gross return 8% a year. You trade the full portfolio 10 times a year at 0.2% cost per full turnover. Net return?',
          6,
          'Costs = 10 × 0.2% = 2%. Net = 8% − 2% = 6%.',
          { unit: '%', tolerance: 0.05 }
        ),
      ]),
      lesson('qr2-l3', 'Overfitting', [
        num(
          'You test 100 random strategies with no real edge at 5% significance. How many look “significant” by luck, on average?',
          5,
          '100 × 5% = 5 false positives. Correct for multiple testing.'
        ),
        mc(
          'Which helps most against overfitting?',
          ['Fewer parameters and true out-of-sample tests', 'More parameters', 'Optimizing on all the data', 'Picking the best backtest'],
          0,
          'Also: economic rationale, cross-validation, and robustness to small changes.'
        ),
        num(
          'A strategy has a daily Sharpe ratio of 0.1. Roughly what is the annual Sharpe (252 trading days)?',
          1.59,
          'Multiply by √252 ≈ 15.87: 0.1 × 15.87 ≈ 1.59.',
          { tolerance: 0.05 }
        ),
      ]),
    ],
  },
];
