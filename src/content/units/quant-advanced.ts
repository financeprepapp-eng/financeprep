// Quant, intermediate to expert. Worked examples follow the research round 2
// (vault 10-Research, 2026-12-01). Every numeric answer is recomputed by scripts/verify-answers.ts.
// Regulation that changed in 2025/26 (FRTB dates, Basel III in the US) is left out of exercises.
import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const QUANT_ADVANCED_UNITS: Unit[] = [
  {
    id: 'q4',
    title: 'Probability in depth',
    description: 'Bayes, expected value tricks, Markov chains and random walks',
    level: 'intermediate',
    draft: true,
    lessons: [
      lesson('q4-l1', 'Bayes and conditional traps', [
        num(
          'A disease affects 2% of people. The test catches 90% of sick people and gives a false positive for 5% of healthy people. You test positive. What is the chance you are sick in %? Round to 1 decimal.',
          26.9,
          'P(sick and +) = 0.02 × 0.9 = 0.018. P(healthy and +) = 0.98 × 0.05 = 0.049. 0.018 / 0.067 = 26.9%. Answering 90% is the classic trap.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'A family has two children and at least one is a boy. What is the chance both are boys in %? Round to 1 decimal.',
          33.3,
          'Equally likely cases: BB, BG, GB. One of three is BB: 33.3%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Monty Hall: you pick one of 3 doors, the host opens an empty door and offers a switch. What is your chance of winning if you switch, in %? Round to 1 decimal.',
          66.7,
          'Your first pick wins 1/3 of the time. Switching wins whenever it was wrong: 2/3.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'You roll 4 dice. What is the chance of at least one six in %? Round to 1 decimal.',
          51.8,
          '1 − (5/6)⁴ = 51.8%. Use the complement for “at least one”.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'With 23 people, what is the chance that at least two share a birthday (365 days) in %? Round to 1 decimal.',
          50.7,
          '1 − (365 × 364 × … × 343) / 365²³ = 50.7%. Pairs grow fast: 23 people form 253 pairs.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Two events each have positive probability and are mutually exclusive. Are they independent?',
          ['No, never', 'Yes, always', 'Only if their probabilities are equal', 'Only if they sum to 1'],
          0,
          'If one happens, the other cannot, so knowing one changes the other: P(A and B) = 0 ≠ P(A) × P(B).'
        ),
        num(
          'One coin is fair, one has two heads. You pick one at random and flip heads. What is the chance it is the two-headed coin in %? Round to 1 decimal.',
          66.7,
          '(0.5 × 1) / (0.5 × 1 + 0.5 × 0.5) = 2/3.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Same coins. You flip heads twice in a row. Now what is the chance it is the two-headed coin in %?',
          80,
          '(0.5 × 1) / (0.5 × 1 + 0.5 × 0.25) = 0.8. Each head is new evidence.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'You draw 2 cards from a 52-card deck without replacement. What is the chance both are aces in %? Round to 2 decimals.',
          0.45,
          '4/52 × 3/51 = 0.45%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Two dice are rolled. The first shows 3. What is the chance the sum is 8 in %? Round to 1 decimal.',
          16.7,
          'The second die must show 5: 1/6. Conditioning removes the first die from the problem.',
          { unit: '%', tolerance: 0.1 }
        ),
      ]),
      lesson('q4-l2', 'Expected value tricks', [
        num(
          'Roll a fair 8-sided die. You may reroll once and must keep the second roll. What is the fair value of the game?',
          5.5,
          'A reroll is worth 4.5, so keep 5 or more. EV = ½ × 6.5 + ½ × 4.5 = 5.5. Using 4 as the cutoff is the classic mistake.',
          { tolerance: 0.01 }
        ),
        num(
          'Roll a 6-sided die up to 3 times. You may stop after any roll and keep it. What is the fair value? Round to 2 decimals.',
          4.67,
          'With 2 rolls left the game is worth 4.25, so keep a first roll of 5 or 6. EV = 2/6 × 5.5 + 4/6 × 4.25 = 4.67.',
          { tolerance: 0.01 }
        ),
        num(
          'An urn has 3 red and 2 blue balls. You draw without replacement until the first blue. How many draws do you expect?',
          2,
          'Expected reds before the first blue = r / (b + 1) = 3 / 3 = 1. Plus the blue itself: 2.',
          { tolerance: 0.01 }
        ),
        num(
          'How many fair coin flips do you expect until you see two heads in a row (HH)?',
          6,
          'First-step analysis gives 6. A miss after H sends you back to the start.',
          { tolerance: 0.01 }
        ),
        num(
          'How many flips do you expect until you see heads then tails (HT)?',
          4,
          'Once you have an H, a further H keeps you one step away, so HT comes faster than HH: 4.',
          { tolerance: 0.01 }
        ),
        num(
          'How many rolls of a die do you expect until you have seen all 6 faces? Round to 1 decimal.',
          14.7,
          '6 × (1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6) = 14.7, the coupon collector problem.',
          { tolerance: 0.1 }
        ),
        num(
          '10 people throw their hats in a pile and each picks one at random. How many do you expect to get their own hat?',
          1,
          'Each person has a 1/10 chance. By linearity: 10 × 1/10 = 1, for any number of people.',
          { tolerance: 0.01 }
        ),
        num(
          'Roll two dice and take the larger number. What is the expected value? Round to 2 decimals.',
          4.47,
          'P(max ≤ k) = (k/6)². Summing k × P(max = k) gives 161/36 = 4.47.',
          { tolerance: 0.01 }
        ),
        mc(
          'When does linearity of expectation hold?',
          ['Always, even for dependent variables', 'Only for independent variables', 'Only for normal variables', 'Only for positive variables'],
          0,
          'E[X + Y] = E[X] + E[Y] needs no independence. That is why indicator variables solve so many puzzles.'
        ),
        num(
          'How many rolls of a die do you expect until two sixes in a row?',
          42,
          'First-step analysis: E = 6 + 36 = 42. Not 36, because a non-six after a six resets you.',
          { tolerance: 0.01 }
        ),
      ]),
      lesson('q4-l3', 'Markov chains and random walks', [
        num(
          'A fair random walk starts at 3 and stops at 0 or 10. What is the chance it reaches 10 in %?',
          30,
          'For a fair walk the chance is start / target = 3 / 10. Your wealth is a martingale.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Same walk (start 3, stop at 0 or 10). How many steps do you expect?',
          21,
          'Expected duration = i × (N − i) = 3 × 7 = 21.',
          { tolerance: 0.01 }
        ),
        num(
          'A walk goes up with 60% and down with 40%. It starts at 1 and stops at 0 or 3. What is the chance it reaches 3 in %? Round to 1 decimal.',
          47.4,
          'With r = q / p = 2/3: (1 − r¹) / (1 − r³) = 0.333 / 0.704 = 47.4%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'Two states. From A you move to B with 20%, from B to A with 30%. What share of time is spent in A in the long run, in %?',
          60,
          'Balance: π_A × 0.2 = π_B × 0.3, so π_A = 0.3 / 0.5 = 60%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What is a martingale?',
          [
            'A process whose expected next value, given the past, equals its current value',
            'A process that always rises',
            'A process with independent steps of size 1',
            'A doubling betting system that always wins',
          ],
          0,
          'Fair games are martingales. The doubling system fails because of limited wealth and table limits.'
        ),
        num(
          'A symmetric random walk takes 100 steps of size 1. What is the standard deviation of its position?',
          10,
          'Variance adds: 100 × 1 = 100, so the standard deviation is √100 = 10.',
          { tolerance: 0.01 }
        ),
        num(
          'A simple symmetric walk starts at 0. What is the chance it is back at 0 after exactly 2 steps, in %?',
          50,
          'Up-down or down-up: 2 of 4 paths = 50%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What does the optional stopping theorem say about a fair game with bounded stopping times?',
          [
            'No stopping rule can give a positive expected profit',
            'Stopping after a win guarantees a profit',
            'You should always stop after a loss',
            'The game becomes unfair once you stop',
          ],
          0,
          'The expected value at a bounded stopping time equals the starting value.'
        ),
        num(
          'Flip a fair coin until the first tail. How many heads do you expect before it?',
          1,
          'Geometric: expected failures before first success = (1 − p) / p = 1.',
          { tolerance: 0.01 }
        ),
        match(
          'Match each problem to its standard tool',
          [
            ['Expected flips until HH', 'First-step analysis'],
            ['Expected number of fixed points', 'Linearity with indicators'],
            ['Chance a fair walk hits 10 before 0', 'Martingale argument'],
            ['Long-run share of time in a state', 'Stationary distribution'],
          ],
          'Naming the tool is half the interview answer.'
        ),
      ]),
    ],
  },
  {
    id: 'q5',
    title: 'Fixed income and credit math',
    description: 'Duration, convexity, bootstrapping, swaps and default probabilities',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('q5-l1', 'Duration and convexity', [
        num(
          'A 3-year bond pays a 5% annual coupon and yields 5%. What is its price per 100?',
          100,
          'Coupon equals yield, so the bond trades at par.',
          { tolerance: 0.01 }
        ),
        num(
          'Same bond. What is its Macaulay duration in years? Round to 2 decimals.',
          2.86,
          'PVs 4.7619, 4.5351, 90.7029. Weighted by time: (1 × 4.7619 + 2 × 4.5351 + 3 × 90.7029) / 100 = 2.86.',
          { tolerance: 0.01 }
        ),
        num(
          'What is its modified duration? Round to 2 decimals.',
          2.72,
          'D / (1 + y) = 2.8594 / 1.05 = 2.72.',
          { tolerance: 0.01 }
        ),
        num(
          'Modified duration 2.7232, convexity 10.21. Estimate the price change for +100 bp in %. Round to 2 decimals.',
          -2.67,
          '−2.7232% + ½ × 10.21 × 0.01² = −2.672%. Exact repricing gives −2.673%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Reprice the bond exactly at a 6% yield. What is the price? Round to 2 decimals.',
          97.33,
          '5/1.06 + 5/1.06² + 105/1.06³ = 97.33.',
          { tolerance: 0.01 }
        ),
        num(
          'A position of 10m face value at par has a modified duration of 2.7232. What is its DV01 in dollars? Round to the nearest dollar.',
          2723,
          '10,000,000 × 2.7232 × 0.0001 = 2,723 per basis point.',
          { unit: '$', tolerance: 2 }
        ),
        num(
          'What is the Macaulay duration of a 10-year zero-coupon bond?',
          10,
          'A zero has a single cash flow, so its duration equals its maturity.',
          { tolerance: 0.01 }
        ),
        num(
          'A portfolio holds 60% in bonds with duration 2 and 40% with duration 7. What is the portfolio duration?',
          4,
          'Market-value weighted: 0.6 × 2 + 0.4 × 7 = 4.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why is positive convexity good for a bond holder?',
          [
            'Prices rise more when yields fall than they drop when yields rise',
            'It raises the coupon',
            'It removes interest rate risk',
            'It lowers default risk',
          ],
          0,
          'The duration line understates the price in both directions. Investors pay for convexity with a lower yield.'
        ),
        mc(
          'Which mistake is common when estimating price changes from duration?',
          [
            'Using Macaulay instead of modified duration',
            'Using the yield in decimals',
            'Adding the convexity term',
            'Using market value weights',
          ],
          0,
          'Price sensitivity is modified duration. Macaulay is a weighted average time.'
        ),
      ]),
      lesson('q5-l2', 'Curves and swaps', [
        num(
          'The 1-year par yield is 4%. What is the 1-year discount factor? Round to 4 decimals.',
          0.9615,
          '1 / 1.04 = 0.9615.',
          { tolerance: 0.0001 }
        ),
        num(
          'The 2-year par yield is 4.5% (annual coupons). Bootstrap the 2-year discount factor. Round to 4 decimals.',
          0.9155,
          'DF₂ = (100 − 4.5 × 0.9615) / 104.5 = 0.9155.',
          { tolerance: 0.0001 }
        ),
        num(
          'What is the 2-year zero rate in %? Round to 2 decimals.',
          4.51,
          'DF₂^(−1/2) − 1 = 4.51%, slightly above the par yield because the curve slopes up.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'What is the 1-year rate in one year (1y1y forward) in %? Round to 2 decimals.',
          5.03,
          'DF₁ / DF₂ − 1 = 5.03%. Check: 1.04 × 1.0503 ≈ 1.0923 = 1 / DF₂.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'What is the 2-year par swap rate from these discount factors in %? Round to 2 decimals.',
          4.5,
          'S = (1 − DF₂) / (DF₁ + DF₂) = 0.0845 / 1.8771 = 4.50%, the par yield, as it should be on one curve.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'An interest rate future is priced at 95.75. What rate does it imply in %?',
          4.25,
          'Price = 100 − rate, so the rate is 4.25%.',
          { unit: '%', tolerance: 0.001 }
        ),
        num(
          'A 3-month rate contract has a notional of 1,000,000. What is 1 basis point worth in dollars?',
          25,
          '1,000,000 × 0.25 × 0.0001 = 25.',
          { unit: '$', tolerance: 0.01 }
        ),
        mc(
          'Why are futures rates usually above forward rates for the same period?',
          [
            'Daily settlement of futures creates a convexity adjustment',
            'Futures include a credit spread',
            'Forwards are taxed',
            'They are always equal',
          ],
          0,
          'Ignoring the convexity adjustment is a classic interview mistake, and it grows with maturity.'
        ),
        mc(
          'The zero curve slopes upward. Where do forward rates sit?',
          ['Above the zero rates', 'Below the zero rates', 'Equal to the zero rates', 'At zero'],
          0,
          'Zero rates are averages of forward rates. A rising average needs forwards above it.'
        ),
        num(
          'You receive 4% fixed and pay 3.5% floating on a 100m swap for one annual period. What is your net payment in $m?',
          0.5,
          '100 × (4% − 3.5%) = 0.5m received.',
          { unit: '$m', tolerance: 0.001 }
        ),
      ]),
      lesson('q5-l3', 'Credit math', [
        num(
          'A CDS spread is 120 bp and the recovery assumption is 40%. What is the implied hazard rate in % per year?',
          2,
          'Credit triangle: λ ≈ s / (1 − R) = 1.2% / 0.6 = 2.0%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'With a hazard rate of 2% a year, what is the 5-year survival probability in %? Round to 2 decimals.',
          90.48,
          'e^(−0.02 × 5) = e^(−0.1) = 90.48%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'In the Merton model, what is a firm’s equity?',
          [
            'A call option on the firm’s assets with a strike equal to the face value of debt',
            'A put on the debt',
            'A bond with fixed coupons',
            'A forward on the share price',
          ],
          0,
          'Shareholders get assets minus debt if positive, otherwise nothing: max(V − D, 0).'
        ),
        num(
          'Exposure 10m, probability of default 2%, loss given default 60%. What is the expected loss in thousands of dollars?',
          120,
          '10,000 × 0.02 × 0.6 = 120 thousand.',
          { tolerance: 0.01 }
        ),
        num(
          'A 1-year zero pays 100 unless it defaults (3% chance), in which case it pays 40. The risk-free rate is 4%. What is it worth? Round to 2 decimals.',
          94.42,
          '(0.97 × 100 + 0.03 × 40) / 1.04 = 98.2 / 1.04 = 94.42.',
          { tolerance: 0.01 }
        ),
        num(
          'Same bond priced at 94.42. What is its yield in %? Round to 2 decimals.',
          5.91,
          '100 / 94.42 − 1 = 5.91%, about 190 bp over the 4% risk-free rate.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Assets 100, debt 70, asset value standard deviation 15. What is the distance to default?',
          2,
          '(100 − 70) / 15 = 2.0 standard deviations.',
          { tolerance: 0.01 }
        ),
        mc(
          'For a fixed CDS spread, you raise the recovery assumption. What happens to the implied default probability?',
          ['It rises', 'It falls', 'It stays the same', 'It becomes zero'],
          0,
          'λ = s / (1 − R): a smaller loss per default needs more defaults to explain the same spread.'
        ),
        mc(
          'What is a known weakness of the Gaussian copula for pricing CDO tranches?',
          [
            'It has no tail dependence, so it understates clustered defaults',
            'It cannot handle more than two names',
            'It ignores recovery rates by law',
            'It only works for government bonds',
          ],
          0,
          'In crises defaults cluster. Senior tranches lose far more than the model suggests.'
        ),
        num(
          'With the same 2% hazard rate, what is the 5-year cumulative default probability in %? Round to 1 decimal.',
          9.5,
          '1 − 0.9048 = 9.5%.',
          { unit: '%', tolerance: 0.1 }
        ),
      ]),
    ],
  },
  {
    id: 'q6',
    title: 'Risk, sizing and statistics',
    description: 'VaR and expected shortfall, Kelly sizing, Sharpe ratios and multiple testing',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('q6-l1', 'VaR and expected shortfall', [
        num(
          'A 10m position has a daily volatility of 1%. What is the 1-day 99% VaR under normality, in thousands of dollars? Round to 1 decimal.',
          232.6,
          'z(99%) = 2.326. 2.326 × 1% × 10m = 232.6 thousand.',
          { tolerance: 0.2 }
        ),
        num(
          'Scale that VaR of 232.6 to 10 days with the square-root-of-time rule. Round to 1 decimal.',
          735.6,
          '232.6 × √10 = 735.6. The rule assumes independent, identically distributed returns.',
          { tolerance: 0.5 }
        ),
        num(
          'Daily P&L is normal with a standard deviation of 100 (thousand). What is the 97.5% expected shortfall? Round to 1 decimal.',
          233.8,
          'ES(97.5%) = φ(1.96) / 0.025 × σ = 2.338 × 100 = 233.8.',
          { tolerance: 0.2 }
        ),
        mc(
          'Why do regulators prefer 97.5% expected shortfall to 99% VaR?',
          [
            'ES measures how bad the tail is and is subadditive',
            'ES is always smaller',
            'VaR cannot be computed',
            'ES ignores fat tails',
          ],
          0,
          'Under normality the two are almost equal (2.338σ vs 2.326σ), but ES reacts to fat tails and diversification works.'
        ),
        mc(
          'What does “VaR is not subadditive” mean?',
          [
            'The VaR of a combined portfolio can exceed the sum of the parts’ VaRs',
            'VaR can be negative',
            'VaR cannot be added across days',
            'VaR ignores correlation',
          ],
          0,
          'That breaks the idea that diversification should never raise risk.'
        ),
        num(
          'Two assets: vol 20% and 10%, weights 50/50, correlation 0.5. What is the portfolio vol in %? Round to 2 decimals.',
          13.23,
          'Variance = 0.25 × 0.04 + 0.25 × 0.01 + 2 × 0.25 × 0.5 × 0.2 × 0.1 = 0.0175. √0.0175 = 13.23%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Correlation is −1 between assets with vol 20% and 10%. What weight on the 20% asset gives zero risk, in %? Round to 1 decimal.',
          33.3,
          'w = σ₂ / (σ₁ + σ₂) = 10 / 30 = 33.3%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'A strategy returns 12% a year with 16% vol. The risk-free rate is 4%. What is its Sharpe ratio?',
          0.5,
          '(12 − 4) / 16 = 0.5.',
          { tolerance: 0.01 }
        ),
        num(
          'A daily Sharpe ratio is 0.1. Annualise it with 252 trading days. Round to 2 decimals.',
          1.59,
          '0.1 × √252 = 1.59.',
          { tolerance: 0.01 }
        ),
        num(
          'An account peaks at 150 and later falls to 90. What is the maximum drawdown in %?',
          40,
          '(150 − 90) / 150 = 40%.',
          { unit: '%', tolerance: 0.01 }
        ),
      ]),
      lesson('q6-l2', 'Sizing with Kelly', [
        num(
          'You win an even-money bet with 60% probability. What fraction of wealth does Kelly bet, in %?',
          20,
          'f = p − q = 0.6 − 0.4 = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A bet pays 2 to 1 and wins with 40%. What is the Kelly fraction in %?',
          10,
          'f = (b × p − q) / b = (0.8 − 0.6) / 2 = 10%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'An asset has an excess return of 8% and vol of 20%. What is the continuous-time Kelly leverage?',
          2,
          'f = (μ − r) / σ² = 0.08 / 0.04 = 2.0x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        num(
          'Same asset at full Kelly. What is the expected log growth rate in % per year?',
          8,
          'g = (μ − r)² / (2σ²) = 0.0064 / 0.08 = 8%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'At half Kelly, what share of the full-Kelly growth rate do you keep, as growth in % per year here?',
          6,
          'Growth at fraction k of Kelly is k(2 − k) × g = 0.75 × 8 = 6%, with half the volatility.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'What happens to long-run growth if you bet twice the Kelly fraction?',
          ['It drops to about zero', 'It doubles', 'It stays the same', 'It rises slightly'],
          0,
          'k(2 − k) = 0 at k = 2. Over-betting is far worse than under-betting.'
        ),
        mc(
          'Why do many traders bet less than full Kelly?',
          [
            'Edge estimates are noisy, and half Kelly cuts risk a lot for little lost growth',
            'Kelly is illegal',
            'Full Kelly never wins',
            'It lowers fees',
          ],
          0,
          'If you overestimate your edge, full Kelly becomes over-betting.'
        ),
        num(
          'Two uncorrelated strategies each have a Sharpe ratio of 1. You combine them with equal risk. What is the combined Sharpe? Round to 2 decimals.',
          1.41,
          'Returns add, risk adds in squares: 2 / √2 = 1.41.',
          { tolerance: 0.01 }
        ),
        num(
          'Active return 3% with tracking error 6%. What is the information ratio?',
          0.5,
          '3 / 6 = 0.5.',
          { tolerance: 0.01 }
        ),
        num(
          'Fundamental law: information coefficient 0.05 and 400 independent bets a year. What is the information ratio?',
          1,
          'IR = IC × √breadth = 0.05 × 20 = 1.0.',
          { tolerance: 0.01 }
        ),
      ]),
      lesson('q6-l3', 'Statistics for strategies', [
        num(
          'A strategy has an annual Sharpe of 0.5 over 16 years. What is the t-statistic of its mean return?',
          2,
          't ≈ SR × √years = 0.5 × 4 = 2.0.',
          { tolerance: 0.01 }
        ),
        num(
          'With a true Sharpe of 1.0, how many years do you need for a t-statistic of 2?',
          4,
          '2 = 1.0 × √T, so T = 4.',
          { tolerance: 0.01 }
        ),
        num(
          'You test 20 strategies and want a 5% family-wise error rate. What significance level does Bonferroni use per test, in %?',
          0.25,
          '5% / 20 = 0.25%.',
          { unit: '%', tolerance: 0.001 }
        ),
        num(
          'You test 20 useless independent strategies at 5%. What is the chance at least one looks significant, in %? Round to 1 decimal.',
          64.2,
          '1 − 0.95²⁰ = 64.2%. This is how backtests produce false discoveries.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What is p-hacking?',
          [
            'Trying many variants and reporting only the ones that look significant',
            'Using p-values in a regression',
            'Testing on out-of-sample data',
            'Correcting for multiple tests',
          ],
          0,
          'Track every test you run. The number of trials belongs in the evaluation.'
        ),
        num(
          'Covariance 0.006, standard deviations 0.1 and 0.2. What is the correlation?',
          0.3,
          '0.006 / (0.1 × 0.2) = 0.3.',
          { tolerance: 0.001 }
        ),
        num(
          'Covariance of a stock with the market is 0.012 and market variance is 0.01. What is the beta?',
          1.2,
          'β = cov / var = 1.2.',
          { tolerance: 0.001 }
        ),
        num(
          'Returns have a standard deviation of 20%. With 100 independent observations, what is the standard error of the mean in %?',
          2,
          '20 / √100 = 2%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A correlation of 0.3 between a signal and returns explains what share of the variance, in %?',
          9,
          'R² = 0.3² = 9%. Even good signals explain little variance.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Real return distributions have fat tails. What does a normal model do to tail risk?',
          ['It underestimates it', 'It overestimates it', 'It measures it exactly', 'It removes it'],
          0,
          'Stress tests and expected shortfall on historical data help where the normal model fails.'
        ),
      ]),
    ],
  },
];

export const QUANT_TRADER_ADVANCED_UNITS: Unit[] = [
  {
    id: 'qt3',
    title: 'Market making in depth',
    description: 'Adverse selection, inventory, trading games and execution',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('qt3-l1', 'Adverse selection and inventory', [
        num(
          'You make a market on the sum of three dice. What is the fair mid?',
          10.5,
          '3 × 3.5 = 10.5.',
          { tolerance: 0.01 }
        ),
        num(
          'What is the standard deviation of the sum of three dice? Round to 2 decimals.',
          2.96,
          'Each die has variance 35/12. Three dice: 8.75. √8.75 = 2.96.',
          { tolerance: 0.01 }
        ),
        mc(
          'A counterparty keeps lifting your offer. What do you do?',
          [
            'Raise both bid and ask: their buying is information',
            'Lower the ask to sell more',
            'Keep the same quotes',
            'Stop quoting forever',
          ],
          0,
          'Fills are evidence. Repeated buying suggests your price is too low.'
        ),
        num(
          'Avellaneda-Stoikov: mid 100, inventory +5, risk aversion 0.1, variance 0.04, time left 1. What is the reservation price?',
          99.98,
          'r = s − q × γ × σ² × (T − t) = 100 − 5 × 0.1 × 0.04 = 99.98. Long inventory pulls your quotes down.',
          { tolerance: 0.001 }
        ),
        num(
          'Same model: γ = 0.1, σ² = 0.04, T − t = 1, order arrival decay k = 1.5. What is the optimal total spread? Round to 2 decimals.',
          1.29,
          'γσ²(T − t) + (2 / γ) × ln(1 + γ / k) = 0.004 + 20 × ln(1.0667) = 1.29.',
          { tolerance: 0.01 }
        ),
        mc(
          'You are long a lot of inventory. How do you change your quotes?',
          [
            'Lower both bid and ask to sell more and buy less',
            'Raise both quotes',
            'Widen only the bid',
            'Stop quoting the ask',
          ],
          0,
          'Skewing quotes is cheaper than crossing the spread to get flat.'
        ),
        num(
          'You buy 1,000 units at 99.9 when fair value is 100.0. What is your edge in dollars?',
          100,
          '1,000 × 0.1 = 100.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Value is 0 or 100 with equal chance. 20% of traders know it, 80% buy or sell at random. What ask breaks even against a buy order?',
          60,
          'P(buy | 100) = 0.2 + 0.8 × 0.5 = 0.6, P(buy | 0) = 0.4. E[V | buy] = 100 × 0.6 / (0.6 + 0.4) = 60.',
          { tolerance: 0.01 }
        ),
        num(
          'Same market: the bid is 40 by symmetry. What is the spread?',
          20,
          '60 − 40 = 20. The spread pays for trading against informed flow.',
          { tolerance: 0.01 }
        ),
        mc(
          'More traders become informed. What happens to the spread?',
          ['It widens', 'It narrows', 'It stays the same', 'It goes to zero'],
          0,
          'Market makers lose to informed traders and recover it from noise traders through the spread.'
        ),
      ]),
      lesson('qt3-l2', 'Trading games', [
        mc(
          'How is a Figgie deck of 40 cards split across the four suits?',
          ['12, 10, 10 and 8 cards', '10 cards each', '13, 13, 7 and 7 cards', '16, 8, 8 and 8 cards'],
          0,
          'The split is random each round, which is what you trade on.'
        ),
        mc(
          'In Figgie, which suit is the goal suit?',
          [
            'The suit of the same colour as the 12-card suit; it has 8 or 10 cards',
            'The 12-card suit itself',
            'Always spades',
            'The suit with the fewest cards',
          ],
          0,
          'Inferring the 12-card suit from your hand and the trading is a Bayes exercise.'
        ),
        num(
          'Figgie: the pot is 200 and each goal card pays 10. You hold 3 goal cards. How much do you get from per-card payouts?',
          30,
          '3 × 10 = 30.',
          { tolerance: 0.01 }
        ),
        num(
          'If the goal suit has 8 cards, how much of the 200 pot is left for the player with the most goal cards?',
          120,
          '200 − 8 × 10 = 120. With a 10-card goal suit the bonus is 100.',
          { tolerance: 0.01 }
        ),
        num(
          'You pay 3 to draw a card worth 1 to 10, each equally likely. What is the expected profit?',
          2.5,
          'E[card] = 5.5. 5.5 − 3 = 2.5.',
          { tolerance: 0.01 }
        ),
        num(
          'Two independent uniform numbers on 0 to 1. What is the expected larger one? Round to 2 decimals.',
          0.67,
          'E[max of n uniforms] = n / (n + 1) = 2/3.',
          { tolerance: 0.01 }
        ),
        num(
          'Make a market on the number of heads in 100 fair flips. What is the standard deviation?',
          5,
          '√(100 × 0.5 × 0.5) = 5. A quote of about 48 to 52 is sensible.',
          { tolerance: 0.01 }
        ),
        num(
          'A game pays 2^k if the first head comes on flip k, but stops after 10 flips with no payout if no head comes. What is its expected value?',
          10,
          'Each k adds (1/2)^k × 2^k = 1. Ten terms: 10. Without the cap the value is infinite.',
          { tolerance: 0.01 }
        ),
        num(
          'You win an even-money bet with 55% probability. What fraction does Kelly bet, in %?',
          10,
          '0.55 − 0.45 = 10%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'In a market-making game, why quote a fairly tight market early and then adjust?',
          [
            'Fills and the flow you see reveal information you can use',
            'Tight quotes always win',
            'Wide quotes are not allowed',
            'Adjusting is against the rules',
          ],
          0,
          'Interviewers watch how you update after each trade, not only your first quote.'
        ),
      ]),
      lesson('qt3-l3', 'Execution and microstructure', [
        num(
          'Fills: 100 at 10.00, 300 at 10.20, 100 at 10.50. What is the VWAP? Round to 2 decimals.',
          10.22,
          '(1,000 + 3,060 + 1,050) / 500 = 10.22.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Decision price 50.00, average fill 50.10. What is the implementation shortfall in bp?',
          20,
          '0.10 / 50 = 0.2% = 20 bp.',
          { unit: 'bp', tolerance: 0.1 }
        ),
        num(
          'Square-root impact model: daily vol 2%, order is 4% of daily volume, constant 1. What is the expected impact in bp?',
          40,
          '2% × √0.04 = 0.4% = 40 bp. Impact grows with the square root of size, not linearly.',
          { unit: 'bp', tolerance: 0.1 }
        ),
        mc(
          'Which statement about order types is right?',
          [
            'Limit orders add liquidity; market orders take it',
            'Market orders add liquidity',
            'Limit orders always fill',
            'Market orders have price protection',
          ],
          0,
          'Takers pay the spread and often a fee. Makers face adverse selection instead.'
        ),
        num(
          'Bid 99 for 300, ask 101 for 100. What is the size-weighted microprice?',
          100.5,
          '(101 × 300 + 99 × 100) / 400 = 100.5. More size on the bid points to a higher next price.',
          { tolerance: 0.01 }
        ),
        mc(
          'What does price-time priority mean?',
          [
            'Better prices fill first; at the same price, earlier orders fill first',
            'Larger orders always fill first',
            'Orders fill at random',
            'Market makers always fill first',
          ],
          0,
          'Queue position is valuable, which is one reason speed matters.'
        ),
        num(
          'A stock trades at 50.00 with a spread of 2 cents. What does a round trip cost in bp if you cross the spread both ways?',
          4,
          'Half-spread 1 cent each way = 2 cents in total. 0.02 / 50 = 4 bp.',
          { unit: 'bp', tolerance: 0.01 }
        ),
        num(
          'You hold 1,000 shares at 100 with 2% daily vol for one hour of a 6.5-hour day. What is the 1-standard-deviation P&L risk in dollars? Round to the nearest dollar.',
          784,
          '2% × √(1 / 6.5) = 0.784%. × 100,000 = 784.',
          { unit: '$', tolerance: 2 }
        ),
        mc(
          'In a lock-free single-producer, single-consumer ring buffer, how are the indices usually synchronised?',
          [
            'Two atomic indices with release on write and acquire on read',
            'One mutex around every access',
            'Relaxed ordering everywhere',
            'No synchronisation is needed',
          ],
          0,
          'Relaxed ordering everywhere is the classic bug. A power-of-two capacity lets you mask instead of using modulo.'
        ),
        mc(
          'Why do low-latency systems avoid memory allocation in the hot path?',
          [
            'Allocation has unpredictable latency',
            'Allocation is forbidden in C++',
            'It uses too little memory',
            'It slows compilation',
          ],
          0,
          'Pre-allocate, keep data cache friendly and avoid false sharing with alignment to cache lines.'
        ),
      ]),
    ],
  },
  {
    id: 'qt4',
    title: 'Volatility trading',
    description: 'Black-Scholes in practice, gamma scalping and variance swaps',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('qt4-l1', 'Black-Scholes in practice', [
        num(
          'Quick rule: an at-the-money call is worth about 0.4 × σ × √T × S. S = 100, σ = 20%, T = 1 year. What is it worth?',
          8,
          '0.4 × 0.2 × 1 × 100 = 8.0. Exact Black-Scholes with r = 0 gives 7.97.',
          { tolerance: 0.01 }
        ),
        num(
          'Same option with 3 months to expiry. Use the same rule.',
          4,
          '√0.25 = 0.5, so half: 4.0.',
          { tolerance: 0.01 }
        ),
        num(
          'Put-call parity with a dividend yield: S = 100, K = 100, q = 2%, r = 5%, T = 1. What is C − P? Round to 2 decimals.',
          2.9,
          'C − P = S × e^(−qT) − K × e^(−rT) = 98.02 − 95.12 = 2.90.',
          { tolerance: 0.01 }
        ),
        mc(
          'When is an American call on a stock worth the same as a European call?',
          [
            'When the stock pays no dividends',
            'Always',
            'When rates are negative',
            'Only at expiry',
          ],
          0,
          'Without dividends, early exercise throws away time value, so it is never optimal.'
        ),
        num(
          'S = K = 100, r = 0, σ = 20%, T = 1. d₁ = 0.1. What is the call delta? Round to 2 decimals.',
          0.54,
          'Delta = N(d₁) = N(0.1) = 0.54, slightly above 0.5 at the money.',
          { tolerance: 0.01 }
        ),
        num(
          'Same option. Vega = S × φ(d₁) × √T. What is the value change for 1 vol point? Round to 2 decimals.',
          0.4,
          '100 × 0.397 × 1 = 39.7 per 1.00 of vol, so 0.40 per vol point.',
          { tolerance: 0.01 }
        ),
        mc(
          'What does in-out parity say for barrier options?',
          [
            'Knock-in + knock-out with the same barrier = vanilla option',
            'Knock-ins are always worth more',
            'Barrier options cannot be priced',
            'Knock-outs are free',
          ],
          0,
          'Exactly one of the two is alive at expiry in every path.'
        ),
        num(
          'Quick rule: an at-the-money straddle is worth about 0.8 × σ × √T × S. S = 100, σ = 20%, T = 1. What is it worth?',
          16,
          '0.8 × 0.2 × 100 = 16.',
          { tolerance: 0.01 }
        ),
        num(
          'Implied vol is 20%. What daily move does that imply in %, with 252 trading days? Round to 2 decimals.',
          1.26,
          '20% / √252 = 1.26%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'In equity index options, which options usually trade at the highest implied vols?',
          ['Out-of-the-money puts', 'Out-of-the-money calls', 'At-the-money calls', 'All are equal'],
          0,
          'Crash risk and demand for protection create the downward skew.'
        ),
      ]),
      lesson('qt4-l2', 'Gamma, theta and hedging', [
        num(
          'S = 100, gamma 0.05. The stock moves by 2. What is the gamma P&L of a delta-hedged long option?',
          0.1,
          '½ × Γ × ΔS² = 0.5 × 0.05 × 4 = 0.10.',
          { tolerance: 0.001 }
        ),
        num(
          'Same option, implied vol 20%. What is the daily theta cost, ½ × Γ × S² × σ² / 252? Round to 2 decimals.',
          0.04,
          '0.5 × 0.05 × 10,000 × 0.04 / 252 = 0.0397.',
          { tolerance: 0.001 }
        ),
        num(
          'Gamma P&L 0.10, theta cost 0.0397. What is the net daily P&L? Round to 2 decimals.',
          0.06,
          '0.10 − 0.04 = +0.06. Realised moves beat what implied vol charged.',
          { tolerance: 0.001 }
        ),
        mc(
          'You are long gamma, implied vol 20%, realised 25%. What is the sign of your hedged P&L?',
          ['Positive', 'Negative', 'Zero', 'It depends only on the stock’s direction'],
          0,
          'P&L ≈ ½ΓS²(σ_r² − σ_i²)dt. Realised above implied pays the long gamma holder.'
        ),
        num(
          'S = 100, implied vol 20%. What daily move breaks even for a long gamma position? Round to 2 decimals.',
          1.26,
          'S × σ / √252 = 1.26. Bigger moves earn more than theta costs.',
          { tolerance: 0.01 }
        ),
        num(
          'You are long 10 calls on 100 shares each, delta 0.6. How many shares do you short to be delta neutral?',
          600,
          '10 × 100 × 0.6 = 600.',
          { tolerance: 0.01 }
        ),
        num(
          'Delta rises to 0.65. How many more shares do you sell?',
          50,
          '10 × 100 × 0.05 = 50. Long gamma hedging sells rallies and buys dips.',
          { tolerance: 0.01 }
        ),
        mc(
          'How are gamma and theta related for a delta-hedged option position?',
          [
            'They have opposite signs: long gamma pays theta',
            'They always have the same sign',
            'They are unrelated',
            'Both are always zero',
          ],
          0,
          'You pay time decay for the right to profit from movement.'
        ),
        num(
          'A position has vega of 400 per vol point. Implied vol rises by 2 points. What is the P&L?',
          800,
          '400 × 2 = 800.',
          { tolerance: 0.01 }
        ),
        mc(
          'What is pin risk?',
          [
            'Uncertainty about exercise when the stock closes near the strike at expiry',
            'Risk of a trading halt',
            'Risk from a wrong order ID',
            'Risk of a dividend cut',
          ],
          0,
          'Near expiry gamma is huge at the strike and you may not know your final position.'
        ),
      ]),
      lesson('qt4-l3', 'Variance swaps and the vol surface', [
        num(
          'Vega notional 100,000, strike 20 vol points. What is the variance notional?',
          2500,
          'N_var = N_vega / (2K) = 100,000 / 40 = 2,500 per variance point.',
          { tolerance: 0.01 }
        ),
        num(
          'Realised vol is 25. What does the long variance swap receive?',
          562500,
          '2,500 × (25² − 20²) = 2,500 × 225 = 562,500.',
          { unit: '$', tolerance: 1 }
        ),
        num(
          'A vol swap with vega notional 100,000 and strike 20, realised 25. What is its payoff?',
          500000,
          '100,000 × (25 − 20) = 500,000. The variance swap paid more: its payoff is convex in vol.',
          { unit: '$', tolerance: 1 }
        ),
        num(
          'Same variance swap, but realised vol is 15. What is the payoff?',
          -437500,
          '2,500 × (225 − 400) = −437,500, a smaller loss than the gain at 25.',
          { unit: '$', tolerance: 1 }
        ),
        mc(
          'How is a variance swap replicated?',
          [
            'A strip of out-of-the-money options weighted by 1 / K², plus a delta hedge',
            'An at-the-money straddle only',
            'A futures contract',
            'A bond and a call',
          ],
          0,
          'Low strikes get large weights, so put skew makes variance swaps expensive.'
        ),
        num(
          'Daily returns have a standard deviation of 1.5%. What is the annualised vol in %, with 252 days? Round to 1 decimal.',
          23.8,
          '1.5% × √252 = 23.8%.',
          { unit: '%', tolerance: 0.1 }
        ),
        num(
          'In the replicating strip, how much larger is the weight of the 50 strike than the 100 strike?',
          4,
          'Weights scale with 1 / K²: (100 / 50)² = 4.',
          { tolerance: 0.01 }
        ),
        num(
          '1-year implied vol is 20% and 2-year implied vol is 25%. What is the forward vol from year 1 to 2 in %? Round to 1 decimal.',
          29.2,
          'Total variance: 0.25² × 2 = 0.125, minus 0.04 = 0.085. √0.085 = 29.2%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'What is calendar arbitrage on a vol surface?',
          [
            'Total implied variance falling with maturity at some strike',
            'Implied vol rising with maturity',
            'Puts and calls with the same implied vol',
            'Any skew in the surface',
          ],
          0,
          'Total variance w = σ²T must not decrease with T, otherwise a calendar spread is free money.'
        ),
        mc(
          'What does the SVI model describe?',
          [
            'Total implied variance as a function of log-moneyness for one expiry',
            'The short rate over time',
            'Credit spreads by rating',
            'Option volume by strike',
          ],
          0,
          'SVI fits each smile with five parameters. Checks for butterfly and calendar arbitrage come after the fit.'
        ),
      ]),
    ],
  },
];

export const QUANT_RESEARCHER_ADVANCED_UNITS: Unit[] = [
  {
    id: 'qr3',
    title: 'Statistics and machine learning',
    description: 'Validation, regression in depth, time series and signal evaluation',
    level: 'advanced',
    draft: true,
    lessons: [
      lesson('qr3-l1', 'Overfitting and validation', [
        mc(
          'A model fits the training data very well but does badly on new data. What is the problem?',
          ['High variance (overfitting)', 'High bias (underfitting)', 'Too little training data is never a cause', 'The test data is wrong'],
          0,
          'Simpler models, regularisation and more data reduce variance.'
        ),
        mc(
          'How should you cross-validate a model on financial time series?',
          [
            'Walk-forward splits with no future data in training, plus a gap',
            'Random shuffled k-fold',
            'Train and test on the same period',
            'No validation is needed',
          ],
          0,
          'Shuffled folds leak future information through autocorrelation.'
        ),
        num(
          'You test 20 strategies that all have zero true edge, at a 5% significance level. How many false positives do you expect?',
          1,
          '20 × 5% = 1.',
          { tolerance: 0.01 }
        ),
        num(
          'A strategy has a Sharpe of 1.0 over 9 years. What is its t-statistic?',
          3,
          '1.0 × √9 = 3.',
          { tolerance: 0.01 }
        ),
        mc(
          'Your backtest uses today’s closing price to decide a trade at today’s close. What is the bias?',
          ['Look-ahead bias', 'Survivorship bias', 'Selection bias', 'No bias'],
          0,
          'Use only information available before the decision time, including report and data delays.'
        ),
        mc(
          'A backtest only includes stocks that exist today. What is the bias?',
          ['Survivorship bias', 'Look-ahead bias', 'Data snooping', 'No bias'],
          0,
          'Delisted and bankrupt firms are missing, so returns look too good.'
        ),
        num(
          '5-fold cross-validation on 1,000 observations. How many observations are in each test fold?',
          200,
          '1,000 / 5 = 200.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why purge and embargo observations between training and test sets?',
          [
            'Labels that overlap in time leak information across the split',
            'To speed up training',
            'To raise accuracy on purpose',
            'Because the data is too large',
          ],
          0,
          'If a label spans 5 days, training points near the test set already “see” its outcome.'
        ),
        num(
          'Orthonormal features: OLS gives β = 2. Ridge with λ = 1 shrinks it to β / (1 + λ). What is the ridge estimate?',
          1,
          '2 / 2 = 1. Ridge shrinks all coefficients but never to exactly zero.',
          { tolerance: 0.01 }
        ),
        num(
          'Orthonormal features: OLS gives β = 2. Lasso with λ = 0.5 soft-thresholds it. What is the lasso estimate?',
          1.5,
          'sign(β) × max(|β| − λ, 0) = 1.5. Small coefficients go exactly to zero.',
          { tolerance: 0.01 }
        ),
      ]),
      lesson('qr3-l2', 'Regression and time series in depth', [
        num(
          'Cov(x, y) = 0.02 and Var(x) = 0.04. What is the OLS slope?',
          0.5,
          'β = cov / var = 0.5.',
          { tolerance: 0.001 }
        ),
        num(
          'A coefficient of 0.5 has a standard error of 0.2. What is its t-statistic?',
          2.5,
          '0.5 / 0.2 = 2.5.',
          { tolerance: 0.01 }
        ),
        num(
          'Residual sum of squares 30, total sum of squares 120. What is R² in %?',
          75,
          '1 − 30 / 120 = 75%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'R² = 0.75 with 50 observations and 4 regressors. What is the adjusted R²? Round to 2 decimals.',
          0.73,
          '1 − (1 − 0.75) × 49 / 45 = 0.73.',
          { tolerance: 0.01 }
        ),
        mc(
          'What does strong multicollinearity do?',
          [
            'Inflates the standard errors of the correlated coefficients',
            'Biases all coefficients to zero',
            'Raises R² to 1',
            'Makes residuals autocorrelated',
          ],
          0,
          'The fit can be fine while single coefficients become unstable.'
        ),
        mc(
          'Residual variance changes with the level of x. What do you use?',
          ['Heteroskedasticity-robust standard errors', 'A higher R²', 'More regressors', 'Nothing'],
          0,
          'Coefficients stay unbiased, but the usual standard errors are wrong.'
        ),
        num(
          '100 observations with autocorrelation 0.5. Effective sample size ≈ n × (1 − ρ) / (1 + ρ). Round to 1 decimal.',
          33.3,
          '100 × 0.5 / 1.5 = 33.3. Overlapping returns contain far less information than their count.',
          { tolerance: 0.1 }
        ),
        num(
          'An AR(1) spread has coefficient 0.9 per day. What is its half-life in days? Round to 1 decimal.',
          6.6,
          'ln(0.5) / ln(0.9) = 6.6 days. Used to size holding periods in mean reversion.',
          { tolerance: 0.1 }
        ),
        num(
          'AR(1) with coefficient 0.5 and shock variance 1. What is the long-run variance? Round to 2 decimals.',
          1.33,
          'σ² / (1 − φ²) = 1 / 0.75 = 1.33.',
          { tolerance: 0.01 }
        ),
        num(
          'A covariance matrix has eigenvalues 6, 3 and 1. What share of variance does the first principal component explain, in %?',
          60,
          '6 / 10 = 60%. In equities the first component is usually the market.',
          { unit: '%', tolerance: 0.01 }
        ),
      ]),
      lesson('qr3-l3', 'Evaluating signals', [
        num(
          'A signal has an information coefficient of 0.05 and 100 independent bets a year. What is the expected information ratio?',
          0.5,
          '0.05 × √100 = 0.5.',
          { tolerance: 0.01 }
        ),
        num(
          'A strategy turns over 10 times its capital a year and each unit of turnover costs 10 bp. What is the yearly cost in %?',
          1,
          '10 × 0.10% = 1.0% a year.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Gross return 6%, vol 10%, yearly costs 1%. What is the net Sharpe ratio (ignore the risk-free rate)?',
          0.5,
          '(6 − 1) / 10 = 0.5.',
          { tolerance: 0.01 }
        ),
        mc(
          'A signal’s predictive power halves within 2 days. What follows?',
          [
            'Trade it quickly, and make sure costs do not eat the short-lived edge',
            'Hold positions for months',
            'Ignore it',
            'Rebalance once a year',
          ],
          0,
          'Signal decay sets the trading horizon and therefore the turnover and costs.'
        ),
        num(
          'Average win 1.5, average loss 1.0. What hit rate breaks even, in %?',
          40,
          'p × 1.5 = (1 − p) × 1.0, so p = 1 / 2.5 = 40%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Hit rate 55%, wins and losses both 1. What is the expected profit per trade?',
          0.1,
          '0.55 − 0.45 = 0.10.',
          { tolerance: 0.001 }
        ),
        num(
          'A stock’s signal is 12. The cross-sectional mean is 10 and the standard deviation 4. What is its z-score?',
          0.5,
          '(12 − 10) / 4 = 0.5.',
          { tolerance: 0.001 }
        ),
        num(
          'Two signals each have an IR of 0.5 and a correlation of 0.5. Combined with equal risk, what is the IR? Round to 2 decimals.',
          0.58,
          '(0.5 + 0.5) / √(2 + 2 × 0.5) = 1 / √3 = 0.58. Correlation eats much of the diversification gain.',
          { tolerance: 0.01 }
        ),
        mc(
          'Why are signals often z-scored across stocks each day?',
          [
            'To compare stocks on the same scale and limit outliers',
            'To make returns normal',
            'To remove all risk',
            'To increase turnover',
          ],
          0,
          'Ranks or winsorised z-scores keep a few extreme values from driving the portfolio.'
        ),
        mc(
          'A well-known factor has been crowded by many funds. What is a key risk?',
          [
            'Sharp drawdowns when many holders exit at the same time',
            'It cannot lose money',
            'It becomes risk-free',
            'Costs fall to zero',
          ],
          0,
          'Crowding links your returns to other funds’ forced selling.'
        ),
      ]),
    ],
  },
  {
    id: 'qr4',
    title: 'Portfolio construction',
    description: 'Mean-variance, risk parity, factor models, costs and capacity',
    level: 'expert',
    draft: true,
    lessons: [
      lesson('qr4-l1', 'Mean-variance and risk budgets', [
        num(
          'Two uncorrelated assets with vol 20% and 10%. What weight on the 20% asset minimises variance, in %?',
          20,
          'w₁ = σ₂² / (σ₁² + σ₂²) = 0.01 / 0.05 = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same assets at 20% / 80%. What is the portfolio vol in %? Round to 2 decimals.',
          8.94,
          '√(0.2² × 0.04 + 0.8² × 0.01) = √0.008 = 8.94%, below both assets.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'One risky asset with excess return 6% and vol 20%. Risk aversion 3. What is the optimal weight w = (μ − r) / (γσ²), in %?',
          50,
          '0.06 / (3 × 0.04) = 50%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Why do unconstrained mean-variance portfolios often look extreme?',
          [
            'They amplify small errors in expected returns',
            'They ignore variance',
            'They always hold equal weights',
            'They need no inputs',
          ],
          0,
          'Shrinkage, constraints and Black-Litterman are common fixes.'
        ),
        num(
          'Risk parity with two uncorrelated assets: vol 20% and 5%. What weight goes to the 20% asset, in %?',
          20,
          'Weights ∝ 1 / σ: 5 and 20 → 1/0.2 = 5, 1/0.05 = 20. Share 5 / 25 = 20%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A portfolio has 5% vol and the target is 10%. What leverage is needed?',
          2,
          '10 / 5 = 2x.',
          { unit: 'x', tolerance: 0.01 }
        ),
        mc(
          'What does Black-Litterman do?',
          [
            'Blends market-implied returns with the investor’s own views',
            'Removes all risk',
            'Uses only historical returns',
            'Sets equal weights',
          ],
          0,
          'Starting from market equilibrium keeps weights sensible when there are no strong views.'
        ),
        num(
          'Risk aversion 3, market variance 0.04, market weight 1. What implied excess return does reverse optimisation give, in %?',
          12,
          'π = λ × σ² × w = 3 × 0.04 = 12%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Two uncorrelated assets, weights 50/50, vols 20% and 10%. What share of portfolio variance comes from the first asset, in %?',
          80,
          'Contributions: 0.25 × 0.04 = 0.01 and 0.25 × 0.01 = 0.0025. 0.01 / 0.0125 = 80%.',
          { unit: '%', tolerance: 0.01 }
        ),
        mc(
          'Why shrink a sample covariance matrix (for example Ledoit-Wolf)?',
          [
            'Sample estimates are noisy with many assets, and shrinkage makes the optimiser stable',
            'To make all correlations zero',
            'To raise expected returns',
            'Because covariance cannot be estimated',
          ],
          0,
          'With many assets and few observations, extreme eigenvalues are mostly noise.'
        ),
      ]),
      lesson('qr4-l2', 'Factor models and hedging', [
        num(
          'A fund returned 12%. Risk-free 4%, beta 1.2, market 10%. What is the CAPM alpha in %?',
          0.8,
          '12 − (4 + 1.2 × 6) = 0.8%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Market beta 1.0 with a 6% premium, value beta 0.5 with a 4% premium. What is the expected excess return in %?',
          8,
          '1.0 × 6 + 0.5 × 4 = 8%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Total vol 20%, systematic vol 16%. What is the residual (idiosyncratic) vol in %?',
          12,
          '√(0.04 − 0.0256) = 12%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Same portfolio. What share of variance does the factor model explain, in %?',
          64,
          '0.0256 / 0.04 = 64%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'A 10m portfolio has beta 1.2. Index futures have a notional of 250,000 per contract. How many contracts do you short to hedge beta?',
          48,
          '10m × 1.2 / 250,000 = 48.',
          { tolerance: 0.01 }
        ),
        mc(
          'You want only stock-specific returns. What do you do with factor exposures?',
          [
            'Neutralise them, for example with futures or offsetting positions',
            'Double them',
            'Ignore them',
            'Only hedge currency',
          ],
          0,
          'Market-neutral funds also hedge sectors and styles, not only beta.'
        ),
        num(
          'Long 1m of stocks with beta 1.5, short 1.5m of stocks with beta 1.0. What is the net beta-weighted exposure in $m?',
          0,
          '1 × 1.5 − 1.5 × 1.0 = 0. Dollar-long but beta-neutral.',
          { unit: '$m', tolerance: 0.001 }
        ),
        mc(
          'Which factor is known for sudden crashes after market rebounds?',
          ['Momentum', 'Size', 'Low volatility', 'Quality'],
          0,
          'Momentum shorts recent losers, which can rally sharply when markets turn.'
        ),
        num(
          'Two uncorrelated active positions: +5% and −5%, each in a stock with 30% vol. What is the tracking error in %? Round to 2 decimals.',
          2.12,
          '√(2 × (0.05 × 0.3)²) = 2.12%.',
          { unit: '%', tolerance: 0.01 }
        ),
        match(
          'Match each model to its idea',
          [
            ['CAPM', 'One factor: the market'],
            ['Fama-French', 'Market plus size and value, later more'],
            ['APT', 'Returns driven by several systematic factors'],
            ['PCA factors', 'Statistical factors from the covariance matrix'],
          ],
          'Fundamental and statistical factor models are often used side by side.'
        ),
      ]),
      lesson('qr4-l3', 'Costs, capacity and risk limits', [
        num(
          'You trade up to 10% of daily volume in each of 100 stocks, each trading 5m a day. How much can you trade per day in $m?',
          50,
          '0.1 × 5 × 100 = 50.',
          { unit: '$m', tolerance: 0.01 }
        ),
        num(
          'Gross alpha 5%, turnover 4 times a year, round-trip cost 0.5%. What is the net alpha in %?',
          3,
          '5 − 4 × 0.5 = 3%.',
          { unit: '%', tolerance: 0.01 }
        ),
        num(
          'Alpha 3% and turnover 6 times a year. Above what round-trip cost in % is the strategy worthless?',
          0.5,
          '3 / 6 = 0.5%.',
          { unit: '%', tolerance: 0.001 }
        ),
        mc(
          'With trading costs, how should a portfolio move towards its target?',
          [
            'Trade partially toward the target, aiming at where the target is heading',
            'Jump to the target every day',
            'Never trade',
            'Trade the most in the least liquid stocks',
          ],
          0,
          'Partial trading balances tracking the signal against paying costs.'
        ),
        num(
          'You short 10m of stock with a 2% yearly borrow fee. What is the yearly cost in thousands of dollars?',
          200,
          '10,000 × 2% = 200 thousand.',
          { tolerance: 0.01 }
        ),
        num(
          'Sharpe 1.5 at 10% vol before costs. Costs are 3% a year. What is the Sharpe after costs?',
          1.2,
          '(15 − 3) / 10 = 1.2.',
          { tolerance: 0.01 }
        ),
        num(
          'Returns are normal with a Sharpe of 2. What is the chance of a losing year in %? Round to 1 decimal.',
          2.3,
          'P(Z < −2) = 2.3%.',
          { unit: '%', tolerance: 0.1 }
        ),
        mc(
          'Why rebalance with bands instead of on a fixed schedule?',
          [
            'It trades only when weights drift enough to matter, saving costs',
            'It always trades more',
            'It removes all risk',
            'It is required by law',
          ],
          0,
          'Bands set by costs and risk avoid many small, unprofitable trades.'
        ),
        mc(
          'What is the purpose of hard risk limits and a kill switch in an automated strategy?',
          [
            'Stop losses from bugs or broken models before they become large',
            'Increase leverage automatically',
            'Hide losses',
            'Speed up order entry',
          ],
          0,
          'Limits on position, loss, order rate and price bands are standard controls.'
        ),
        order(
          'Put the research process for a new signal in order',
          [
            'State a hypothesis with an economic reason',
            'Build clean, point-in-time data',
            'Test in-sample with few variants',
            'Validate out-of-sample with costs',
            'Paper trade, then trade small',
          ],
          'Each step guards against a different way to fool yourself.'
        ),
      ]),
    ],
  },
];
