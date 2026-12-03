// Quant core, second wave: returns, random walks, volatility drag, CAPM, the frontier,
// Monte Carlo and tail risk. Topic list inspired by a public quant roadmap; every lesson,
// number and explanation here is original. Numeric answers are recomputed by scripts/verify-answers.ts.
import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const QUANT_ROADMAP_UNITS: Unit[] = [
  {
    id: 'q7',
    title: 'Returns, random walks and volatility',
    description: 'Simple and log returns, discounting, random walks, the square-root rule and volatility drag',
    level: 'intermediate',
    draft: true,
    lessons: [
      lesson('q7-l1', 'Returns and discounting', [
        num('A stock moves from 80 to 92. What is the simple return in %?', 15, '(92 − 80) / 80 = 12 / 80 = 15%.', {
          unit: '%',
          tolerance: 0.01,
        }),
        num(
          'Same move from 80 to 92. What is the log return in %? Round to 2 decimals.',
          13.98,
          'ln(92 / 80) = ln(1.15) = 13.98%. Log returns sit a bit below simple returns for gains.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Why do quants prefer log returns when chaining many periods?',
          [
            'Log returns of consecutive periods simply add up',
            'Log returns are always larger than simple returns',
            'Log returns can never be negative',
            'Log returns ignore compounding',
          ],
          0,
          'ln(P2 / P0) = ln(P2 / P1) + ln(P1 / P0). Simple returns have to be multiplied instead.'
        ),
        num(
          'A stock rises 25% and then falls 20%. What is the total simple return in %?',
          0,
          '1.25 × 0.80 = 1.00, so you are back where you started. Adding +25 and −20 would wrongly suggest +5%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Three daily log returns: +5%, −3% and +4%. What is the total log return in %?',
          6,
          'Log returns add: 5 − 3 + 4 = 6%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Turn a total log return of 6% into a simple return in %. Round to 2 decimals.',
          6.18,
          'e^0.06 − 1 = 6.18%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'You receive 2,000 in 3 years. The yearly rate is 6%. What is it worth today? Round to whole units.',
          1679,
          '2,000 / 1.06³ = 2,000 / 1.191 = 1,679.',
          { tolerance: 1 }
        ),
        num(
          'You invest 5,000 at 4% a year, compounded monthly, for 2 years. What is it worth then? Round to whole units.',
          5416,
          '5,000 × (1 + 0.04 / 12)^24 = 5,416. Monthly compounding beats yearly (5,408) slightly.',
          { tolerance: 1 }
        ),
        num(
          'You invest 1,000 at 5% with continuous compounding for 4 years. What is it worth then? Round to whole units.',
          1221,
          '1,000 × e^(0.05 × 4) = 1,000 × e^0.2 = 1,221.',
          { tolerance: 1 }
        ),
        match(
          'Match each term with its formula.',
          [
            ['Simple return', '(P1 − P0) / P0'],
            ['Log return', 'ln(P1 / P0)'],
            ['Discount factor', '1 / (1 + r)^t'],
            ['Continuous growth', 'e^(rt)'],
          ],
          'Simple returns are what you earn in percent. Log returns are the continuous rate that produces the same move.'
        ),
      ]),
      lesson('q7-l2', 'Expected value and random walks', [
        num(
          'You pay 3 to roll a fair die and receive the number shown. What is your expected profit per game?',
          0.5,
          'The average roll is (1 + 2 + … + 6) / 6 = 3.5, so the profit is 3.5 − 3 = 0.5.',
          { tolerance: 0.01 }
        ),
        num(
          'A wheel has 38 slots. A bet of 1 on one slot pays 35 to 1. What is the expected profit per bet, in cents? Round to 2 decimals.',
          -5.26,
          'EV = (1 / 38) × 35 − (37 / 38) × 1 = −2 / 38 = −0.0526, a loss of 5.26 cents per bet.',
          { tolerance: 0.01 }
        ),
        mc(
          'What does the law of large numbers tell a casino?',
          [
            'Over many bets, the average result per bet gets close to the expected value',
            'Every single bet is won by the house',
            'Losses become impossible after enough bets',
            'Players lose faster when they bet more often',
          ],
          0,
          'Single bets are noisy. Across thousands of them the average converges to the edge, which is what the casino lives on.'
        ),
        num(
          'Each day a walk moves +1 or −1 with equal chance. What is the expected position after 100 days?',
          0,
          'Each step has mean 0, so the sum of 100 steps has mean 0.',
          { tolerance: 0.01 }
        ),
        num(
          'Same walk. What is the standard deviation of the position after 100 days?',
          10,
          'Each step has variance 1. Variances of independent steps add to 100, and √100 = 10.',
          { tolerance: 0.01 }
        ),
        num(
          'Now the walk moves +1 with 55% and −1 with 45%. What is the expected position after 200 steps?',
          20,
          'Mean per step = 0.55 − 0.45 = 0.1. Over 200 steps: 200 × 0.1 = 20. That is the drift.',
          { tolerance: 0.01 }
        ),
        num(
          'Same biased walk. What is the standard deviation after 200 steps? Round to 2 decimals.',
          14.07,
          'Variance per step = 1 − 0.1² = 0.99. Total variance 200 × 0.99 = 198, √198 = 14.07.',
          { tolerance: 0.01 }
        ),
        num(
          'Daily vol is 1.2%. With the square-root rule, what is the vol over 21 trading days, in %? Round to 2 decimals.',
          5.5,
          '1.2% × √21 = 1.2 × 4.583 = 5.50%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'By what factor must the horizon grow to double the spread of a random walk?',
          4,
          'Spread grows with √T. Doubling it needs √k = 2, so k = 4.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'Which assumption is behind the square-root-of-time rule?',
          [
            'Returns are independent from period to period with constant variance',
            'Returns are always positive',
            'Prices follow a straight line',
            'Volatility rises every day',
          ],
          0,
          'With trends or mean reversion in returns, or changing volatility, the √T scaling breaks.'
        ),
      ]),
      lesson('q7-l3', 'Volatility and volatility drag', [
        num(
          'Four daily returns: +1%, −1%, +2%, −2%. What is the sample standard deviation (divide by n − 1) in %? Round to 2 decimals.',
          1.83,
          'Mean = 0. Squares sum to 1 + 1 + 4 + 4 = 10. 10 / 3 = 3.33, √3.33 = 1.83%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Daily vol is 1.5%. Annualise it with 252 trading days, in %. Round to 2 decimals.',
          23.81,
          '1.5% × √252 = 1.5 × 15.87 = 23.81%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Annual vol is 32%. What is the weekly vol with 52 weeks a year, in %? Round to 2 decimals.',
          4.44,
          '32% / √52 = 32 / 7.211 = 4.44%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Average yearly return is 10% and vol is 30%. Estimate the compounded growth rate with μ − σ²/2, in %.',
          5.5,
          '0.10 − 0.30² / 2 = 0.10 − 0.045 = 5.5%. The gap of 4.5 points is the volatility drag.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'You start with 100, gain 50%, then lose 50%. What do you end with?',
          75,
          '100 × 1.5 × 0.5 = 75. The average return is 0%, yet you lost a quarter.',
          { tolerance: 0.01 }
        ),
        num(
          'Same two periods. What is the compounded return per period in %? Round to 2 decimals.',
          -13.4,
          '√0.75 − 1 = 0.866 − 1 = −13.40% per period.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Two funds both average 8% a year. Fund A has 10% vol, fund B has 40% vol. Which compounds faster?',
          ['Fund A', 'Fund B', 'Both the same', 'It depends only on fees'],
          0,
          'Growth ≈ μ − σ²/2: A gives 8 − 0.5 = 7.5%, B gives 8 − 8 = 0%.'
        ),
        num(
          'An asset averages 12.5% a year. At what vol does its compounded growth fall to zero, in %?',
          50,
          'μ = σ²/2, so σ² = 0.25 and σ = 50%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'An asset has μ = 8% and σ = 20%. You hold it at 3x leverage with free financing. What is the compounded growth rate in %?',
          6,
          'μ = 24%, σ = 60%. 0.24 − 0.36 / 2 = 6%, the same as unlevered (8 − 2 = 6%). Leverage tripled the risk for no extra growth.',
          { unit: '%', tolerance: 0.01 }
        ),
        match(
          'Match each term with its meaning.',
          [
            ['Volatility', 'Standard deviation of returns'],
            ['Variance', 'Volatility squared'],
            ['Volatility drag', 'Gap between average return and compounded growth'],
            ['Annualising', 'Scaling by the square root of periods per year'],
          ],
          'Drag is roughly half the variance, so it grows fast as volatility rises.'
        ),
      ]),
    ],
  },
  {
    id: 'q8',
    title: 'Correlation, CAPM and the frontier',
    description: 'Covariance and correlation, diversification, the efficient frontier, beta and the CAPM',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('q8-l1', 'Correlation and diversification', [
        num(
          'Two assets have a covariance of 0.006 and vols of 20% and 15%. What is their correlation?',
          0.2,
          'ρ = cov / (σ₁σ₂) = 0.006 / (0.20 × 0.15) = 0.006 / 0.03 = 0.2.',
          { tolerance: 0.01 }
        ),
        num(
          'Correlation is 0.6, vols are 25% and 10%. What is the covariance, as a decimal?',
          0.015,
          'cov = ρσ₁σ₂ = 0.6 × 0.25 × 0.10 = 0.015.',
          { tolerance: 0.0001 }
        ),
        num(
          'Two assets each have 30% vol and zero correlation. You hold 50/50. What is the portfolio vol in %? Round to 2 decimals.',
          21.21,
          'Variance = 0.25 × 0.09 + 0.25 × 0.09 = 0.045. √0.045 = 21.21%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same two assets, but now with correlation 1. What is the 50/50 portfolio vol in %?',
          30,
          'With perfect correlation vol is just the weighted average: 30%. No diversification at all.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Ten uncorrelated assets each have 20% vol. You hold them equally. What is the portfolio vol in %? Round to 2 decimals.',
          6.32,
          'σ / √N = 20 / √10 = 6.32%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Four assets, each 20% vol, every pair correlated at 0.5, equal weights. What is the portfolio vol in %? Round to 2 decimals.',
          15.81,
          'Variance = σ²(1/N + (1 − 1/N)ρ) = 0.04 × (0.25 + 0.375) = 0.025. √0.025 = 15.81%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Now hold a huge number of such assets with 20% vol and pairwise correlation 0.25. What vol is left, in %?',
          10,
          'As N grows, variance tends to ρσ² = 0.25 × 0.04 = 0.01, so vol tends to 10%. That floor is market risk.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Two return series have a correlation of 0. What does that tell you?',
          [
            'There is no linear relationship, but a non-linear link is still possible',
            'The series are fully independent',
            'One series always rises when the other falls',
            'Both have zero volatility',
          ],
          0,
          'If y = x² with x symmetric around 0, the correlation is 0 although y is fully determined by x.'
        ),
        mc(
          'What tends to happen to correlations between risky assets in a crash?',
          [
            'They rise, so diversification helps least when it is needed most',
            'They fall to zero',
            'They turn strongly negative',
            'They stay exactly the same',
          ],
          0,
          'Stress tests should use crisis correlations, not calm-period averages.'
        ),
        match(
          'Match each correlation case with what it means for a two-asset portfolio.',
          [
            ['ρ = 1', 'No diversification benefit'],
            ['ρ = 0', 'Risk falls, but cannot reach zero with long positions'],
            ['ρ = −1', 'The right weights remove all risk'],
            ['Covariance', 'ρ × σ₁ × σ₂'],
          ],
          'The lower the correlation, the more two assets offset each other.'
        ),
      ]),
      lesson('q8-l2', 'The efficient frontier', [
        order(
          'Put the steps to build a mean-variance efficient frontier in order.',
          [
            'Estimate expected returns for each asset',
            'Estimate the covariance matrix',
            'For each target return, find the weights with the least variance',
            'Plot volatility against return and keep the upper branch',
          ],
          'The frontier is the set of portfolios with the lowest risk for each level of return.'
        ),
        num(
          'Asset A has 30% vol, asset B 15% vol, correlation 0. What weight in A gives the minimum-variance portfolio, in %?',
          20,
          'w_A = σ_B² / (σ_A² + σ_B²) = 0.0225 / 0.1125 = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Asset A has 20% vol, asset B 10% vol, correlation 0.5. What is the minimum-variance weight in A, in %?',
          0,
          'w_A = (σ_B² − ρσ_Aσ_B) / (σ_A² + σ_B² − 2ρσ_Aσ_B) = (0.01 − 0.01) / 0.03 = 0. Adding A no longer lowers risk.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same vols, but correlation 0.8. What is the minimum-variance weight in A, in %? Round to 1 decimal.',
          -33.3,
          '(0.01 − 0.016) / (0.05 − 0.032) = −0.006 / 0.018 = −33.3%. You short A to hedge B.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What does a negative weight in an optimal portfolio mean?',
          ['You sell the asset short', 'You hold no position', 'The asset has a negative return', 'The optimiser failed'],
          0,
          'Without a no-short constraint, optimisers often short assets that are highly correlated with better ones.'
        ),
        mc(
          'A portfolio sits below the upper branch of the frontier. What is wrong with it?',
          [
            'Another portfolio offers more return for the same risk',
            'It has negative volatility',
            'It must contain short positions',
            'Nothing, every point is equally good',
          ],
          0,
          'Only the upper branch is efficient. Points below it are dominated.'
        ),
        num(
          'The best risky portfolio returns 10% with 16% vol, the risk-free rate is 2%. You target 8% vol by mixing it with cash. What return do you expect, in %?',
          6,
          'You put 8 / 16 = 50% in the risky portfolio: 2 + 0.5 × (10 − 2) = 6%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'What is the Sharpe ratio of any mix on that line?',
          0.5,
          '(10 − 2) / 16 = 0.5. Mixing with cash scales risk and excess return together, so the Sharpe ratio stays the same.',
          { tolerance: 0.01 }
        ),
        num(
          'You want 14% expected return on that same line. What weight in the risky portfolio do you need, in %?',
          150,
          '(14 − 2) / (10 − 2) = 1.5, so 150%: you borrow 50% at the risk-free rate.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Why do raw mean-variance weights often look extreme?',
          [
            'Small errors in expected returns get amplified into big positions',
            'Covariances are always zero',
            'The maths only works for two assets',
            'Volatility cannot be estimated',
          ],
          0,
          'Practitioners shrink estimates, cap weights or use risk parity to tame this.'
        ),
      ]),
      lesson('q8-l3', 'Beta and the CAPM', [
        num(
          'A stock has a covariance with the market of 0.03. Market vol is 20%. What is its beta?',
          0.75,
          'β = cov / σ_m² = 0.03 / 0.04 = 0.75.',
          { tolerance: 0.01 }
        ),
        num(
          'A stock has 36% vol, market vol is 15%, correlation is 0.5. What is its beta?',
          1.2,
          'β = ρ × σ_s / σ_m = 0.5 × 36 / 15 = 1.2.',
          { tolerance: 0.01 }
        ),
        num(
          'Risk-free rate 3%, expected market return 8%, beta 1.2. What return does the CAPM predict, in %?',
          9,
          '3 + 1.2 × (8 − 3) = 9%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'That stock actually returned 11% in a year when the market made 8%. What was its alpha in %?',
          2,
          'Expected from beta: 9%. Alpha = 11 − 9 = 2%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'You hold 60% in a stock with beta 1.5 and 40% in a stock with beta 0.5. What is the portfolio beta?',
          1.1,
          'Betas average by weight: 0.6 × 1.5 + 0.4 × 0.5 = 0.9 + 0.2 = 1.1.',
          { tolerance: 0.01 }
        ),
        num(
          'You own 5m of stock with beta 1.4. How much index future notional do you short to be market-neutral, in millions?',
          7,
          '5m × 1.4 = 7m. After the hedge only the stock-specific risk is left.',
          { tolerance: 0.01 }
        ),
        num(
          'Same stock: beta 1.2, market vol 15%, own vol 36%. What share of its variance is market risk, in %?',
          25,
          'Market variance = 1.2² × 0.15² = 0.0324. Total = 0.36² = 0.1296. 0.0324 / 0.1296 = 25%, which equals ρ².',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Which risk does the CAPM say is rewarded with extra expected return?',
          ['Market (systematic) risk', 'Stock-specific risk', 'Total volatility', 'Liquidity risk only'],
          0,
          'Specific risk can be diversified away for free, so the market does not pay for bearing it.'
        ),
        mc(
          'Under the CAPM, what is the expected return of an asset with beta 0?',
          ['The risk-free rate', 'Zero', 'The market return', 'It cannot be known'],
          0,
          'E[R] = r_f + 0 × (market premium) = r_f, even if the asset itself is volatile.'
        ),
        match(
          'Match each term with its meaning.',
          [
            ['Alpha', 'Return beyond what beta explains'],
            ['Beta', 'Sensitivity to market moves'],
            ['Market risk premium', 'Expected market return minus the risk-free rate'],
            ['Idiosyncratic risk', 'Risk that diversification removes'],
          ],
          'Quant funds sell alpha. Beta is cheap to get from an index fund.'
        ),
      ]),
    ],
  },
  {
    id: 'q9',
    title: 'Simulation and tail risk',
    description: 'Monte Carlo, fat tails and VaR in practice',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('q9-l1', 'Monte Carlo simulation', [
        order(
          'Put the steps of a Monte Carlo pricing run in order.',
          [
            'Choose a model for the returns',
            'Fix the random seed',
            'Simulate many paths',
            'Compute the payoff on each path',
            'Average the payoffs and report the standard error',
          ],
          'Discount the average for a price. The standard error tells you how much to trust it.'
        ),
        num(
          'You run 10,000 paths. The payoffs have a standard deviation of 20. What is the standard error of the mean?',
          0.2,
          'SE = s / √n = 20 / 100 = 0.2.',
          { tolerance: 0.001 }
        ),
        num(
          'You want to cut that standard error from 0.2 to 0.05. How many paths do you need?',
          160000,
          'SE falls with √n. Four times smaller needs 4² = 16 times more paths: 160,000.',
          { tolerance: 1 }
        ),
        mc(
          'Why do you fix the random seed in a simulation?',
          [
            'So that results can be reproduced and compared exactly',
            'So that the result becomes more accurate',
            'So that fewer paths are needed',
            'So that the random numbers are truly random',
          ],
          0,
          'With the same seed, a change in the result comes from your code change and not from noise.'
        ),
        num(
          'You drop 10,000 random points in a unit square. 7,850 land inside the quarter circle. What is your estimate of π?',
          3.14,
          'The quarter circle covers π / 4 of the square. 4 × 7,850 / 10,000 = 3.14.',
          { tolerance: 0.001 }
        ),
        num(
          'You estimate a 2% loss probability from 5,000 paths. What is its standard error, in %? Round to 2 decimals.',
          0.2,
          'SE = √(p(1 − p) / n) = √(0.02 × 0.98 / 5,000) = 0.198%, about 0.20%. Rare events need many paths.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What do antithetic variates do?',
          [
            'Pair each random draw z with −z to reduce variance',
            'Remove the drift from the model',
            'Replace random numbers with a fixed grid of values',
            'Double the volatility of each path',
          ],
          0,
          'The pairs offset each other’s noise, so you get a tighter estimate for the same work.'
        ),
        num(
          'One-step price: S0 = 100, drift 0, σ = 20%, T = 1. S = S0 × e^(−σ²/2 + σz). What is S for z = 1? Round to 2 decimals.',
          119.72,
          'Exponent = −0.02 + 0.2 = 0.18. 100 × e^0.18 = 119.72.',
          { tolerance: 0.01 }
        ),
        num(
          'Same model with z = −1. What is S? Round to 2 decimals.',
          80.25,
          'Exponent = −0.02 − 0.2 = −0.22. 100 × e^(−0.22) = 80.25. The −σ²/2 term keeps the expected price at 100.',
          { tolerance: 0.01 }
        ),
        mc(
          'A simulation gives a mean of 5.0 with a standard error of 0.1. What is the 95% confidence interval?',
          ['About 4.8 to 5.2', 'About 4.9 to 5.1', 'About 4.0 to 6.0', 'Exactly 5.0'],
          0,
          '5.0 ± 1.96 × 0.1 ≈ 4.8 to 5.2.'
        ),
      ]),
      lesson('q9-l2', 'Fat tails', [
        num(
          'Under a normal distribution, what is the chance of a move bigger than 3 standard deviations in either direction, in %? Round to 2 decimals.',
          0.27,
          'P(|Z| > 3) = 2 × 0.00135 = 0.27%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num('What is the kurtosis of a normal distribution?', 3, 'Kurtosis 3 is the benchmark. Excess kurtosis subtracts it.', {
          tolerance: 0.01,
        }),
        num(
          'Daily returns show a kurtosis of 9. What is the excess kurtosis?',
          6,
          '9 − 3 = 6. Large positive excess kurtosis means fat tails.',
          { tolerance: 0.01 }
        ),
        mc(
          'What does it mean that returns have fat tails?',
          [
            'Extreme moves happen more often than a normal distribution predicts',
            'Returns are always positive',
            'Volatility is constant',
            'The average return is high',
          ],
          0,
          'Normal models then understate the risk of large losses.'
        ),
        num(
          'Under a normal model, how many trading days pass on average between down days worse than −3 standard deviations? Round to whole days.',
          741,
          'P(Z < −3) = 0.00135, and 1 / 0.00135 = 741 days, about three years. Real markets see such days far more often.',
          { tolerance: 2 }
        ),
        num(
          'A Student t distribution with ν degrees of freedom has excess kurtosis 6 / (ν − 4). What is it for ν = 6?',
          3,
          '6 / (6 − 4) = 3. The fewer the degrees of freedom, the fatter the tails.',
          { tolerance: 0.01 }
        ),
        num(
          'A Student t distribution has variance ν / (ν − 2). What is the variance for ν = 4?',
          2,
          '4 / 2 = 2. To use it as a return model with a given vol, you rescale it first.',
          { tolerance: 0.01 }
        ),
        mc(
          'How often should a 6-standard-deviation daily drop occur if returns were normal?',
          [
            'Practically never, yet markets have had several',
            'About once a year',
            'About once a month',
            'Every few days',
          ],
          0,
          'The normal model puts it at roughly once in millions of years. Crashes like 1987 show the model is wrong in the tails.'
        ),
        mc(
          'Which chart best shows whether a return series has fatter tails than the normal?',
          ['A QQ plot against the normal', 'A pie chart of returns', 'A bar chart of trading volume', 'A line chart of prices'],
          0,
          'On a QQ plot, fat tails show up as points bending away from the straight line at both ends.'
        ),
        match(
          'Match each term with its meaning.',
          [
            ['Kurtosis', 'How heavy the tails are'],
            ['Skewness', 'How lopsided the distribution is'],
            ['QQ plot', 'Compares sample quantiles with model quantiles'],
            ['Student t', 'Heavy-tailed alternative to the normal'],
          ],
          'Equity returns usually show negative skew and positive excess kurtosis.'
        ),
      ]),
      lesson('q9-l3', 'VaR in practice', [
        num(
          'You have 500 days of P&L history. How many days lie beyond the 99% VaR?',
          5,
          '1% of 500 = 5. The historical VaR sits at the boundary of the 5 worst days.',
          { tolerance: 0.01 }
        ),
        num(
          'A 4m position has daily vol 1.5%. What is the 1-day 95% VaR under normality, in thousands? Round to 1 decimal.',
          98.7,
          'z(95%) = 1.645. 1.645 × 1.5% × 4m = 98.7 thousand.',
          { tolerance: 0.1 }
        ),
        num(
          'You backtest a 99% VaR over 250 days. How many exceptions do you expect?',
          2.5,
          '1% × 250 = 2.5 days with a loss bigger than VaR.',
          { tolerance: 0.01 }
        ),
        mc(
          'Your 99% VaR was exceeded on 10 of the last 250 days. What do you conclude?',
          [
            'The model likely understates risk',
            'The model is working as designed',
            'The model is too conservative',
            'The desk made too much money',
          ],
          0,
          'You expect about 2.5. Ten is far too many and points to fat tails or a regime change.'
        ),
        num(
          'Two desks each have a VaR of 3m. Under normality with zero correlation, what is the combined VaR in millions? Round to 2 decimals.',
          4.24,
          '√(3² + 3²) = √18 = 4.24m. Diversification saves 1.76m against simple addition.',
          { tolerance: 0.01 }
        ),
        num(
          'Same two desks with correlation 1. What is the combined VaR in millions?',
          6,
          'Perfect correlation: VaRs just add, 3 + 3 = 6m.',
          { tolerance: 0.01 }
        ),
        mc(
          'Two portfolios have the same 99% VaR of 1m. What can still differ?',
          [
            'How big the losses beyond VaR are, so look at expected shortfall too',
            'Nothing, they carry identical risk',
            'Only their average return',
            'Only their trading costs',
          ],
          0,
          'VaR says where the tail starts, not how deep it goes. One portfolio might lose 1.1m in a bad case, the other 10m.'
        ),
        num(
          'The 5 losses beyond VaR were 12, 9, 8, 7 and 4 (millions). What is the expected shortfall in millions?',
          8,
          'ES is the average loss in the tail: (12 + 9 + 8 + 7 + 4) / 5 = 8m.',
          { tolerance: 0.01 }
        ),
        num(
          'A 1-day 99% VaR is 2m. Scale it to 10 days with the square-root rule, in millions. Round to 2 decimals.',
          6.32,
          '2 × √10 = 6.32m. Fat tails and autocorrelation can make the real 10-day risk bigger.',
          { tolerance: 0.01 }
        ),
        order(
          'Put the steps of historical-simulation VaR in order.',
          [
            'Collect past daily changes of each risk factor',
            'Apply each past day’s changes to today’s portfolio',
            'Revalue the portfolio in every scenario',
            'Sort the simulated P&L',
            'Read the loss at the chosen percentile',
          ],
          'No distribution is assumed, but the result only knows the crises that are in your window.'
        ),
      ]),
    ],
  },
];
