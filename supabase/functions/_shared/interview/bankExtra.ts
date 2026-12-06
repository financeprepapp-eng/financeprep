// Second round of bank questions. Their job is variety: a candidate who does five mocks on one
// track should not get the same fit, behavioural or case question every time.
// Same rules as tracks.ts: made-up companies only, numeric references are recomputed in
// tests/interview-content.test.ts, and everything is a draft until Livio has reviewed it.

import type { BankItem, TrackId } from './types.ts';

const q = (id: string, stage: string, topic: string, question: string, reference: string, followUps: string[] = []): BankItem => ({
  id,
  stage,
  topic,
  question,
  reference,
  followUps,
});

const NO_SINGLE = 'No single right answer.';
const UNVERIFIABLE = 'The interviewer cannot verify the facts and must not add any.';

export const EXTRA_BANK: Record<TrackId, BankItem[]> = {
  ib: [
    q(
      'ib-fit-proud',
      'fit',
      'valuation',
      'What is the thing on your CV you are proudest of, and what exactly did you do yourself?',
      `${NO_SINGLE} Strong: one concrete achievement, the candidate's own contribution separated from the team's, a measurable result, and a link to what an analyst needs (stamina, accuracy, ownership).`,
      ['What would you do differently if you did it again?', 'What does that tell me about how you would handle a staffing with three live deadlines?']
    ),
    q(
      'ib-fit-role',
      'fit',
      'valuation',
      'What do you think you will actually spend your time on in the first year, and which part will you find hardest?',
      `${NO_SINGLE} Strong: a realistic picture (financial models, presentations, checking numbers, data rooms, long and unpredictable hours, many revisions), an honest hardest part, and a reason they still want it.`,
      ['Why is attention to detail such a big deal for a first-year analyst?']
    ),
    q(
      'ib-acc-debt-capex',
      'accounting',
      'accounting',
      'A company borrows 100 and spends it on equipment. The interest rate is 10%, the equipment is depreciated over 10 years and the tax rate is 25%. Walk me through the statements at the end of year one.',
      'At the start: debt up 100, PP&E up 100, no effect on income. Year one income statement: interest 10 and depreciation 10, so pre-tax income down 20, tax down 5, net income down 15. Cash flow statement: net income down 15, add back depreciation 10, so cash down 5. Balance sheet: PP&E 90, cash down 5, so assets are 85 higher than before the loan; debt up 100 and retained earnings down 15, so liabilities and equity are also 85 higher.',
      ['What changes if the company repays 20 of the loan at year end? (cash and debt both down a further 20)', 'Is interest paid a financing cash flow or an operating cash flow?']
    ),
    q(
      'ib-acc-deferred',
      'accounting',
      'accounting',
      'A customer pays 12 in advance for a one-year subscription. What happens when the cash arrives, and what happens after one month? Ignore costs and assume a 25% tax rate.',
      'On payment: cash up 12 and deferred revenue, a liability, up 12. Nothing on the income statement. After one month: revenue of 1 is recognised, tax 0.25, net income up 0.75. Deferred revenue falls by 1 to 11. On the cash flow statement net income is up 0.75 and the fall in deferred revenue is a use of 1, so cash is down 0.25, which is the tax paid. The balance sheet balances: cash down 0.25; deferred revenue down 1 and retained earnings up 0.75.',
      ['Why is deferred revenue a liability?', 'Why do investors like businesses with a lot of deferred revenue?']
    ),
    q(
      'ib-val-multiples',
      'valuation',
      'valuation',
      'Which valuation multiples would you look at for a company, and why do bankers so often use EV to EBITDA rather than P/E?',
      'EV multiples (EV/EBITDA, EV/EBIT, EV/revenue) compare the value of the whole business with a measure that belongs to all capital providers. P/E compares equity value with earnings after interest. EV/EBITDA is independent of capital structure and less affected by depreciation policy and tax, so companies with different leverage can be compared. Its weakness: it ignores capex, so it flatters capital-intensive businesses, where EV/EBIT or EV/(EBITDA minus capex) is better. Numerator and denominator must match: enterprise value with pre-interest metrics, equity value with post-interest metrics.',
      ['When would you use EV to revenue?', 'Why is EV divided by net income a meaningless ratio?']
    ),
    q(
      'ib-val-cheap',
      'valuation',
      'valuation',
      'A company trades at 8 times EBITDA and its peers at 10 times. Is it cheap?',
      'Not necessarily. A lower multiple can be deserved: slower growth, lower margins or returns on capital, higher capex needs, more cyclical or riskier earnings, customer concentration, weaker governance, or a smaller, less liquid stock. It can also be an artefact: different accounting, one-off items in EBITDA, a different year end, leases or pensions left out of enterprise value. It is cheap only if the difference cannot be explained by fundamentals.',
      ['Which single number would you look at first to explain the gap?', 'The company has much higher capex than its peers. Which multiple would you use instead?']
    ),
    q(
      'ib-deal-premium',
      'deals',
      'mna',
      'Why do buyers pay a premium over the share price, and how would you judge whether a premium is justified?',
      'The premium pays for control and for synergies the buyer expects, and it is needed to persuade shareholders to sell. It is justified when the present value of the synergies, after integration costs and tax, exceeds the premium paid. Cost synergies are more reliable than revenue synergies. If the buyer pays away all the synergies in the premium, the value goes to the seller.',
      [
        'A target is worth 1,000 before the bid and the buyer pays a 30% premium. Synergies are 40 a year before tax, the tax rate is 25% and you capitalise them at 10%. Does it work? (premium 300; synergies 30 after tax, worth 300: break-even, before integration costs)',
        'Who usually captures most of the synergy value, the buyer or the seller?',
      ]
    ),
    q(
      'ib-deal-consideration',
      'deals',
      'mna',
      'As a buyer, would you rather pay in cash, with new debt or with your own shares?',
      'It depends on cost and risk. Cash on the balance sheet is usually the cheapest (the cost is the interest given up), then debt (after-tax interest), then shares (the cost is the earnings yield, the inverse of the P/E). Shares make sense when the buyer has a high P/E, wants to share the risk with the target shareholders or cannot take more leverage. Sellers may prefer shares for tax reasons or to keep upside, and cash for certainty. Debt capacity, credit rating and dilution of control also matter.',
      ['A buyer has a P/E of 25 and can borrow at 6% before tax, 25% tax rate. Which is cheaper, shares or debt? (earnings yield 4% against 4.5% after tax: shares, narrowly)']
    ),
    q(
      'ib-commercial-pitch',
      'commercial',
      'mna',
      'You have ten minutes with the chief executive of a mid-sized industrial company. What would you want to talk about?',
      `${NO_SINGLE} ${UNVERIFIABLE} Strong: questions before ideas (strategy, shareholders, balance sheet), then one or two specific ideas with a reason, such as an add-on acquisition, the sale of a non-core division, a refinancing or a defence review, and awareness of what the bank would earn a fee on.`,
      ['Why would the chief executive take the meeting with you and not with a larger bank?']
    ),
    q(
      'ib-commercial-rates',
      'commercial',
      'markets',
      'In general terms, how do higher interest rates affect M&A activity and valuations?',
      'Higher rates raise discount rates, which lowers DCF values, most of all for companies whose cash flows are far in the future. Debt costs more, so leveraged buyers can borrow less and bid less. Sellers anchor on older, higher prices, so the gap between what buyers bid and sellers ask widens and volumes fall. Buyers with cash and strong balance sheets gain an advantage over financial sponsors. The interviewer must not state current rate levels or recent deal statistics.',
      ['Which sectors are hit hardest by a higher discount rate, and why?']
    ),
    q(
      'ib-beh-mistake',
      'behavioural',
      'valuation',
      'Tell me about a mistake you made in a piece of work. What happened next?',
      `${NO_SINGLE} Strong: a real mistake with consequences, told without blaming others; the candidate raised it quickly, fixed it, and changed how they check their work.`,
      ['How do you check a model before you send it to someone senior?']
    ),
    q(
      'ib-beh-conflict',
      'behavioural',
      'valuation',
      'Tell me about a time you disagreed with someone you worked with.',
      `${NO_SINGLE} Strong: a specific situation, what each side wanted, how the candidate listened and argued from facts, and an outcome that kept the working relationship intact.`,
      ['Your associate asks for something at midnight that you think is wrong. What do you do?']
    ),
  ],

  'quant-researcher': [
    q(
      'qr-p-corr',
      'probability',
      'probability',
      'X and Y are independent standard normal variables. What is the correlation between X and X plus Y?',
      'The covariance of X and X + Y is Var(X) = 1. The variance of X + Y is 2. So the correlation is 1 divided by the square root of 2, about 0.71.',
      ['And the correlation between X + Y and X - Y? (zero: the covariance is Var(X) - Var(Y) = 0)', 'Does zero correlation mean independence here? (yes for jointly normal variables, not in general)']
    ),
    q(
      'qr-s-multiple',
      'statistics',
      'statistics',
      'What is a p-value? And what goes wrong when you test 100 candidate signals at the 5% level?',
      'A p-value is the probability of seeing a result at least as extreme as the one observed if the null hypothesis is true. It is not the probability that the null is true. With 100 independent tests of useless signals at 5%, about 5 look significant by chance. Controls: a stricter threshold (Bonferroni would use 0.05 / 100 = 0.0005), false discovery rate methods, a hold-out sample, and counting every variant that was tried.',
      ['Your colleague tried 100 variants and shows you the best one. What t-statistic would you want to see?', 'Why is the hold-out sample only good once?']
    ),
    q(
      'qr-i-lookahead',
      'implementation',
      'backtesting',
      'In practice, how do you make sure a backtest only uses information that was available at the time?',
      'Use point-in-time data with the date the information became known, not the period it refers to (earnings are published weeks after quarter end and are later restated). Lag every input by at least one bar before trading on it. Use the index membership and the universe as they were on each date, including delisted names, to avoid survivorship bias. Fit any parameters, scaling or normalisation on past data only. Check by shifting the signal one more day: if the performance collapses, something was leaking.',
      ['Your backtest standardises the signal with the full-sample mean and standard deviation. Is that a problem?']
    ),
    q(
      'qr-i-pnl',
      'implementation',
      'backtesting',
      'You have an array of daily target positions and an array of daily returns. How do you compute the strategy P&L, and where do people get it wrong?',
      'The position decided at the close of day t earns the return of day t + 1, so P&L on day t + 1 is position at t times return at t + 1: shift the positions by one day before multiplying. The classic error is multiplying same-day positions and returns, which uses the return the signal was built from. Transaction costs are charged on the change in position, the absolute difference between consecutive positions. Also handle missing returns and the first day.',
      ['How would you vectorise this for 3,000 stocks?', 'How does turnover relate to the cost you just described?']
    ),
    q(
      'qr-fit-wrong',
      'fit',
      'backtesting',
      'Tell me about a result you believed for a while and that turned out to be wrong.',
      `${NO_SINGLE} ${UNVERIFIABLE} Strong: a specific result, how the error was found (ideally by the candidate's own checks), what the cause was, and what they do differently now.`,
      ['How did you tell the people who had already seen the result?']
    ),
    q(
      'qr-fit-idea',
      'fit',
      'backtesting',
      'If I gave you a month and any data you wanted, where would you look for a new signal?',
      `${NO_SINGLE} Strong: an economic reason why the effect should exist and persist (who is on the other side and why), the data needed, a test designed before looking at results, and a view on capacity and costs.`,
      ['Why would it not already be traded away?']
    ),
  ],

  'quant-trader': [
    q(
      'qt-mm-quick2',
      'warmup',
      'mental-math',
      'Quick ones again. 15% of 240? 48 squared? 1,000 divided by 16?',
      '15% of 240 is 36. 48 squared is 2,304 (50 squared minus 2 times 2 times 50 plus 4, or 48 times 50 minus 48 times 2). 1,000 divided by 16 is 62.5.',
      ['What is 0.35 times 0.6? (0.21)', 'What is 7/11 as a percentage, roughly? (about 63.6%)']
    ),
    q(
      'qt-p-aces',
      'probability',
      'probability',
      'I deal you two cards from a standard deck. What is the probability that both are aces?',
      '4/52 times 3/51 = 12/2652 = 1/221, about 0.45%.',
      ['And the probability of at least one ace? (1 - 48/52 x 47/51 = 33/221, about 14.9%)', 'I will pay you 200 to 1 on a pair of aces. Do you take the bet? (no: fair odds are 220 to 1, so 200 to 1 pays less than fair)']
    ),
    q(
      'qt-p-heads',
      'probability',
      'probability',
      'I flip a fair coin until it lands tails and pay you one dollar for every head before that. What is the game worth?',
      'One dollar. The number of heads before the first tail has expectation 1: with probability 1/2 you get at least one head, 1/4 at least two, and so on, and 1/2 + 1/4 + 1/8 + ... = 1.',
      ['Now I pay 2 to the power of the number of heads. What is that worth, and what would you actually pay? (infinite expectation, the St Petersburg game; a finite bankroll and risk aversion make the sensible price small)']
    ),
    q(
      'qt-mk-onedie',
      'market-making',
      'market-making',
      'We are trading the sum of two dice. One die has been rolled and shows a 5; the other is still to come. Make me a market.',
      'Fair value is 5 + 3.5 = 8.5 and the result is between 6 and 11. Only one die is uncertain, so the standard deviation is about 1.7, down from about 2.4 for two dice: the market should be centred on 8.5 and tighter than a market on two unknown dice, for example 8 bid at 9.',
      ['I buy at your offer. Where is your market now?', 'How wide would you be if I knew the second die and you did not?']
    ),
    q(
      'qt-risk-skew',
      'risk',
      'risk',
      'A bet wins 100 with probability 30% and loses 40 with probability 70%. Do you take it, and how big?',
      'Expected value is 0.3 x 100 - 0.7 x 40 = +2 per bet, so it has positive edge, but the edge is small against a standard deviation of about 64. Take it, small and many times if the bets are independent. Kelly with odds of 2.5 to 1: fraction = p - q / b = 0.3 - 0.7 / 2.5 = 2% of bankroll at risk per bet, and most traders would bet less than full Kelly.',
      ['Why not bet much more, since the expected value is positive?', 'How many independent bets before the edge is about as large as one standard deviation of the total? (about 1,000: 64 squared / 2 squared is roughly 1,030)']
    ),
    q(
      'qt-fit-down',
      'fit',
      'risk',
      'It is 11 in the morning and you are down for the day because of your own mistake. What do you do with the rest of the day?',
      `${NO_SINGLE} Strong: report the mistake immediately, cut or hedge the position that came from the error instead of hoping, reduce size, do not try to win it back, review what happened in writing afterwards.`,
      ['What is the difference between a bad decision and a bad outcome?']
    ),
    q(
      'qt-fit-games',
      'fit',
      'market-making',
      'What games or bets do you like, and how do you think about your edge in them?',
      `${NO_SINGLE} Strong: a concrete game (poker, chess, sports betting, prediction markets, board games), a clear idea of where the edge comes from, bankroll or risk management, and honesty about variance.`,
      ['How do you know whether you are good or have just been lucky?']
    ),
  ],

  'quant-developer': [
    q(
      'qd-c-float',
      'correctness',
      'backtesting',
      'Why is it risky to store prices as binary floating-point numbers, and what would you do instead?',
      'Most decimal fractions, such as 0.1, have no exact binary representation, so sums drift (0.1 + 0.2 is not exactly 0.3), equality comparisons fail and results can differ between platforms or after reordering. For prices and quantities use integers in units of the tick or the smallest currency unit, or a fixed-point decimal type. Floating point is fine for model outputs such as theoretical values and Greeks, compared with a tolerance.',
      ['Where would you round, and who decides the rounding rule?', 'Why can the same floating-point sum give different results when you parallelise it?']
    ),
    q(
      'qd-m-throughput',
      'math',
      'mental-math',
      'Handling one message takes 2 microseconds on one core. How many messages per second can that core process? And roughly what happens to the time a message spends in the system at 80% load?',
      '1 second / 2 microseconds = 500,000 messages per second. Near capacity, queueing dominates: with random arrivals and service times (the simplest queue model) the average time in the system is the service time divided by one minus the load, so 2 / 0.2 = 10 microseconds at 80% load, and it grows without bound as the load approaches 100%.',
      ['Why do you care more about the 99.9th percentile than the average?']
    ),
    q(
      'qd-m-birthday',
      'math',
      'probability',
      'How many people do you need in a room before two of them probably share a birthday? Why does that matter for hash tables?',
      '23 people give a probability just over 50% (about 50.7%). The number of pairs grows with the square of the group size, so collisions appear when the number of items is around the square root of the number of buckets (roughly 1.2 times the square root for a 50% chance). A hash with N possible values is expected to collide after about the square root of N items, not N.',
      ['With a 32-bit hash, roughly how many keys before a collision is likely? (around 77,000; the square root of 2 to the 32 is 65,536)']
    ),
    q(
      'qd-fit-pushback',
      'fit',
      'backtesting',
      'Tell me about a time you pushed back on a design decision or a deadline.',
      `${NO_SINGLE} ${UNVERIFIABLE} Strong: a concrete situation, the technical reason for the objection, how it was raised (with data or a prototype, not just opinion), and willingness to commit once the decision was made.`,
      ['What would you have done if you had been overruled?']
    ),
    q(
      'qd-fit-incident',
      'fit',
      'backtesting',
      'Describe a production problem you were involved in. What did you change afterwards?',
      `${NO_SINGLE} ${UNVERIFIABLE} Strong: stabilise first and investigate second, a clear timeline, the root cause rather than the symptom, and a lasting change (a test, an alert, a limit, a kill switch) instead of "be more careful".`,
      ['In a trading system, what should happen automatically when something looks wrong?']
    ),
  ],

  'quant-risk': [
    q(
      'rq-var-scaling',
      'measures',
      'risk',
      'The one-day 99% VaR of a book is 10 million. What is the ten-day VaR under the usual scaling, and when is that scaling wrong?',
      'Square-root-of-time scaling gives 10 x the square root of 10, about 31.6 million. It assumes independent, identically distributed returns with constant volatility and an unchanged position. It fails with volatility clustering and autocorrelated returns, with fat tails, with options (non-linear positions), and when positions cannot be held or liquidated as assumed.',
      ['If returns are positively autocorrelated, is the true ten-day VaR higher or lower than the scaled number? (higher)']
    ),
    q(
      'rq-sens-vega',
      'sensitivities',
      'options',
      'A book has vega of plus 2 million per volatility point and implied volatility falls by 1.5 points across the surface. What is the P&L, and what does the number hide?',
      'About minus 3 million (2 million x -1.5). It hides where on the surface the vega sits: a parallel move is rare, so vega by expiry and strike (term structure and skew exposure) matters, as do second-order effects such as volga and vanna for large moves.',
      ['The desk says it is "vega neutral". What would you ask next?']
    ),
    q(
      'rq-credit-two',
      'credit',
      'risk',
      'You hold two loans of 10 million each, both with a 2% default probability and 50% loss given default. What is the expected loss of the pair, and does the correlation between the defaults change it?',
      'Expected loss is 2 x 10 million x 2% x 50% = 200,000. Correlation does not change the expected loss, because expectations add. It changes the distribution: if the defaults are independent, both default with probability 0.04%; if perfectly correlated, with probability 2%. So the tail loss and the capital needed rise with correlation.',
      ['Why does a diversified loan book still need capital?', 'What happens to default correlation in a recession?']
    ),
    q(
      'rq-fit-limit',
      'fit',
      'risk',
      'On a stressed day a desk breaches its limit and the head of the desk asks you for a temporary increase. What do you do?',
      `${NO_SINGLE} Strong: establish the facts (how large, why, how liquid the positions are, what cutting would cost), follow the escalation process rather than deciding alone, separate a passive breach from one caused by new risk-taking, set a time limit and conditions if an increase is granted, and document it.`,
      ['What if cutting the position today clearly costs more than holding it?']
    ),
    q(
      'rq-fit-board',
      'fit',
      'risk',
      'Explain value at risk to a board member in three sentences, including what it does not tell them.',
      'A good answer: on a normal day we expect to lose no more than X with 99% confidence, so a worse loss should happen two or three times a year. It says nothing about how bad those worse days are. It is built from recent history, so it can understate risk after a calm period.',
      ['The board member asks: "So the most we can lose is X?" What do you say?']
    ),
  ],

  'quant-desk': [
    q(
      'dq-p-forward',
      'pricing',
      'options',
      'A stock is at 100, pays no dividends, and the one-year interest rate is 5% with annual compounding. What is the one-year forward price? If the forward trades at 107, what do you do?',
      'The forward price is 100 x 1.05 = 105, the cost of buying the stock today and carrying it. At 107 the forward is too high: sell the forward at 107, borrow 100 and buy the stock. In one year deliver the stock for 107 and repay 105, a riskless profit of 2 per share.',
      ['How does a dividend of 3 paid just before maturity change the forward? (105 - 3 = 102)', 'Why does the expected growth rate of the stock not appear?']
    ),
    q(
      'dq-s-martingale',
      'stochastic',
      'returns',
      'W is a Brownian motion. Is W squared a martingale? What about W squared minus t?',
      'By Ito, d(W^2) = 2 W dW + dt. The dt term is a drift, so W squared is not a martingale; its expectation grows as t. Subtracting t removes the drift: W^2 - t is a martingale.',
      ['Is exp(W) a martingale? What do you have to multiply it by? (no; exp(W - t/2) is)', 'What is the expected value of W to the fourth power at time t? (3 t squared)']
    ),
    q(
      'dq-n-variance',
      'numerics',
      'options',
      'Your Monte Carlo price is too noisy. What can you do apart from running more paths?',
      'Variance reduction. Antithetic variates: pair each path with its mirror image, cheap and useful for payoffs that are monotonic in the random draws. Control variates: subtract a related payoff with a known price, such as a vanilla or geometric-average option, very effective when the correlation is high. Importance sampling: shift the sampling towards the region that matters, useful for deep out-of-the-money or rare-event payoffs. Quasi-random (low-discrepancy) sequences improve convergence in moderate dimensions. Also compute Greeks with pathwise or likelihood-ratio methods instead of bumping with fresh random numbers.',
      ['Why must you use the same random numbers when you bump for a Greek?']
    ),
    q(
      'dq-d-breakeven',
      'desk',
      'options',
      'You are long an option and delta-hedged. How big a daily move in the stock do you need to pay for the time decay?',
      'Gamma P&L is about one half x gamma x the squared move, and under Black-Scholes theta is about minus one half x gamma x S squared x implied variance per day. They offset when the daily move equals the implied daily volatility: annual implied volatility divided by the square root of about 252. With 16% implied volatility that is roughly 1% a day. You make money if the stock realises more than the implied volatility you paid.',
      ['Gamma is 0.05 per dollar and the stock moves 2 dollars. What is the gamma P&L per option? (0.5 x 0.05 x 4 = 0.10)']
    ),
    q(
      'dq-fit-bug',
      'fit',
      'risk',
      'You discover a bug in a pricing model that has been live for a month. What do you do first?',
      `${NO_SINGLE} Strong: tell the desk head and risk immediately rather than fixing it quietly, size the impact on prices, hedges and reported P&L, decide with them whether to switch the model off or apply a manual adjustment, then fix, test against an independent implementation and write down what happened.`,
      ['The effect is small and in the desk\'s favour. Does that change anything?']
    ),
    q(
      'dq-fit-explain',
      'fit',
      'options',
      'Explain gamma to a new sales person in one minute.',
      'A good answer avoids formulas: delta is how much the option price moves when the stock moves; gamma is how fast that delta changes. An option owner with gamma gets longer as the stock rises and shorter as it falls, so re-hedging means selling high and buying low, which earns money when the stock moves a lot. The price of that benefit is the time decay paid every day.',
      ['Now the sales person asks who is on the other side of that. What do you say?']
    ),
  ],

  'pe-fit': [
    q(
      'pf-week',
      'motivation',
      'pe-model',
      'What do you think an associate at a fund like this does all week, and which part would you enjoy least?',
      `${NO_SINGLE} Strong: a realistic split (screening and modelling new deals, diligence with advisers, financing, investment committee papers, portfolio company monitoring), an honest least-favourite part, and no illusion that it is mostly "strategy".`,
      ['Most deals you work on will not close. How do you deal with that?']
    ),
    q(
      'pf-alternatives',
      'motivation',
      'pe-model',
      'Why not stay in banking, or go to a hedge fund instead?',
      `${NO_SINGLE} Strong: a real comparison. Banking advises and moves on; a buyout fund owns the company for years and lives with the result. Public-market investing has shorter horizons, liquid positions and no control. The reason should fit the candidate's own experience.`,
      ['What would make you leave private equity after two years?']
    ),
    q(
      'pf-deal-mistake',
      'deal',
      'deal-evaluation',
      'Tell me about an investment or a deal you think was a mistake, your own or one you have studied. Change the names if you need to.',
      `${UNVERIFIABLE} Judge the reasoning: what the thesis was, which assumption failed, whether it could have been seen at the time, and what the candidate takes from it. Weak answers blame bad luck or the market only.`,
      ['Was it a bad decision or a bad outcome?', 'Which diligence question would have caught it?']
    ),
    q(
      'pf-deal-diligence',
      'deal',
      'deal-evaluation',
      'On the transaction you know best, what was the single finding in diligence that mattered most?',
      `${UNVERIFIABLE} Strong: one specific finding (customer churn, a contract term, quality of earnings adjustments, a capex backlog), why it changed the price, the structure or the decision, and the candidate's own view.`,
      ['How did it change the valuation?']
    ),
    q(
      'pf-management',
      'investor',
      'deal-evaluation',
      'You get three meetings with a management team before you bid. How do you tell a good team from a bad one?',
      `${NO_SINGLE} Strong: do they know their numbers and their customers in detail, are they honest about what went wrong, does the plan match the track record, how deep is the team below the chief executive, how do they react to challenge, and are their incentives aligned (are they investing their own money). References and past budget accuracy beat charisma.`,
      ['The chief executive is impressive but the finance director cannot explain the working capital. What do you do?']
    ),
    q(
      'pf-budget-miss',
      'self',
      'pe-model',
      'A portfolio company chief executive has missed budget two quarters in a row and tells you it is temporary. How do you handle the conversation?',
      `${NO_SINGLE} Strong: prepare with the numbers first, ask what has changed and what the leading indicators show, separate market causes from execution, agree specific actions and dates, be respectful but clear about consequences, and inform the partner early.`,
      ['At what point do you change the management?']
    ),
    q(
      'pf-edge',
      'self',
      'pe-model',
      'What will you be better at than the other associates who start with you?',
      `${NO_SINGLE} Strong: one specific strength with evidence, relevant to the job (a sector, modelling speed, languages, sourcing, dealing with founders), stated without arrogance.`,
      ['And what will they be better at than you?']
    ),
  ],

  'pe-technicals': [
    q(
      'pt-sources-uses',
      'mechanics',
      'lbo',
      'A fund buys a company with 50 of EBITDA at 10 times, pays fees of 2% of enterprise value and borrows 5 times EBITDA. Give me the sources and uses.',
      'Uses: enterprise value 500 plus fees 10 = 510. Sources: debt 250 and sponsor equity 260. Equity is about 51% of the total.',
      ['The target has 30 of cash on its balance sheet that you can use. What changes? (equity falls to 230)', 'Why do fees reduce your return even if the business performs exactly to plan?']
    ),
    q(
      'pt-leverage-returns',
      'returns',
      'pe-returns',
      'Same company, bought for 100 and sold for 150 after five years, no debt paid down. Compare the return with 60% debt and with 40% debt.',
      'With 60% debt: equity 40 becomes 150 - 60 = 90, a MOIC of 2.25x, about 18% IRR. With 40% debt: equity 60 becomes 150 - 40 = 110, about 1.8x, roughly 13% IRR. More leverage magnifies the equity return on the same asset return, and would magnify a loss in the same way.',
      ['Now the company is sold for 90 instead. What are the two outcomes? (0.75x against about 0.83x)', 'Interest has to be paid along the way. How does that change the comparison?']
    ),
    q(
      'pt-covenants',
      'debt',
      'levfin',
      'What is the difference between maintenance covenants and incurrence covenants?',
      'Maintenance covenants are tested regularly, usually every quarter, whatever the company does: for example a maximum leverage ratio or minimum interest cover. A breach is a default unless waived or cured. Incurrence covenants are tested only when the company takes an action, such as raising more debt, paying a dividend or making an acquisition. Traditional bank loans carry maintenance covenants; high-yield bonds and covenant-lite loans rely on incurrence tests, which gives the sponsor more room when performance weakens.',
      ['What is an equity cure?', 'As a sponsor, which do you prefer, and what do you pay for it?']
    ),
    q(
      'pt-carry-math',
      'fund',
      'pe-model',
      'A fund of 1,000 returns 2,000 to investors and the manager in total. Carry is 20%, the hurdle has been cleared and there is a full catch-up. Ignore fees. How much carry does the manager earn?',
      'Profit is 1,000. With the hurdle cleared and a full catch-up, the manager ends up with 20% of all profit: 200. Investors receive 1,800, a net multiple of 1.8x against a gross 2.0x.',
      ['What would the carry be with no catch-up and an 8% hurdle that had compounded to 400 of preferred return? (20% of the 600 above the hurdle: 120)']
    ),
    q(
      'pt-jcurve',
      'fund',
      'pe-model',
      'What is the J-curve, and what is the difference between gross and net IRR?',
      'In its first years a fund shows negative returns: fees are charged on committed capital and investments are held at cost while costs are expensed, before any value is created or realised. Later, gains and exits lift the return, giving a J shape. Gross IRR is the return on the investments themselves; net IRR is what investors receive after management fees, carry and fund expenses, and it is always lower.',
      ['How can a subscription credit line change a fund\'s reported IRR without changing the money made?']
    ),
  ],

  'pe-case': [
    q(
      'pc-labs',
      'brief',
      'deal-evaluation',
      'Case, with a made-up company. A British group of food-safety testing laboratories has revenue of 120 million pounds, growing 6% a year, with an EBITDA margin of 22%. Customers are food producers and supermarkets who must test by law. A family owns it and is asking 11 times EBITDA. How do you approach it?',
      'EBITDA is 26.4 million, so the ask is an enterprise value of about 290 million. Strong answers ask about contract length and renewal rates, customer concentration (supermarkets have buying power), price against volume in the 6% growth, laboratory utilisation and capex for equipment, accreditation and the cost of a quality failure, staff availability, and whether customers could test in-house. Thesis levers: add-on laboratories in a fragmented market, automation and network density, new test types, moving into neighbouring sectors such as pharma or environmental testing. Risks: pricing pressure from large customers, a reputational incident, wage inflation for technicians, and paying a full multiple for mid-single-digit growth.',
      ['Two supermarket groups are 35% of revenue. How do you get comfortable?', 'The family wants to keep 25%. How does that change your structure?', 'What growth do you need to believe to make this work at 11 times?']
    ),
    q(
      'pc-gyms',
      'brief',
      'deal-evaluation',
      'Case, with a made-up company. A Dutch low-cost gym chain has 60 clubs, revenue of 90 million euros and an EBITDA margin of 25%. It opens about eight clubs a year. A fund is selling it at 8 times EBITDA. What do you want to understand first?',
      'EBITDA is 22.5 million, so the price is an enterprise value of 180 million. Strong answers start with unit economics: the cost to open a club, how long it takes to mature, the payback period and the return on capital per club; then membership churn and pricing, like-for-like growth of mature clubs against growth from openings, and how many more sites the market can take. They ask how leases are treated, because rent is the main fixed cost and EBITDA before and after lease costs gives very different multiples. Thesis: roll-out funded from cash flow, price increases, add-on products. Risks: operating leverage in a downturn, new competitors near existing clubs, maintenance capex being understated, and a roll-out that slows just when the next buyer has to believe in it.',
      ['Mature clubs are flat and all the growth comes from new openings. Is that a problem?', 'How would you look at the multiple once you count the leases as debt?', 'How much leverage would you put on a business with this much fixed cost?']
    ),
  ],

  'pe-paper-lbo': [
    q(
      'plbo-sensecheck',
      'returns',
      'mental-math',
      'You have calculated a MOIC of 2.7x over five years. Before you tell me the IRR, give me a range it must be in and say how you know.',
      'It must be between about 20% and 25%, because 2.5x in five years is about 20% and 3x in five years is about 25%. The exact figure is about 22%.',
      ['And 1.5x in three years? (about 14 to 15%)', 'Why is the IRR lower than the simple average of 34% a year?']
    ),
    q(
      'plbo-interpret',
      'interpretation',
      'pe-returns',
      'Looking at the case you just solved: which of the three return drivers would you least want to rely on, and what would you test first?',
      'Multiple expansion is the least reliable, because it depends on the market at exit and not on anything the fund controls. EBITDA growth depends on the plan being delivered; debt paydown depends on cash conversion and is the most mechanical. The first sensitivities to run are a lower exit multiple and slower EBITDA growth, and the break-even exit value at which the equity is just returned.',
      ['If EBITDA stays flat for the whole period, do you still make money on this deal?', 'What would a lender worry about that you, as the equity investor, do not?']
    ),
  ],
};
