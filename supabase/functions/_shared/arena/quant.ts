// Arena: quant quiz. Probability, mental arithmetic, trading and statistics.
import { tpl, type Template } from './lib.ts';

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const frac = (a: number, b: number) => `${a / gcd(a, b)}/${b / gcd(a, b)}`;
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k);

export const QUANT: Template[] = [
  tpl('q-coin-ev', 1, (r) => {
    const a = r.pick([14, 20, 26, 34, 40]), b = r.pick([4, 6, 8, 10]);
    return (f) => [
      f.t(`Fair coin: heads wins ${f.c(a)}, tails loses ${f.c(b)}. What is the expected value?`, `Faire Münze: bei Kopf gewinnst du ${f.c(a)}, bei Zahl verlierst du ${f.c(b)}. Wie hoch ist der Erwartungswert?`),
      [f.c((a - b) / 2), f.c(a - b), f.c((a + b) / 2), f.c(a / 2)],
      f.t(`Half of ${a} minus half of ${b}.`, `Halb mal ${a} minus halb mal ${b}.`),
    ];
  }),
  tpl('q-one-head', 1, (r) => {
    const k = r.pick([3, 4, 5, 6]), n = 2 ** k;
    return (f) => [
      f.t(`You flip ${k} fair coins. What is the chance of at least one head?`, `Du wirfst ${k} faire Münzen. Wie wahrscheinlich ist mindestens einmal Kopf?`),
      [`${n - 1}/${n}`, `1/${n}`, '1/2', `${n - 2}/${n}`],
      f.t(`One minus the chance of ${k} tails.`, `Eins minus die Chance auf ${k}-mal Zahl.`),
    ];
  }),
  tpl('q-two-dice', 1, (r) => {
    const s = r.pick([3, 4, 5, 6, 8, 9, 10, 11]), w = 6 - Math.abs(7 - s);
    return (f) => [
      f.t(`Two fair dice. What is the chance that they sum to ${s}?`, `Zwei faire Würfel. Wie wahrscheinlich ist die Summe ${s}?`),
      [`${w}/36`, `${w + 1}/36`, `${w + 2}/36`, '1/11'],
      f.t(`${w} of 36 combinations give ${s}.`, `${w} von 36 Kombinationen ergeben ${s}.`),
    ];
  }),
  tpl('q-times', 1, (r) => {
    const a = r.pick([13, 17, 19, 23, 27, 34, 38]), b = r.pick([12, 14, 16, 18, 21, 25]);
    return (f) => [`${a} × ${b}`, [f.n(a * b), f.n(a * b + 10), f.n(a * b - a), f.n(a * b + b)], f.t(`${a} × ${b} = ${f.n(a * b)}.`, `${a} × ${b} = ${f.n(a * b)}.`)];
  }),
  tpl('q-fraction', 1, (r) => {
    const [a, b] = r.pick([[3, 8], [5, 8], [7, 8], [1, 16], [3, 16], [5, 16], [7, 16], [9, 16]] as const);
    const v = a / b;
    return (f) => [
      f.t(`What is ${a}/${b} as a decimal?`, `Was ist ${a}/${b} als Dezimalzahl?`),
      [f.n(v, 4), f.n(v + 0.05, 4), f.n(v + 0.0625, 4), f.n(v - 0.025, 4)],
      f.t(`1/${b} is ${f.n(1 / b, 4)}, times ${a}.`, `1/${b} ist ${f.n(1 / b, 4)}, mal ${a}.`),
    ];
  }),
  tpl('q-sequence', 1, (r) => {
    const a = r.pick([2, 3, 5, 7]), d = r.pick([2, 3, 4]), g = r.pick([1, 2, 3]);
    // Differences grow by g each step.
    const s = [0, 1, 2, 3, 4, 5].map((i) => a + i * d + (g * i * (i - 1)) / 2);
    return (f) => [
      f.t(`What comes next? ${s.slice(0, 5).join(', ')}, …`, `Wie geht es weiter? ${s.slice(0, 5).join(', ')}, …`),
      [f.n(s[5]), f.n(s[4] + s[4] - s[3]), f.n(s[5] + g), f.n(s[5] + 2 * g + 1)],
      f.t(`The steps grow by ${g} each time.`, `Die Abstände wachsen jedes Mal um ${g}.`),
    ];
  }),
  tpl('q-die-even', 1, (r) => {
    const even = r.pick([true, false]), k = r.pick([1, 2, 3, 4, 10]);
    const sum = even ? 12 : 9;
    return (f) => [
      f.t(`You roll a fair die and win ${f.c(k)} per dot, but only if the number is ${even ? 'even' : 'odd'}. What is the game worth?`, `Du wirfst einen fairen Würfel und gewinnst ${f.c(k)} pro Auge, aber nur bei ${even ? 'geraden' : 'ungeraden'} Zahlen. Was ist das Spiel wert?`),
      [f.c((sum * k) / 6, 2), f.c(3.5 * k, 2), f.c((sum * k) / 3, 2), f.c(1.75 * k, 2)],
      f.t(`${even ? '2 + 4 + 6' : '1 + 3 + 5'} = ${sum}, divided by all 6 sides.`, `${even ? '2 + 4 + 6' : '1 + 3 + 5'} = ${sum}, geteilt durch alle 6 Seiten.`),
    ];
  }),
  tpl('q-percent', 1, (r) => {
    const p = r.pick([15, 35, 45, 65, 85]), x = r.pick([140, 180, 220, 260, 340]);
    return (f) => [
      f.t(`What is ${f.p(p)} of ${x}?`, `Wie viel sind ${f.p(p)} von ${x}?`),
      [f.n((p * x) / 100), f.n(((p + 5) * x) / 100), f.n(((p - 5) * x) / 100), f.n((p * x) / 100 + 4)],
      f.t(`${f.p(10)} is ${f.n(x / 10)}, ${f.p(5)} is ${f.n(x / 20)}. Add up.`, `${f.p(10)} sind ${f.n(x / 10)}, ${f.p(5)} sind ${f.n(x / 20)}. Zusammenzählen.`),
    ];
  }),

  tpl('q-binomial', 2, (r) => {
    const n = r.pick([4, 5, 6]), k = r.pick([2, 3]), c = choose(n, k), t = 2 ** n;
    return (f) => [
      f.t(`You flip ${n} fair coins. What is the chance of exactly ${k} heads?`, `Du wirfst ${n} faire Münzen. Wie wahrscheinlich ist genau ${k}-mal Kopf?`),
      [`${c}/${t}`, `${n}/${t}`, `${k}/${n}`, `${c + 2}/${t}`],
      f.t(`${c} ways to place the heads, out of ${t}.`, `${c} Möglichkeiten für die Köpfe, von ${t}.`),
    ];
  }),
  tpl('q-sd-sum', 2, (r) => {
    const [a, b, c] = r.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]] as const);
    return (f) => [
      f.t(`Two independent positions have standard deviations of ${f.m(a)} and ${f.m(b)}. What is the standard deviation of both together?`, `Zwei unabhängige Positionen haben Standardabweichungen von ${f.m(a)} und ${f.m(b)}. Wie hoch ist die Standardabweichung zusammen?`),
      [f.m(c), f.m(a + b), f.m((a + b) / 2), f.m(b - a)],
      f.t(`Variances add up: √(${a}² + ${b}²).`, `Varianzen addieren sich: √(${a}² + ${b}²).`),
    ];
  }),
  tpl('q-two-headed', 2, (r) => {
    const k = r.pick([2, 3, 4, 5]), n = 2 ** k;
    return (f) => [
      f.t(`One coin is fair, one has two heads. You pick one at random and flip ${k} heads in a row. What is the chance it is the two-headed coin?`, `Eine Münze ist fair, eine hat zwei Köpfe. Du nimmst zufällig eine und wirfst ${k}-mal nacheinander Kopf. Wie wahrscheinlich ist es die mit zwei Köpfen?`),
      [`${n}/${n + 1}`, `${n - 1}/${n}`, '1/2', `${k}/${k + 1}`],
      f.t(`Weights 1 and 1/${n}: 1 / (1 + 1/${n}).`, `Gewichte 1 und 1/${n}: 1 / (1 + 1/${n}).`),
    ];
  }),
  tpl('q-urn', 2, (r) => {
    const a = r.pick([3, 4, 5, 6]), b = r.pick([2, 3, 4, 5]), n = a + b;
    return (f) => [
      f.t(`An urn holds ${a} red and ${b} blue balls. You draw two without putting back. What is the chance both are red?`, `In einer Urne sind ${a} rote und ${b} blaue Kugeln. Du ziehst zwei ohne Zurücklegen. Wie wahrscheinlich sind beide rot?`),
      [frac(a * (a - 1), n * (n - 1)), frac(a * a, n * n), frac(a, n), frac(a * b, n * (n - 1))],
      `${a}/${n} × ${a - 1}/${n - 1}.`,
    ];
  }),
  tpl('q-waiting', 2, (r) => {
    const [en, de, n] = r.pick([
      ['roll a six with one die', 'mit einem Würfel eine Sechs wirfst', 6],
      ['roll a double with two dice', 'mit zwei Würfeln einen Pasch wirfst', 6],
      ['roll a total of 7 with two dice', 'mit zwei Würfeln die Summe 7 wirfst', 6],
      ['roll a total of 9 with two dice', 'mit zwei Würfeln die Summe 9 wirfst', 9],
      ['roll a total of 10 with two dice', 'mit zwei Würfeln die Summe 10 wirfst', 12],
      ['roll a total of 4 with two dice', 'mit zwei Würfeln die Summe 4 wirfst', 12],
      ['get three heads at once with three coins', 'mit drei Münzen gleichzeitig dreimal Kopf wirfst', 8],
      ['roll a total of 11 with two dice', 'mit zwei Würfeln die Summe 11 wirfst', 18],
    ] as const);
    return (f) => [
      f.t(`How many tries does it take on average until you ${en}?`, `Wie viele Versuche brauchst du im Schnitt, bis du ${de}?`),
      [f.n(n), f.n(n / 2, 1), f.n(n + 3), f.n(n * 2)],
      f.t(`The chance per try is 1/${n}, so the average wait is ${n}.`, `Die Chance pro Versuch ist 1/${n}, die mittlere Wartezeit also ${n}.`),
    ];
  }),
  tpl('q-annual-vol', 2, (r) => {
    const d = r.pick([0.5, 1, 1.5, 2, 2.5]);
    return (f) => [
      f.t(`Daily volatility is ${f.p(d)}. What is the annual volatility with 256 trading days?`, `Die Tagesvolatilität ist ${f.p(d)}. Wie hoch ist die Jahresvolatilität bei 256 Handelstagen?`),
      [f.p(d * 16), f.p(d * 256), f.p(d * 12), f.p(d * 20)],
      f.t('Multiply by √256 = 16.', 'Mal √256 = 16.'),
    ];
  }),
  tpl('q-reroll', 2, (r) => {
    const n = r.pick([4, 6, 8, 10, 12, 20]), mean = (n + 1) / 2;
    const v = (Math.floor(mean) * mean + ((n + Math.floor(mean) + 1) * (n - Math.floor(mean))) / 2) / n;
    return (f) => [
      f.t(`You roll a fair ${n}-sided die and win the number in dollars. You may roll again once, then the second roll counts. What is the game worth?`, `Du wirfst einen fairen Würfel mit ${n} Seiten und gewinnst die Zahl in Franken. Du darfst einmal neu werfen, dann zählt der zweite Wurf. Was ist das Spiel wert?`),
      [f.c(v, 2), f.c(mean, 2), f.c((mean + n) / 2, 2), f.c(v + 0.75, 2)],
      f.t(`Roll again below ${f.n(mean)}. Otherwise keep the number.`, `Unter ${f.n(mean)} neu werfen, sonst behalten.`),
    ];
  }),
  tpl('q-edge', 2, (r) => {
    const v = r.pick([48, 72, 95, 101]), a = r.pick([0.2, 0.3, 0.5]), n = r.pick([200, 500, 1000]), sell = r.pick([true, false]);
    const b = 0.4;
    return (f) => [
      f.t(`You quote ${f.n(v - b, 2)} bid, ${f.n(v + a, 2)} ask. Fair value is ${f.n(v, 2)}. Someone ${sell ? `buys ${f.n(n)} from you` : `sells you ${f.n(n)}`}. What is your expected profit?`, `Du stellst ${f.n(v - b, 2)} Geld, ${f.n(v + a, 2)} Brief. Der faire Wert ist ${f.n(v, 2)}. Jemand ${sell ? `kauft ${f.n(n)} Stück von dir` : `verkauft dir ${f.n(n)} Stück`}. Wie hoch ist dein erwarteter Gewinn?`),
      [f.n((sell ? a : b) * n, 0), f.n((sell ? b : a) * n, 0), f.n((a + b) * n, 0), f.n(((a + b) / 2) * n + 10, 0)],
      f.t('Only the distance between your traded price and fair value counts.', 'Es zählt nur der Abstand zwischen deinem Handelspreis und dem fairen Wert.'),
    ];
  }),
  tpl('q-beta', 2, (r) => {
    const c = r.pick([0.2, 0.4, 0.5, 0.6]), a = r.pick([30, 40, 50]), m = r.pick([10, 20]);
    return (f) => [
      f.t(`Correlation with the market ${f.n(c)}, share volatility ${f.p(a)}, market volatility ${f.p(m)}. What is the beta?`, `Korrelation mit dem Markt ${f.n(c)}, Volatilität der Aktie ${f.p(a)}, des Marktes ${f.p(m)}. Wie hoch ist das Beta?`),
      [f.n((c * a) / m, 2), f.n(a / m, 2), f.n((c * m) / a, 2), f.n((c * a) / m + 0.3, 2)],
      f.t('Correlation times share volatility divided by market volatility.', 'Korrelation mal Volatilität der Aktie geteilt durch die des Marktes.'),
    ];
  }),

  tpl('q-kelly', 3, (r) => {
    const p = r.pick([55, 60, 65, 70]), b = r.pick([1, 2]);
    const v = p - (100 - p) / b;
    return (f) => [
      f.t(`You win a bet with ${f.p(p)} probability. A win pays ${b} to 1. What share of your money does the Kelly criterion say to bet?`, `Du gewinnst eine Wette mit ${f.p(p)} Wahrscheinlichkeit. Ein Gewinn zahlt ${b} zu 1. Welchen Anteil deines Geldes setzt du nach Kelly?`),
      [f.p(v), f.p(p), f.p(v / 2), f.p(p - 50 + 1)],
      f.t(`Win chance minus loss chance divided by the odds: ${p} − ${100 - p}/${b}.`, `Gewinnchance minus Verlustchance geteilt durch die Quote: ${p} − ${100 - p}/${b}.`),
    ];
  }),
  tpl('q-parity', 3, (r) => {
    const s = r.pick([95, 100, 104, 110]), k = r.pick([90, 100, 105]), p = r.pick([3, 4, 6]);
    const c = p + s - k;
    if (c < Math.max(1, s - k + 1)) return () => ['', ['', '', '', ''], ''];
    return (f) => [
      f.t(`Share price ${s}, strike ${k}, no interest, no dividends. The call costs ${c}. What is the put with the same strike and expiry worth?`, `Aktie ${s}, Strike ${k}, kein Zins, keine Dividende. Der Call kostet ${c}. Was ist der Put mit gleichem Strike und Verfall wert?`),
      [f.n(p), f.n(c + s - k), f.n(c), f.n(p + 2)],
      f.t('Put-call parity: put = call − share price + strike.', 'Put-Call-Parität: Put = Call − Aktie + Strike.'),
    ];
  }),
  tpl('q-collector', 3, (r) => {
    const n = r.pick([3, 4, 5, 6]);
    let h = 0;
    for (let i = 1; i <= n; i++) h += 1 / i;
    return (f) => [
      f.t(`Each pack holds one of ${n} cards at random. How many packs do you need on average to have all ${n}?`, `In jeder Packung ist zufällig eine von ${n} Karten. Wie viele Packungen brauchst du im Schnitt, bis du alle ${n} hast?`),
      [f.n(n * h, 1), f.n(n, 1), f.n(n * n, 1), f.n(n * h - 1.5, 1)],
      f.t(`${n} × (1 + 1/2 + … + 1/${n}).`, `${n} × (1 + 1/2 + … + 1/${n}).`),
    ];
  }),
  tpl('q-ruin', 3, (r) => {
    const a = r.pick([2, 3, 4, 5]), n = r.pick([10, 12, 15, 20]);
    return (f) => [
      f.t(`You start with ${f.c(a)} and bet ${f.c(1)} on a fair coin each time. You stop at ${f.c(n)} or at zero. What is the chance you reach ${f.c(n)}?`, `Du startest mit ${f.c(a)} und setzt jedes Mal ${f.c(1)} auf eine faire Münze. Du hörst bei ${f.c(n)} oder bei null auf. Wie wahrscheinlich erreichst du ${f.c(n)}?`),
      [frac(a, n), '1/2', frac(n - a, n), frac(1, n)],
      f.t(`In a fair game your average stays ${a}, so the chance is ${a} of ${n}.`, `In einem fairen Spiel bleibt dein Mittelwert ${a}, die Chance ist also ${a} von ${n}.`),
    ];
  }),
  tpl('q-max', 3, (r) => {
    const n = r.pick([4, 6, 8, 10]), v = ((n + 1) * (4 * n - 1)) / (6 * n);
    return (f) => [
      f.t(`You roll two fair ${n}-sided dice. What is the expected value of the higher one?`, `Du wirfst zwei faire Würfel mit ${n} Seiten. Was ist der Erwartungswert der höheren Zahl?`),
      [f.n(v, 2), f.n((n + 1) / 2, 2), f.n((3 * n) / 4 - 0.6, 2), f.n(v + 0.6, 2)],
      f.t('Sum over k of k × (2k − 1) / n². About two thirds of the way up.', 'Summe über k von k × (2k − 1) / n². Rund zwei Drittel des Weges nach oben.'),
    ];
  }),
  tpl('q-tstat', 3, (r) => {
    const s = r.pick([0.5, 0.8, 1, 1.2, 1.5]), y = r.pick([4, 9, 16]);
    return (f) => [
      f.t(`A strategy has an annual Sharpe ratio of ${f.n(s)} over ${y} years. What is the t-statistic of its return, roughly?`, `Eine Strategie hat über ${y} Jahre eine jährliche Sharpe Ratio von ${f.n(s)}. Wie hoch ist die t-Statistik der Rendite ungefähr?`),
      [f.n(s * Math.sqrt(y), 1), f.n(s * y, 1), f.n(s, 1), f.n(s * Math.sqrt(y) + 0.7, 1)],
      f.t(`Sharpe times the square root of the years: ${f.n(s)} × ${Math.sqrt(y)}.`, `Sharpe mal Wurzel aus den Jahren: ${f.n(s)} × ${Math.sqrt(y)}.`),
    ];
  }),
  tpl('q-hedge', 3, (r) => {
    const n = r.pick([10, 20, 50]), d = r.pick([0.3, 0.4, 0.6, 0.7]), short = r.pick([true, false]);
    const v = n * 100 * d, w = n * 100 * (1 - d);
    const buy = (f: { t: (a: string, b: string) => string; n: (x: number) => string }, x: number) => f.t(`Buy ${f.n(x)} shares`, `${f.n(x)} Aktien kaufen`);
    const sell = (f: { t: (a: string, b: string) => string; n: (x: number) => string }, x: number) => f.t(`Sell ${f.n(x)} shares`, `${f.n(x)} Aktien verkaufen`);
    return (f) => [
      f.t(`You are ${short ? 'short' : 'long'} ${n} call contracts of 100 shares each, delta ${f.n(d)}. How do you become delta-neutral?`, `Du bist ${n} Call-Kontrakte zu je 100 Aktien ${short ? 'short' : 'long'}, Delta ${f.n(d)}. Wie wirst du deltaneutral?`),
      short ? [buy(f, v), sell(f, v), buy(f, w), buy(f, n * 100)] : [sell(f, v), buy(f, v), sell(f, w), sell(f, n * 100)],
      f.t(`Position delta is ${short ? '−' : '+'}${f.n(v)}. Take the opposite in shares.`, `Das Delta der Position ist ${short ? '−' : '+'}${f.n(v)}. Halte in Aktien das Gegenteil.`),
    ];
  }),
  tpl('q-combine', 3, (r) => {
    const k = r.pick([4, 9, 16]), s = r.pick([0.4, 0.5, 0.6, 0.7]);
    return (f) => [
      f.t(`You combine ${k} uncorrelated strategies with equal risk, each with a Sharpe ratio of ${f.n(s)}. What is the combined Sharpe ratio?`, `Du kombinierst ${k} unkorrelierte Strategien mit gleichem Risiko, jede mit Sharpe Ratio ${f.n(s)}. Wie hoch ist die gemeinsame Sharpe Ratio?`),
      [f.n(s * Math.sqrt(k), 1), f.n(s * k, 1), f.n(s, 1), f.n(s * Math.sqrt(k) + 0.5, 1)],
      f.t(`Return grows ${k} times, risk only ${Math.sqrt(k)} times.`, `Der Ertrag wächst ${k}-mal, das Risiko nur ${Math.sqrt(k)}-mal.`),
    ];
  }),
];
