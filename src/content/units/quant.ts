import { lesson, match, mc, num, order } from '../build';
import type { Unit } from '../types';

export const QUANT_UNITS: Unit[] = [
  {
    id: 'q1',
    title: 'Probability and combinatorics',
    description: 'Counting, conditional probability, expected value',
    level: 'basic',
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
        num('You roll two fair dice. What is the probability that the sum is 7?', 0.1667, '6 of the 36 outcomes sum to 7: 6/36 = 1/6 ≈ 0.1667.', { tolerance: 0.002 }),
        num('How many different 3-letter codes can you make from 26 letters if letters may repeat?', 17576, '26 × 26 × 26 = 17,576.'),
        mc(
          'You draw one card from a standard 52-card deck. What is the probability it is a heart or a king?',
          ['16/52', '17/52', '13/52', '4/52'],
          0,
          '13 hearts + 4 kings − 1 king of hearts counted twice = 16. So 16/52 ≈ 0.31.'
        ),
        match(
          'Match each counting rule to when you use it',
          [
            ['n!', 'Order all n different items'],
            ['C(n, k)', 'Choose k from n when order does not matter'],
            ['P(n, k)', 'Choose k from n when order matters'],
            ['nᵏ', 'k picks from n options with repetition'],
          ],
          'Ask two questions: does order matter, and can items repeat?'
        ),
        num('How many ways can a gold, silver and bronze medal go to 8 runners?', 336, 'Order matters: P(8,3) = 8 × 7 × 6 = 336.'),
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
        num(
          'A bag has 3 red and 2 blue balls. You draw two without replacement. What is the probability both are red?',
          0.3,
          '3/5 × 2/4 = 6/20 = 0.3.',
          { tolerance: 0.001 }
        ),
        num(
          'P(A) = 0.5, P(B) = 0.4 and P(A and B) = 0.2. What is P(A | B)?',
          0.5,
          'P(A | B) = P(A and B) / P(B) = 0.2 / 0.4 = 0.5. Here A and B are independent.',
          { tolerance: 0.001 }
        ),
        num(
          'A family has two children. At least one is a boy. What is the probability both are boys?',
          0.3333,
          'Equally likely cases: BB, BG, GB (GG is ruled out). Only BB has two boys: 1/3.',
          { tolerance: 0.002 }
        ),
        order(
          'Put the steps of solving a Bayes problem in order',
          ['Write down the prior P(A)', 'Find the likelihood P(B | A)', 'Find the total probability P(B)', 'Compute P(A | B) = P(B | A) × P(A) / P(B)'],
          'Prior × likelihood, divided by how likely the evidence is overall.'
        ),
        mc(
          'P(A or B) equals which formula?',
          ['P(A) + P(B) − P(A and B)', 'P(A) + P(B)', 'P(A) × P(B)', '1 − P(A) × P(B)'],
          0,
          'Adding P(A) and P(B) counts the overlap twice, so subtract it once.'
        ),
        num(
          '1% of people have a condition. A test catches 90% of cases and has a 9% false positive rate. You test positive. What is the probability you have it? (to 2 decimals)',
          0.09,
          'True positives 0.01 × 0.9 = 0.009. False positives 0.99 × 0.09 ≈ 0.089. P = 0.009 / 0.098 ≈ 0.09.',
          { tolerance: 0.01 }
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
        num(
          'You roll a die and win the square of the number in dollars. What is the expected payout?',
          15.17,
          '(1 + 4 + 9 + 16 + 25 + 36) / 6 = 91 / 6 ≈ 15.17.',
          { unit: '$', tolerance: 0.02 }
        ),
        num(
          'A lottery ticket costs $2. It wins $100 with probability 1%. What is your expected profit per ticket?',
          -1,
          'EV = 0.01 × 100 − 2 = −1. You lose $1 per ticket on average.',
          { unit: '$', tolerance: 0.001 }
        ),
        mc(
          'You pick a random card from 1 to 10 and win that many dollars. What is a fair price to play?',
          ['$5.50', '$5.00', '$10.00', '$6.00'],
          0,
          'E = (1 + 2 + … + 10) / 10 = 55 / 10 = 5.5.'
        ),
        num(
          'On average, how many rolls of a fair die until you see a 6?',
          6,
          'Geometric distribution: 1 / p = 1 / (1/6) = 6.',
          { tolerance: 0.001 }
        ),
        match(
          'Match each random variable to its expected value',
          [
            ['One fair coin flip (1 for heads, 0 for tails)', '0.5'],
            ['One fair die roll', '3.5'],
            ['Number of heads in 10 fair flips', '5'],
          ],
          'For counts, multiply the number of trials by the probability: n × p.'
        ),
      ]),
    ],
  },
  {
    id: 'q2',
    title: 'Statistics and linear algebra',
    description: 'Moments, distributions, vectors and matrices',
    level: 'basic',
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
        num('What is the median of 3, 9, 1, 7, 5?', 5, 'Sort: 1, 3, 5, 7, 9. The middle value is 5.', { tolerance: 0.001 }),
        num('Data with variance 16. What is the standard deviation?', 4, 'Standard deviation = √variance = √16 = 4.', { tolerance: 0.001 }),
        mc(
          'You add 10 to every number in a data set. What happens to the standard deviation?',
          ['It stays the same', 'It rises by 10', 'It rises by 100', 'It doubles'],
          0,
          'Shifting all values moves the mean but not the spread.'
        ),
        num(
          'You multiply every number in a data set by 3. The old standard deviation was 2. What is the new one?',
          6,
          'Scaling by 3 scales the standard deviation by 3: 2 × 3 = 6. The variance scales by 9.',
          { tolerance: 0.001 }
        ),
        order(
          'Put the steps to compute a standard deviation in order',
          ['Compute the mean', 'Subtract the mean from each value', 'Square the differences and average them', 'Take the square root'],
          'The average of squared differences is the variance. Its square root is the standard deviation.'
        ),
        mc(
          'Incomes in a town have a long right tail (a few very rich people). How do the mean and median compare?',
          ['Mean is above the median', 'Mean is below the median', 'They are equal', 'There is no way to tell'],
          0,
          'A few very large values pull the mean up, while the median stays in the middle.'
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
        mc(
          'Which distribution counts the number of heads in 20 coin flips?',
          ['Binomial', 'Normal', 'Uniform', 'Exponential'],
          0,
          'A fixed number of independent yes/no trials with the same probability is binomial.'
        ),
        num(
          'X is binomial with n = 20 and p = 0.3. What is its variance?',
          4.2,
          'Var = n × p × (1 − p) = 20 × 0.3 × 0.7 = 4.2.',
          { tolerance: 0.001 }
        ),
        match(
          'Match each distribution to a typical use',
          [
            ['Poisson', 'Number of events in a fixed time, like orders per minute'],
            ['Exponential', 'Waiting time until the next event'],
            ['Uniform', 'Every value in a range is equally likely'],
            ['Normal', 'Sums of many small independent effects'],
          ],
          'Knowing which distribution fits a story is half of many interview questions.'
        ),
        num(
          'X is normal with mean 100 and standard deviation 15. What is the z-score of 130?',
          2,
          'z = (130 − 100) / 15 = 2.',
          { tolerance: 0.001 }
        ),
        num(
          'X is uniform on [0, 10]. What is P(X < 3)?',
          0.3,
          'For a uniform distribution, probability = length / total length = 3 / 10.',
          { tolerance: 0.001 }
        ),
        mc(
          'What is the standard deviation of the average of 100 independent draws, each with standard deviation 10?',
          ['1', '10', '0.1', '100'],
          0,
          'The standard error is σ / √n = 10 / √100 = 1.'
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
        num('What is the dot product of (1, 2) and (3, −1)?', 1, '1×3 + 2×(−1) = 3 − 2 = 1.'),
        num('What is the length (norm) of the vector (3, 4)?', 5, '√(3² + 4²) = √25 = 5.', { tolerance: 0.001 }),
        mc(
          'The dot product of two non-zero vectors is 0. What does that mean?',
          ['They are perpendicular (orthogonal)', 'They are parallel', 'One of them is longer', 'They are equal'],
          0,
          'a · b = |a| |b| cos θ. A zero dot product means cos θ = 0, so θ = 90°.'
        ),
        num(
          'A = [[1, 2], [3, 4]] and v = (1, 1). What is the first entry of A × v?',
          3,
          'First row times v: 1 × 1 + 2 × 1 = 3. (The second entry is 3 + 4 = 7.)'
        ),
        match(
          'Match each matrix term to its meaning',
          [
            ['Identity matrix', 'Leaves every vector unchanged'],
            ['Transpose', 'Rows become columns'],
            ['Inverse', 'Undoes the matrix: A × A⁻¹ = I'],
            ['Trace', 'Sum of the diagonal entries'],
          ],
          'The trace also equals the sum of the eigenvalues, and the determinant equals their product.'
        ),
        num(
          'A 2×2 matrix has eigenvalues 2 and 5. What is its determinant?',
          10,
          'The determinant is the product of the eigenvalues: 2 × 5 = 10.'
        ),
      ]),
    ],
  },
  {
    id: 'q3',
    title: 'Mental math and brain teasers',
    description: 'Fast arithmetic, estimation and classic puzzles',
    level: 'basic',
    draft: true,
    lessons: [
      lesson('q3-l1', 'Mental math', [
        num('What is 15% of 240?', 36, '10% is 24, 5% is 12, total 36.'),
        num('What is 25 × 48?', 1200, '25 × 4 = 100, so 25 × 48 = 100 × 12 = 1,200.'),
        num('What is 99 × 99?', 9801, '(100 − 1)² = 10,000 − 200 + 1 = 9,801.'),
        num('What is 1/8 as a percent?', 12.5, '1/8 = 0.125 = 12.5%.', { unit: '%', tolerance: 0.01 }),
        num('What is 7³?', 343, '7 × 7 = 49, 49 × 7 = 343.'),
        num('What is 48 × 52?', 2496, '(50 − 2)(50 + 2) = 2,500 − 4 = 2,496.'),
        num('What is 3/16 as a decimal?', 0.1875, '1/16 = 0.0625, × 3 = 0.1875.', { tolerance: 0.0001 }),
        num('What is 17²?', 289, '17² = 289. Learn squares up to 25 by heart.'),
        num('What is 12.5% of 640?', 80, '12.5% = 1/8. 640 / 8 = 80.'),
        num('What is 1,001 × 37?', 37037, '1,000 × 37 + 37 = 37,037.'),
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
        num('Estimate √2 to two decimals.', 1.41, '1.41² = 1.9881 and 1.42² = 2.0164, so √2 ≈ 1.41.', { tolerance: 0.01 }),
        num('Estimate e (Euler’s number) to two decimals.', 2.72, 'e ≈ 2.718.', { tolerance: 0.01 }),
        num('Estimate ln 2 to two decimals.', 0.69, 'ln 2 ≈ 0.693. It is why the rule of 70 (or 72) works.', { tolerance: 0.01 }),
        mc(
          'Roughly how many seconds are in a year?',
          ['About 31.5 million', 'About 3 million', 'About 315 million', 'About 500,000'],
          0,
          '365 × 24 × 3,600 ≈ 31.5 million. A handy fact: about π × 10⁷.'
        ),
        num('Estimate 2¹⁰.', 1024, '2¹⁰ = 1,024, about one thousand. So 2²⁰ is about one million.'),
        order(
          'Order from smallest to largest',
          ['e', 'π', '√10', '2²'],
          '√10 ≈ 3.16, π ≈ 3.14, e ≈ 2.72, 2² = 4. So the order is e < π < √10 < 4.'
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
        num(
          'A snail climbs 3 m up a 10 m wall each day and slides back 2 m each night. On which day does it reach the top?',
          8,
          'After 7 days and nights it is at 7 m. On day 8 it climbs 3 m and reaches 10 m before sliding back.'
        ),
        num(
          'How many squares of any size are on a standard 8×8 chessboard?',
          204,
          '1² + 2² + … + 8² = 204.'
        ),
        mc(
          'You have a 3-litre and a 5-litre jug and unlimited water. Can you measure exactly 4 litres?',
          ['Yes', 'No', 'Only with a third jug', 'Only 1 litre is possible'],
          0,
          'Fill 5, pour into 3 (2 left). Empty 3, pour the 2 in. Fill 5, top up the 3 (needs 1). 4 litres remain in the 5.'
        ),
        num(
          'A clock’s hands overlap at 12:00. How many times do they overlap in 12 hours (counting 12:00 once)?',
          11,
          'The minute hand laps the hour hand every 12/11 hours, so 11 times in 12 hours.'
        ),
        num(
          'You have 8 balls, one slightly heavier. What is the minimum number of weighings on a balance to find it for sure?',
          2,
          'Split 3-3-2. Weigh 3 vs 3. Then weigh 1 vs 1 from the heavier group (or the pair of 2). Two weighings.'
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
    level: 'basic',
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
        num(
          'Fair value is 20. Someone sells to you at your bid of 19.95. What is your edge per share?',
          0.05,
          'You bought at 19.95 something worth 20: edge 0.05.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'You quote 99 / 101. You buy 100 shares at your bid and later sell 100 at your ask. What is your profit?',
          200,
          '100 × (101 − 99) = 200. Earning the spread on both sides is the market maker’s goal.',
          { unit: '$' }
        ),
        mc(
          'Which should make you quote a wider market?',
          ['More uncertainty about fair value', 'More competition from other market makers', 'A smaller position', 'Lower volatility'],
          0,
          'Width pays you for risk. More uncertainty or volatility means more risk per trade.'
        ),
        order(
          'Someone sells to you at your bid. Put what happens next in order',
          ['You are now long', 'You lower your quotes to attract buyers', 'Someone buys from you at your ask', 'Your position is flat again'],
          'Skewing quotes is how a market maker gets rid of inventory without paying the spread.'
        ),
        mc(
          'What is adverse selection for a market maker?',
          ['Trading mostly with people who know more than you', 'Choosing the wrong stocks', 'Quoting too wide', 'Having too few clients'],
          0,
          'Informed traders hit you when your price is wrong. Your average fill is worse than fair value.'
        ),
        num(
          'Fair value is 50. You quote 49.50 / 50.50 and a buyer lifts 200 shares at your ask. What is your total edge?',
          100,
          '200 × (50.50 − 50) = 100.',
          { unit: '$', tolerance: 0.01 }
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
        num(
          'Roll two fair dice. You are paid the higher of the two. What is the expected payout? (2 decimals)',
          4.47,
          'P(max ≤ k) = (k/6)². Summing gives E[max] = 161/36 ≈ 4.47.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'Flip a fair coin until the first tails. You get $1 for each heads before that. What is the expected payout?',
          1,
          'Expected heads before the first tails = p / (1 − p) = 0.5 / 0.5 = 1.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'Kelly criterion: an even-money bet wins with probability 0.6. What fraction of your bankroll should you bet?',
          20,
          'Kelly = 2p − 1 = 2 × 0.6 − 1 = 0.2, so 20%.',
          { unit: '%', tolerance: 0.5 }
        ),
        mc(
          'A game pays one fair die roll in dollars. The entry price is $4. Should you play?',
          ['No, the expected loss is $0.50 per game', 'Yes, you can win up to $6', 'Yes, the expected profit is $0.50', 'It does not matter'],
          0,
          'EV = 3.5 − 4 = −0.5. Never pay more than fair value unless you want the risk for another reason.'
        ),
        match(
          'Match each term',
          [
            ['Fair price', 'Price at which expected profit is zero'],
            ['Positive EV', 'You gain on average over many plays'],
            ['Variance', 'How spread out the outcomes are'],
            ['Risk of ruin', 'Chance of losing your whole bankroll'],
          ],
          'Good traders look for positive EV and size bets so risk of ruin stays small.'
        ),
        num(
          'You draw one card from a 52-card deck and win $13 if it is an ace. What is the expected payout?',
          1,
          '4/52 = 1/13. EV = 13 × 1/13 = 1.',
          { unit: '$', tolerance: 0.001 }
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
        num('Make a market on the number of heads in 10 fair coin flips. What is your fair value?', 5, 'E = n × p = 10 × 0.5 = 5.', { tolerance: 0.001 }),
        num('Make a market on the product of two fair dice. What is your fair value?', 12.25, 'For independent dice, E[XY] = E[X] × E[Y] = 3.5 × 3.5 = 12.25.', {
          tolerance: 0.001,
        }),
        num('Make a market on the sum of three fair dice. What is your fair value?', 10.5, '3 × 3.5 = 10.5.', { tolerance: 0.001 }),
        mc(
          'In a market-making game, the interviewer keeps selling to you at your bid. What should happen to your fair value?',
          ['It should move down', 'It should move up', 'It should stay the same', 'You should stop quoting'],
          0,
          'Repeated selling is information. Lower your estimate and your quotes.'
        ),
        match(
          'Match each quoting term',
          [
            ['Tight market', 'Small gap between bid and ask'],
            ['Wide market', 'Large gap, used when unsure'],
            ['Skew', 'Moving both quotes up or down around fair value'],
            ['Size', 'How many units you will trade at your quote'],
          ],
          'In interviews, state your width and size clearly, for example “48 at 52, 10 up”.'
        ),
        mc(
          'You quote 48 / 52. The true value turns out to be 60. What happens?',
          ['Buyers lift your ask and you lose money', 'Sellers hit your bid and you make money', 'Nothing happens', 'You make the spread on both sides'],
          0,
          'If your fair value is wrong, the spread does not save you. Informed buyers pay 52 for something worth 60.'
        ),
      ]),
    ],
  },
  {
    id: 'qt2',
    title: 'Options intuition and greeks',
    description: 'Payoffs, put-call parity and the greeks',
    level: 'basic',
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
        num(
          'You sold a put with a $40 strike for $3. At expiry the stock is $35. What is your profit?',
          -2,
          'You pay out 40 − 35 = 5 and kept the 3 premium: 3 − 5 = −2.',
          { unit: '$' }
        ),
        num(
          'You buy a call with a $100 strike for $4. At expiry, at what stock price do you break even?',
          104,
          'Breakeven = strike + premium = 100 + 4 = 104.',
          { unit: '$' }
        ),
        num(
          'Bull call spread: long a 100-strike call, short a 110-strike call. At expiry the stock is $120. What is the payoff?',
          10,
          'Long call pays 20, short call costs 10. Payoff = 10, the most this spread can pay.',
          { unit: '$' }
        ),
        mc(
          'What is the most you can lose on a long call?',
          ['The premium you paid', 'The strike price', 'Unlimited', 'Nothing'],
          0,
          'The worst case is the option expiring worthless.'
        ),
        mc(
          'What is the most you can lose on a short (naked) call?',
          ['Unlimited', 'The premium received', 'The strike price', 'Nothing'],
          0,
          'The stock can rise without limit, and you must deliver it at the strike.'
        ),
        order(
          'Order these calls on the same stock and expiry from most to least expensive',
          ['Strike 80', 'Strike 90', 'Strike 100', 'Strike 110'],
          'A lower strike lets you buy cheaper, so the call is worth more.'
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
        num(
          'Put-call parity: S = 100, PV(K) = 95, put price = 3. What is the call price?',
          8,
          'C = P + S − PV(K) = 3 + 100 − 95 = 8.',
          { unit: '$', tolerance: 0.001 }
        ),
        num(
          'A call with a $90 strike costs $12 and the stock is at $100. What is the time value?',
          2,
          'Intrinsic value = 100 − 90 = 10. Time value = 12 − 10 = 2.',
          { unit: '$', tolerance: 0.001 }
        ),
        mc(
          'A call can never be worth more than…',
          ['The stock price', 'The strike price', 'The put price', 'Its intrinsic value'],
          0,
          'No one would pay more for the right to buy the stock than for the stock itself.'
        ),
        mc(
          'A large dividend is announced before expiry. What happens to call and put prices?',
          ['Calls fall, puts rise', 'Calls rise, puts fall', 'Both rise', 'No change'],
          0,
          'The stock drops by the dividend on the ex-date, which hurts calls and helps puts.'
        ),
        match(
          'Match each change to its effect on option prices (all else equal)',
          [
            ['Stock price up', 'Call up, put down'],
            ['Strike up', 'Call down, put up'],
            ['Volatility up', 'Both up'],
            ['Less time to expiry', 'Both usually down'],
          ],
          'These signs are the first thing to check in any options pricing question.'
        ),
        mc(
          'What is implied volatility?',
          ['The volatility that makes the model price equal the market price', 'The historical volatility of the stock', 'The volatility of the strike', 'A forecast from the central bank'],
          0,
          'It is backed out of option prices. Traders quote options in implied volatility.'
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
        num(
          'A call has delta 0.6. The stock rises $2. Roughly how much does the call price change?',
          1.2,
          'Change ≈ delta × move = 0.6 × 2 = 1.2.',
          { unit: '$', tolerance: 0.01 }
        ),
        num(
          'A call has delta 0.5 and gamma 0.05. The stock rises $2. What is the new delta, roughly?',
          0.6,
          'New delta ≈ 0.5 + 0.05 × 2 = 0.6.',
          { tolerance: 0.005 }
        ),
        num(
          'An option has theta of −0.03 per day. How much value does it lose over 10 days, all else equal?',
          0.3,
          '10 × 0.03 = 0.30.',
          { unit: '$', tolerance: 0.005 }
        ),
        mc(
          'Roughly what is the delta of a deep in-the-money call?',
          ['Close to 1', 'Close to 0', 'About 0.5', 'Close to −1'],
          0,
          'It moves almost one for one with the stock because it will almost surely be exercised.'
        ),
        mc(
          'Where is gamma usually highest?',
          ['At the money, close to expiry', 'Deep in the money, far from expiry', 'Deep out of the money', 'It is the same everywhere'],
          0,
          'Near expiry, a small move can flip an at-the-money option from worthless to in the money.'
        ),
        order(
          'Order these calls from lowest to highest delta',
          ['Deep out of the money', 'Slightly out of the money', 'At the money', 'Deep in the money'],
          'Call delta runs from about 0 (deep OTM) to about 1 (deep ITM).'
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
    level: 'basic',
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
        num(
          'Cov(x, y) = 6 and Var(x) = 3. What is the OLS slope of y on x?',
          2,
          'Slope = Cov(x, y) / Var(x) = 6 / 3 = 2.',
          { tolerance: 0.001 }
        ),
        num('A fitted model is y = 1 + 0.5x. What is the prediction at x = 10?', 6, '1 + 0.5 × 10 = 6.', { tolerance: 0.001 }),
        num(
          'Correlation 0.8, standard deviation of y is 10 and of x is 5. What is the regression slope?',
          1.6,
          'Slope = correlation × sd(y) / sd(x) = 0.8 × 10 / 5 = 1.6.',
          { tolerance: 0.001 }
        ),
        mc(
          'You add one more variable to an OLS regression. What can R² do?',
          ['Rise or stay the same, never fall', 'Only fall', 'Anything', 'It must double'],
          0,
          'In-sample R² never falls when you add variables, which is why adjusted R² exists.'
        ),
        match(
          'Match each part of y = a + bx + e',
          [
            ['a (intercept)', 'Predicted y when x is 0'],
            ['b (slope)', 'Change in y per unit of x'],
            ['e (error term)', 'The part of y the model does not explain'],
          ],
          'OLS chooses a and b so the squared errors are as small as possible.'
        ),
        order(
          'Put a simple regression workflow in order',
          ['Plot the data', 'Fit the line', 'Check the residuals', 'Test on new data'],
          'Plotting first catches outliers and non-linear patterns that a single number hides.'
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
        num('A coefficient is 0.6 with a standard error of 0.2. What is the t-statistic?', 3, 't = 0.6 / 0.2 = 3.', { tolerance: 0.001 }),
        mc(
          'A coefficient has t = 3. Is it significant at the 5% level?',
          ['Yes, |t| is well above about 2', 'No, it must be above 5', 'Only if R² is high', 'Cannot tell without a plot'],
          0,
          'With enough data, |t| > 1.96 is significant at 5% (two-sided).'
        ),
        mc(
          'A p-value is 0.03. What does it mean?',
          ['If the true effect were zero, a result this extreme would happen 3% of the time', 'There is a 3% chance the effect is real', 'The effect is 3%', 'The model explains 3% of the variance'],
          0,
          'A p-value is about the data given no effect, not the probability that the effect exists.'
        ),
        num(
          'A simple regression has R² = 0.36. What is the size of the correlation between x and y?',
          0.6,
          'In a simple regression, R² = correlation². √0.36 = 0.6.',
          { tolerance: 0.001 }
        ),
        match(
          'Match each regression problem',
          [
            ['Heteroskedasticity', 'Error variance changes across observations'],
            ['Autocorrelation', 'Errors are correlated over time'],
            ['Omitted variable', 'A missing driver biases the coefficients'],
          ],
          'The first two mainly break standard errors. The third breaks the coefficients themselves.'
        ),
        num(
          'Model: y = 0.5x, both in percent. x rises by 2 percentage points. What is the predicted change in y?',
          1,
          '0.5 × 2 = 1 percentage point.',
          { tolerance: 0.001 }
        ),
        mc(
          'A coefficient is statistically significant but tiny. What is the right conclusion?',
          ['The effect is real but may not matter in practice', 'It must be a big effect', 'It is a mistake', 'Drop all other variables'],
          0,
          'Statistical significance is not economic significance. Check the size of the effect, and costs.'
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
        num(
          'AR(1): x(t) = 0.8 × x(t−1) + noise, mean-zero noise. If x(0) = 10, what is the expected x(1)?',
          8,
          'E[x1] = 0.8 × 10 = 8.',
          { tolerance: 0.001 }
        ),
        num(
          'Random walk: x(t) = x(t−1) + mean-zero noise. If x(0) = 50, what is the expected x(10)?',
          50,
          'Noise averages to zero, so the best forecast is today’s value. The uncertainty grows with time.',
          { tolerance: 0.001 }
        ),
        mc(
          'How do you usually turn a price series into a stationary one?',
          ['Take returns (differences of log prices)', 'Square the prices', 'Use only the last price', 'Add a constant'],
          0,
          'Prices wander, returns fluctuate around a stable mean. Differencing removes the trend.'
        ),
        mc(
          'Daily returns have a negative lag-1 autocorrelation. What does that suggest?',
          ['Short-term mean reversion', 'Momentum', 'A random walk', 'Rising volatility'],
          0,
          'An up day tends to be followed by a down day, so moves partly reverse.'
        ),
        match(
          'Match each time series behaviour',
          [
            ['Random walk', 'Today’s value plus unpredictable noise'],
            ['Mean reversion', 'Tends to move back toward an average'],
            ['Trend', 'Persistent drift in one direction'],
          ],
          'Signals often bet on mean reversion at short horizons and trend at longer ones.'
        ),
        num(
          'A price goes from 100 to 110. What is the log return in percent? (2 decimals)',
          9.53,
          'ln(110 / 100) = ln 1.1 ≈ 0.0953, so 9.53%. The simple return is 10%.',
          { unit: '%', tolerance: 0.02 }
        ),
        order(
          'Put a time series modelling workflow in order',
          ['Check if the series is stationary', 'Choose a model, such as AR(1)', 'Fit it on past data', 'Forecast and evaluate on later data'],
          'Never evaluate on the same period you fitted on.'
        ),
      ]),
    ],
  },
  {
    id: 'qr2',
    title: 'Signals and backtesting',
    description: 'Alpha, Sharpe ratio, biases and overfitting',
    level: 'basic',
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
        num(
          'Return 14% a year, volatility 25%, risk-free rate 4%. What is the Sharpe ratio?',
          0.4,
          '(14% − 4%) / 25% = 0.4.',
          { tolerance: 0.01 }
        ),
        num(
          'A portfolio peaks at 120 and then falls to 90 before recovering. What is the drawdown in percent?',
          25,
          '(120 − 90) / 120 = 25%.',
          { unit: '%', tolerance: 0.05 }
        ),
        num(
          'Daily volatility is 1%. Roughly what is the annual volatility (252 trading days)? (whole %)',
          16,
          '1% × √252 ≈ 1% × 15.87 ≈ 16%.',
          { unit: '%', tolerance: 0.5 }
        ),
        mc(
          'What is the information coefficient (IC) of a signal?',
          ['The correlation between predictions and later returns', 'The number of stocks it covers', 'Its Sharpe ratio', 'Its trading cost'],
          0,
          'An IC of 0.05 sounds tiny but can be valuable when applied to many stocks.'
        ),
        mc(
          'A value signal bets that…',
          ['Cheap stocks on fundamentals outperform expensive ones', 'Recent winners keep winning', 'Small stocks always lose', 'Prices are random'],
          0,
          'Value uses measures like price to book or earnings yield.'
        ),
        match(
          'Match each signal type',
          [
            ['Momentum', 'Buy recent winners, sell recent losers'],
            ['Value', 'Buy cheap on fundamentals'],
            ['Carry', 'Earn the yield of holding an asset'],
            ['Mean reversion', 'Bet that recent moves reverse'],
          ],
          'Combining weakly correlated signals improves the Sharpe ratio.'
        ),
        order(
          'Put the signal research steps in order',
          ['Form an idea with an economic reason', 'Build the signal from data', 'Test its predictive power', 'Add risk and cost models'],
          'An economic reason makes it less likely you found noise.'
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
        mc(
          'A backtest ignores trading costs. What is the likely effect?',
          ['Returns look better than they really are', 'Returns look worse', 'No effect', 'Volatility is overstated'],
          0,
          'Costs hit high-turnover strategies hardest. Always include fees, spread and market impact.'
        ),
        num(
          'A strategy wins 55% of trades. Average win is $1 and average loss is $1. What is the expected profit per trade?',
          0.1,
          '0.55 × 1 − 0.45 × 1 = 0.10.',
          { unit: '$', tolerance: 0.001 }
        ),
        mc(
          'What is walk-forward testing?',
          ['Repeatedly fit on a past window and test on the next period', 'Testing on all data at once', 'Running the backtest backwards', 'Only testing on the last day'],
          0,
          'It mimics real trading, where you only ever know the past.'
        ),
        match(
          'Match each bias',
          [
            ['Look-ahead bias', 'Using data that was not yet available'],
            ['Survivorship bias', 'Ignoring companies that disappeared'],
            ['Data snooping', 'Testing many ideas on the same data'],
          ],
          'All three make a backtest look better than live trading will be.'
        ),
        num(
          'In-sample Sharpe is 2.0 and out-of-sample Sharpe is 0.8. By how many percent did the Sharpe fall?',
          60,
          '(2.0 − 0.8) / 2.0 = 60%. A big drop is a classic sign of overfitting.',
          { unit: '%', tolerance: 0.05 }
        ),
        mc(
          'Which data should you use for the final test of a strategy?',
          ['A hold-out set you have never looked at', 'The data you tuned on', 'Your best month', 'Simulated data only'],
          0,
          'Once you look at the hold-out set and change the model, it is no longer out-of-sample.'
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
        num(
          'You test 20 strategies with no real edge at 5% significance. How many false positives do you expect?',
          1,
          '20 × 5% = 1.',
          { tolerance: 0.001 }
        ),
        num(
          'Bonferroni correction: 10 tests and a 5% overall level. What significance level should each test use, in percent?',
          0.5,
          '5% / 10 = 0.5% per test.',
          { unit: '%', tolerance: 0.001 }
        ),
        mc(
          'Which pattern is a classic sign of overfitting?',
          ['Great in-sample results, poor out-of-sample results', 'Similar results in and out of sample', 'Poor results everywhere', 'A low number of parameters'],
          0,
          'The model learned noise in the training data that does not repeat.'
        ),
        mc(
          'What is cross-validation?',
          ['Splitting data into folds and testing on each fold in turn', 'Checking data with a second vendor', 'Comparing two traders', 'Running the same test twice'],
          0,
          'For time series, folds must respect time order to avoid look-ahead.'
        ),
        match(
          'Match each term',
          [
            ['In-sample', 'Data used to build the model'],
            ['Out-of-sample', 'Data held back to test it'],
            ['Parameter', 'A number the model learns or you tune'],
          ],
          'More parameters means more ways to fit noise in-sample.'
        ),
        order(
          'Using the same data, order these models from least to most likely to be overfit',
          ['1 parameter', '3 parameters', '10 parameters', '50 parameters'],
          'Each extra parameter adds freedom to fit noise.'
        ),
        num(
          'A strategy has an annual Sharpe of 1.0 over 4 years. Roughly what is the t-statistic of its mean return?',
          2,
          't ≈ Sharpe × √years = 1.0 × √4 = 2.',
          { tolerance: 0.05 }
        ),
      ]),
    ],
  },
];
