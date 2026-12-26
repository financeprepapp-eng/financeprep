// Arena: private equity quiz.
import { facts, tpl, type Template } from './lib.ts';

export const PE: Template[] = [
  tpl('pe-moic', 1, (r) => {
    const i = r.pick([80, 120, 150, 200]), k = r.pick([1.5, 2, 2.5, 3, 3.5]);
    return (f) => [
      f.t(`A fund invests ${f.m(i)} of equity and gets ${f.m(i * k)} back. What is the MOIC?`, `Ein Fonds investiert ${f.m(i)} Eigenkapital und bekommt ${f.m(i * k)} zurück. Wie hoch ist der MOIC?`),
      [f.x(k), f.x(k - 1), f.x(k + 0.5), f.x(k + 1)],
      f.t('Money back divided by money invested.', 'Rückfluss geteilt durch Einsatz.'),
    ];
  }),
  tpl('pe-exit', 1, (r) => {
    const b = r.pick([40, 60, 75, 90]), k = r.pick([8, 10, 12]), d = r.pick([150, 200, 250]);
    return (f) => [
      f.t(`At exit: EBITDA ${f.m(b)}, multiple ${f.x(k)}, net debt ${f.m(d)}. What is left for equity?`, `Beim Exit: EBITDA ${f.m(b)}, Multiple ${f.x(k)}, Nettoschulden ${f.m(d)}. Was bleibt fürs Eigenkapital?`),
      [f.m(b * k - d), f.m(b * k), f.m(b * k + d), f.m(b * k - 2 * d)],
      f.t('Enterprise value minus net debt.', 'Unternehmenswert minus Nettoschulden.'),
    ];
  }),
  tpl('pe-lev', 1, (r) => {
    const b = r.pick([30, 40, 60, 80]), k = r.pick([3, 4, 4.5, 5, 6]);
    return (f) => [
      f.t(`A buyout uses ${f.m(b * k)} of debt. EBITDA is ${f.m(b)}. How high is the leverage?`, `Ein Buyout nutzt ${f.m(b * k)} Schulden. Das EBITDA ist ${f.m(b)}. Wie hoch ist der Leverage?`),
      [f.x(k), f.x(k + 1), f.x(k - 1), f.x(k + 0.5)],
      f.t('Debt divided by EBITDA.', 'Schulden geteilt durch EBITDA.'),
    ];
  }),
  tpl('pe-cheque', 1, (r) => {
    const b = r.pick([40, 50, 70, 100]), k = r.pick([9, 10, 12]), l = r.pick([4, 5, 6]);
    return (f) => [
      f.t(`Purchase at ${f.x(k)} EBITDA of ${f.m(b)}, financed with ${f.x(l)} debt. How much equity is needed, before fees?`, `Kauf zu ${f.x(k)} auf ein EBITDA von ${f.m(b)}, finanziert mit ${f.x(l)} Schulden. Wie viel Eigenkapital braucht es, vor Gebühren?`),
      [f.m(b * (k - l)), f.m(b * l), f.m(b * k), f.m(b * (k - l + 1))],
      f.t(`The equity covers the rest: ${f.x(k - l)} EBITDA.`, `Das Eigenkapital deckt den Rest: ${f.x(k - l)} EBITDA.`),
    ];
  }),
  tpl('pe-fee', 1, (r) => {
    const c = r.pick([300, 400, 600, 800, 1500]), q = r.pick([1.5, 2, 1.75]);
    return (f) => [
      f.t(`A fund has ${f.m(c)} of commitments and charges a ${f.p(q)} management fee. How much is that per year?`, `Ein Fonds hat ${f.m(c)} Zusagen und verlangt ${f.p(q)} Management Fee. Wie viel ist das pro Jahr?`),
      [f.m((c * q) / 100), f.m((c * q) / 1000), f.m((c * (q + 0.5)) / 100), f.m((c * 20) / 100)],
      f.t('Commitments times the fee rate.', 'Zusagen mal Gebührensatz.'),
    ];
  }),
  tpl('pe-double', 1, (r) => {
    const [y, i] = r.pick([[3, 26], [4, 19], [5, 15], [6, 12], [2, 41]] as const);
    return (f) => [
      f.t(`You double your money in ${y} years. What is the IRR, roughly?`, `Du verdoppelst dein Geld in ${y} Jahren. Wie hoch ist die IRR ungefähr?`),
      [f.p(i), f.p(100 / y, 0), f.p(i + 14), f.p(i - 6)],
      f.t(`2 to the power of 1/${y}, minus 1. The rule of 72 gives about ${f.p(72 / y, 0)}.`, `2 hoch 1/${y}, minus 1. Die 72er-Regel ergibt rund ${f.p(72 / y, 0)}.`),
    ];
  }),
  facts('pe-facts', 1, [
    {
      q: ['Who provides most of the money in a private equity fund?', 'Wer gibt das meiste Geld in einen Private-Equity-Fonds?'],
      o: [['Limited partners', 'Limited Partners'], ['The general partner', 'Der General Partner'], ['The portfolio companies', 'Die Portfoliofirmen'], ['Investment banks', 'Investmentbanken']],
      why: ['Pension funds, insurers and others invest as LPs. The GP manages.', 'Pensionskassen, Versicherer und andere investieren als LPs. Der GP verwaltet.'],
    },
    {
      q: ['Which company is the best LBO candidate?', 'Welche Firma eignet sich am besten für einen LBO?'],
      o: [['Stable cash flows, low capex', 'Stabile Cashflows, wenig Investitionen'], ['Fast growth, negative cash flow', 'Starkes Wachstum, negativer Cashflow'], ['Very cyclical earnings', 'Stark schwankende Gewinne'], ['Already high debt', 'Bereits hohe Schulden']],
      why: ['Stable cash pays interest and reduces debt.', 'Stabiles Geld zahlt die Zinsen und baut Schulden ab.'],
    },
    {
      q: ['Same MOIC, but the exit comes two years later. What happens to the IRR?', 'Gleicher MOIC, aber der Exit kommt zwei Jahre später. Was passiert mit der IRR?'],
      o: [['It falls', 'Sie fällt'], ['It rises', 'Sie steigt'], ['It stays the same', 'Sie bleibt gleich'], ['It equals the MOIC', 'Sie entspricht dem MOIC']],
      why: ['The same gain spread over more years is a lower yearly return.', 'Derselbe Gewinn über mehr Jahre ist eine tiefere Rendite pro Jahr.'],
    },
    {
      q: ['Which debt is paid back first in a buyout?', 'Welche Schulden werden bei einem Buyout zuerst zurückgezahlt?'],
      o: [['Senior secured loans', 'Vorrangige besicherte Kredite'], ['Mezzanine', 'Mezzanine'], ['Shareholder loans', 'Gesellschafterdarlehen'], ['Unsecured high-yield bonds', 'Unbesicherte High-Yield-Anleihen']],
      why: ['Senior lenders have first claim on cash and security.', 'Vorrangige Kreditgeber haben den ersten Anspruch auf Geld und Sicherheiten.'],
    },
  ]),
  tpl('pe-dpi', 1, (r) => {
    const p = r.pick([200, 250, 400]), k = r.pick([0.6, 0.8, 1.2, 1.4]), n = r.pick([100, 150, 300]);
    return (f) => [
      f.t(`Investors paid in ${f.m(p)} and got ${f.m(p * k)} back. The rest of the fund is valued at ${f.m(n)}. What is the DPI?`, `Investoren haben ${f.m(p)} eingezahlt und ${f.m(p * k)} zurückbekommen. Der Rest des Fonds ist mit ${f.m(n)} bewertet. Wie hoch ist der DPI?`),
      [f.x(k, 2), f.x(k + n / p, 2), f.x(n / p, 2), f.x(1 / k, 2)],
      f.t('Only cash paid out counts, divided by cash paid in.', 'Nur ausbezahltes Geld zählt, geteilt durch eingezahltes.'),
    ];
  }),

  tpl('pe-irr', 2, (r) => {
    const [k, y, i] = r.pick([[3, 3, 44], [3, 4, 32], [3, 5, 25], [3, 6, 20], [1.5, 2, 22], [1.5, 3, 14], [2.5, 5, 20], [2.5, 4, 26], [4, 5, 32]] as const);
    return (f) => [
      f.t(`${f.x(k)} MOIC after ${y} years. What is the IRR, roughly?`, `${f.x(k)} MOIC nach ${y} Jahren. Wie hoch ist die IRR ungefähr?`),
      [f.p(i), f.p(((k - 1) / y) * 100, 0), f.p(i + 9), f.p(i - 8)],
      f.t(`${f.n(k)} to the power of 1/${y}, minus 1. Dividing the gain by the years ignores compounding.`, `${f.n(k)} hoch 1/${y}, minus 1. Gewinn durch Jahre teilen vergisst den Zinseszins.`),
    ];
  }),
  tpl('pe-carry', 2, (r) => {
    const i = r.pick([200, 300, 500]), k = r.pick([1.5, 2, 2.4]), c = r.pick([20, 25]);
    const g = i * (k - 1);
    return (f) => [
      f.t(`A fund invests ${f.m(i)} and returns ${f.m(i * k)}. Carry is ${f.p(c)} of the profit, no hurdle. How much carry is paid?`, `Ein Fonds investiert ${f.m(i)} und bringt ${f.m(i * k)} zurück. Der Carry ist ${f.p(c)} vom Gewinn, ohne Hurdle. Wie hoch ist der Carry?`),
      [f.m((g * c) / 100), f.m((i * k * c) / 100), f.m((i * c) / 100), f.m((g * (100 - c)) / 100)],
      f.t('Carry applies to the profit, not to the whole amount.', 'Der Carry gilt für den Gewinn, nicht für den ganzen Betrag.'),
    ];
  }),
  tpl('pe-growth', 2, (r) => {
    const a = r.pick([40, 50, 80]), g = r.pick([10, 15, 25]), k = r.pick([8, 10, 11]);
    return (f) => [
      f.t(`EBITDA grows from ${f.m(a)} to ${f.m(a + g)}. The multiple stays at ${f.x(k)}. How much value does the growth create?`, `Das EBITDA wächst von ${f.m(a)} auf ${f.m(a + g)}. Das Multiple bleibt bei ${f.x(k)}. Wie viel Wert schafft das Wachstum?`),
      [f.m(g * k), f.m((a + g) * k), f.m(g * (k - 1)), f.m(g * k + a)],
      f.t('Extra EBITDA times the multiple.', 'Zusätzliches EBITDA mal Multiple.'),
    ];
  }),
  tpl('pe-expansion', 2, (r) => {
    const b = r.pick([50, 60, 80, 120]), k = r.pick([8, 9, 10]), d = r.pick([1, 1.5, 2]);
    return (f) => [
      f.t(`EBITDA is ${f.m(b)} at entry and exit. You buy at ${f.x(k)} and sell at ${f.x(k + d)}. How much value comes from the higher multiple?`, `Das EBITDA ist bei Kauf und Verkauf ${f.m(b)}. Du kaufst zu ${f.x(k)} und verkaufst zu ${f.x(k + d)}. Wie viel Wert bringt das höhere Multiple?`),
      [f.m(b * d), f.m(b * (k + d)), f.m(b * d * 2), f.m(b * d - 10)],
      f.t('EBITDA times the change in the multiple.', 'EBITDA mal Veränderung des Multiples.'),
    ];
  }),
  tpl('pe-paydown', 2, (r) => {
    const v = r.pick([500, 600, 800]), d = r.pick([300, 350, 400]), p = r.pick([80, 120, 150]);
    return (f) => [
      f.t(`Enterprise value stays at ${f.m(v)}. Net debt falls from ${f.m(d)} to ${f.m(d - p)}. What is the equity worth now?`, `Der Unternehmenswert bleibt bei ${f.m(v)}. Die Nettoschulden sinken von ${f.m(d)} auf ${f.m(d - p)}. Was ist das Eigenkapital jetzt wert?`),
      [f.m(v - d + p), f.m(v - d), f.m(v - d - p), f.m(p)],
      f.t('Every unit of debt repaid belongs to the owners.', 'Jeder zurückgezahlte Betrag gehört den Eigentümern.'),
    ];
  }),
  tpl('pe-coverage', 2, (r) => {
    const d = r.pick([200, 300, 400]), i = r.pick([8, 10]), k = r.pick([2, 2.5, 3, 4]);
    const int = (d * i) / 100;
    return (f) => [
      f.t(`Debt ${f.m(d)} at ${f.p(i)} interest, EBITDA ${f.m(int * k)}. What is the interest coverage?`, `Schulden ${f.m(d)} zu ${f.p(i)} Zins, EBITDA ${f.m(int * k)}. Wie hoch ist die Zinsdeckung?`),
      [f.x(k), f.x(d / (int * k)), f.x(k + 1), f.x(k - 0.5)],
      f.t(`EBITDA divided by ${f.m(int)} of interest.`, `EBITDA geteilt durch ${f.m(int)} Zins.`),
    ];
  }),
  tpl('pe-recap', 2, (r) => {
    const b = r.pick([50, 60, 80, 100]), a = r.pick([2, 2.5, 3]), z = r.pick([4.5, 5, 6]);
    return (f) => [
      f.t(`EBITDA ${f.m(b)}. In a dividend recap, leverage goes from ${f.x(a)} to ${f.x(z)}. How much can be paid out, before fees?`, `EBITDA ${f.m(b)}. Bei einem Dividend Recap steigt der Leverage von ${f.x(a)} auf ${f.x(z)}. Wie viel kann ausgeschüttet werden, vor Gebühren?`),
      [f.m(b * (z - a)), f.m(b * z), f.m(b * (z + a)), f.m(b * (z - a - 0.5))],
      f.t('The new debt: EBITDA times the change in leverage.', 'Die neuen Schulden: EBITDA mal Veränderung des Leverage.'),
    ];
  }),
  tpl('pe-tvpi', 2, (r) => {
    const p = r.pick([200, 400, 500]), a = r.pick([0.4, 0.7, 0.9]), n = r.pick([0.8, 1.1, 1.3]);
    return (f) => [
      f.t(`Paid in ${f.m(p)}, paid out ${f.m(p * a)}, remaining value ${f.m(p * n)}. What is the TVPI?`, `Eingezahlt ${f.m(p)}, ausgezahlt ${f.m(p * a)}, Restwert ${f.m(p * n)}. Wie hoch ist der TVPI?`),
      [f.x(a + n, 2), f.x(a, 2), f.x(n, 2), f.x(a + n - 1, 2)],
      f.t('Paid out plus remaining value, divided by paid in.', 'Ausgezahlt plus Restwert, geteilt durch eingezahlt.'),
    ];
  }),
  tpl('pe-dilution', 2, (r) => {
    const a = r.pick([20, 40, 60, 80]), b = r.pick([10, 20, 25]);
    return (f) => [
      f.t(`You own ${f.p(a)}. New investors get ${f.p(b)} of the company through new shares. What do you own now?`, `Du besitzt ${f.p(a)}. Neue Investoren bekommen über neue Aktien ${f.p(b)} der Firma. Wie viel gehört dir jetzt?`),
      [f.p((a * (100 - b)) / 100), f.p(Math.abs(a - b)), f.p((a / (100 + b)) * 100, 1), f.p(a)],
      f.t(`Your share shrinks by a factor of ${f.n(1 - b / 100)}.`, `Dein Anteil schrumpft um den Faktor ${f.n(1 - b / 100)}.`),
    ];
  }),

  tpl('pe-lbo', 3, (r) => {
    const b = r.pick([50, 100]), k = r.pick([8, 10]), l = r.pick([4, 5]), g = r.pick([20, 40, 50]), pay = r.pick([1, 2]);
    const eq = b * (k - l), out = b * (1 + g / 100) * k - b * (l - pay);
    return (f) => [
      f.t(`Buy at ${f.x(k)} EBITDA of ${f.m(b)} with ${f.x(l)} debt. EBITDA grows ${f.p(g)}, ${f.m(b * pay)} of debt is repaid, exit at ${f.x(k)}. What is the MOIC?`, `Kauf zu ${f.x(k)} auf ${f.m(b)} EBITDA mit ${f.x(l)} Schulden. Das EBITDA wächst um ${f.p(g)}, ${f.m(b * pay)} Schulden werden getilgt, Exit zu ${f.x(k)}. Wie hoch ist der MOIC?`),
      [f.x(out / eq), f.x(1 + g / 100), f.x((b * (1 + g / 100) * k - b * l) / eq), f.x(out / eq + 0.6)],
      f.t(`Equity goes from ${f.m(eq)} to ${f.m(out)}.`, `Das Eigenkapital steigt von ${f.m(eq)} auf ${f.m(out)}.`),
    ];
  }),
  tpl('pe-max-price', 3, (r) => {
    const x = r.pick([300, 450, 600, 750]), k = r.pick([2, 2.5, 3]), d = r.pick([200, 280, 350]);
    return (f) => [
      f.t(`You expect exit equity of ${f.m(x)} and need ${f.x(k)} MOIC. Lenders give ${f.m(d)}. What is the most you can pay today?`, `Du erwartest beim Exit ${f.m(x)} Eigenkapital und brauchst ${f.x(k)} MOIC. Kreditgeber geben ${f.m(d)}. Wie viel kannst du heute höchstens zahlen?`),
      [f.m(x / k + d), f.m(x / k), f.m((x + d) / k), f.m(x + d)],
      f.t('Exit equity divided by the MOIC is your equity. Add the debt.', 'Eigenkapital beim Exit geteilt durch MOIC ist dein Einsatz. Dazu kommen die Schulden.'),
    ];
  }),
  tpl('pe-hurdle', 3, (r) => {
    const i = r.pick([100, 200, 500]), g = r.pick([20, 30, 40]), h = 8;
    const p = (i * g) / 100, u = (i * h) / 100;
    return (f) => [
      f.t(`${f.m(i)} earns ${f.p(g)} in one year. Hurdle ${f.p(h)}, no catch-up, ${f.p(20)} carry above the hurdle. How much carry is paid?`, `${f.m(i)} bringen in einem Jahr ${f.p(g)}. Hurdle ${f.p(h)}, kein Catch-up, ${f.p(20)} Carry über der Hurdle. Wie hoch ist der Carry?`),
      [f.m((p - u) * 0.2), f.m(p * 0.2), f.m((p + u) * 0.2), f.m(p - u)],
      f.t(`Only the profit above ${f.m(u)} counts.`, `Nur der Gewinn über ${f.m(u)} zählt.`),
    ];
  }),
  tpl('pe-premoney', 3, (r) => {
    const i = r.pick([5, 10, 12, 20]), s = r.pick([10, 20, 25, 40]);
    const post = (i * 100) / s;
    return (f) => [
      f.t(`An investor puts in ${f.m(i)} for ${f.p(s)} of the company after the round. What is the pre-money valuation?`, `Ein Investor gibt ${f.m(i)} und hält nach der Runde ${f.p(s)} der Firma. Wie hoch ist die Pre-Money-Bewertung?`),
      [f.m(post - i), f.m(post), f.m(post + i), f.m((i * (100 - s)) / 100)],
      f.t(`Post-money is ${f.m(post)}. Take off the new money.`, `Post-Money ist ${f.m(post)}. Davon das neue Geld abziehen.`),
    ];
  }),
  tpl('pe-rollover', 3, (r) => {
    const e = r.pick([200, 300, 400]), q = r.pick([10, 20, 40]), roll = r.pick([25, 50]), n = r.pick([100, 160, 200]);
    const v = (((e * q) / 100) * roll) / 100;
    return (f) => [
      f.t(`Managers own ${f.p(q)} of a company sold for ${f.m(e)} of equity. They roll ${f.p(roll)} of their proceeds into the new ${f.m(n)} of equity. What share do they own then?`, `Manager besitzen ${f.p(q)} einer Firma, deren Eigenkapital für ${f.m(e)} verkauft wird. Sie stecken ${f.p(roll)} ihres Erlöses in das neue Eigenkapital von ${f.m(n)}. Wie viel gehört ihnen dann?`),
      [f.p((v / n) * 100, 1), f.p((q * roll) / 100, 1), f.p((v / e) * 200, 1), f.p(((e * q) / 100 / n) * 100, 1)],
      f.t(`They reinvest ${f.m(v)} of ${f.m(n)}.`, `Sie investieren ${f.m(v)} von ${f.m(n)} neu.`),
    ];
  }),
  tpl('pe-liq-pref', 3, (r) => {
    const i = r.pick([20, 30, 40]), s = r.pick([20, 25, 40]), x = r.pick([60, 80, 100, 200, 300]);
    const conv = (x * s) / 100, v = Math.max(i, conv);
    return (f) => [
      f.t(`An investor put in ${f.m(i)} for ${f.p(s)}, with a 1x non-participating liquidation preference. The company sells for ${f.m(x)}. What does the investor get?`, `Ein Investor gab ${f.m(i)} für ${f.p(s)}, mit 1x Liquidationspräferenz (non-participating). Die Firma wird für ${f.m(x)} verkauft. Was bekommt der Investor?`),
      [f.m(v), f.m(v === i ? conv : i), f.m(i + ((x - i) * s) / 100), f.m(i + conv)],
      f.t(`The better of two: ${f.m(i)} back, or ${f.p(s)} of the price (${f.m(conv)}).`, `Das Bessere von beiden: ${f.m(i)} zurück oder ${f.p(s)} vom Preis (${f.m(conv)}).`),
    ];
  }),
  tpl('pe-net', 3, (r) => {
    const g = r.pick([150, 200, 300, 400]), fee = r.pick([25, 40, 50]);
    return (f) => [
      f.t(`A fund makes a gross profit of ${f.m(g)}. Fees are ${f.m(fee)}, then the GP takes ${f.p(20)} carry on what is left. What profit do the investors keep?`, `Ein Fonds macht ${f.m(g)} Bruttogewinn. Die Gebühren sind ${f.m(fee)}, danach nimmt der GP ${f.p(20)} Carry vom Rest. Wie viel Gewinn bleibt den Investoren?`),
      [f.m((g - fee) * 0.8), f.m(g * 0.8 - fee), f.m(g * 0.8), f.m(g - fee)],
      f.t('First the fees, then 80% of the rest.', 'Zuerst die Gebühren, dann 80 % vom Rest.'),
    ];
  }),
  tpl('pe-coupon-irr', 3, (r) => {
    const i = r.pick([100, 200, 400]), c = r.pick([8, 12, 15, 18]), y = r.pick([4, 5, 7]);
    return (f) => [
      f.t(`You invest ${f.m(i)}, receive ${f.m((i * c) / 100)} every year for ${y} years and get ${f.m(i)} back at the end. What is the IRR?`, `Du investierst ${f.m(i)}, bekommst ${y} Jahre lang jährlich ${f.m((i * c) / 100)} und am Ende ${f.m(i)} zurück. Wie hoch ist die IRR?`),
      [f.p(c), f.p(c + 100 / y, 0), f.p(c - 3), f.p(c + 4)],
      f.t('With the full amount back at the end, the IRR is the yearly yield.', 'Wenn am Ende der volle Betrag zurückkommt, ist die IRR die jährliche Rendite.'),
    ];
  }),
];
