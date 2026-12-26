// Arena: investment banking quiz.
import { facts, tpl, type Template } from './lib.ts';

export const IB: Template[] = [
  tpl('ib-ev', 1, (r) => {
    const e = r.pick([400, 650, 820, 900, 1200]), d = r.pick([150, 210, 280, 340]), c = r.pick([40, 60, 90]);
    return (f) => [
      f.t(`Equity value ${f.m(e)}, debt ${f.m(d)}, cash ${f.m(c)}. What is the enterprise value?`, `Equity Value ${f.m(e)}, Schulden ${f.m(d)}, Cash ${f.m(c)}. Wie hoch ist der Enterprise Value?`),
      [f.m(e + d - c), f.m(e - d + c), f.m(e + d + c), f.m(e + d)],
      f.t('Equity value plus debt minus cash.', 'Equity Value plus Schulden minus Cash.'),
    ];
  }),
  tpl('ib-equity', 1, (r) => {
    const v = r.pick([700, 950, 1300, 1600]), d = r.pick([180, 260, 420]), c = r.pick([30, 70, 110]);
    return (f) => [
      f.t(`Enterprise value ${f.m(v)}, debt ${f.m(d)}, cash ${f.m(c)}. What is the equity value?`, `Enterprise Value ${f.m(v)}, Schulden ${f.m(d)}, Cash ${f.m(c)}. Wie hoch ist der Equity Value?`),
      [f.m(v - d + c), f.m(v + d - c), f.m(v - d - c), f.m(v - d)],
      f.t('Enterprise value minus debt plus cash.', 'Enterprise Value minus Schulden plus Cash.'),
    ];
  }),
  tpl('ib-multiple', 1, (r) => {
    const b = r.pick([40, 50, 60, 80, 120]), k = r.pick([7, 8, 9, 11, 13]);
    return (f) => [
      f.t(`Enterprise value ${f.m(b * k)}, EBITDA ${f.m(b)}. What is the EV/EBITDA multiple?`, `Enterprise Value ${f.m(b * k)}, EBITDA ${f.m(b)}. Wie hoch ist das EV/EBITDA-Multiple?`),
      [f.x(k), f.x(k + 1), f.x(k - 1), f.x(k + 2.5)],
      f.t('Enterprise value divided by EBITDA.', 'Enterprise Value geteilt durch EBITDA.'),
    ];
  }),
  tpl('ib-margin', 1, (r) => {
    const s = r.pick([200, 300, 400, 600]), g = r.pick([12, 15, 18, 22, 25]);
    return (f) => [
      f.t(`Revenue ${f.m(s)}, EBITDA ${f.m((s * g) / 100)}. What is the EBITDA margin?`, `Umsatz ${f.m(s)}, EBITDA ${f.m((s * g) / 100)}. Wie hoch ist die EBITDA-Marge?`),
      [f.p(g), f.p(g + 5), f.p(g - 3), f.p(g * 2)],
      f.t('EBITDA divided by revenue.', 'EBITDA geteilt durch Umsatz.'),
    ];
  }),
  tpl('ib-premium', 1, (r) => {
    const p = r.pick([20, 40, 60, 80]), x = r.pick([15, 25, 30, 35, 45]);
    return (f) => [
      f.t(`A target trades at ${f.c(p)}. The buyer offers ${f.c(p * (1 + x / 100))} per share. What is the premium?`, `Das Ziel notiert bei ${f.c(p)}. Der Käufer bietet ${f.c(p * (1 + x / 100))} pro Aktie. Wie hoch ist die Prämie?`),
      [f.p(x), f.p((x / (100 + x)) * 100, 0), f.p(x + 10), f.p((p * x) / 100, 0)],
      f.t('Offer divided by current price, minus one.', 'Angebot geteilt durch aktuellen Kurs, minus eins.'),
    ];
  }),
  tpl('ib-eps', 1, (r) => {
    const s = r.pick([20, 40, 50, 80]), e = r.pick([1.5, 2, 2.5, 3, 4.5]);
    return (f) => [
      f.t(`Net income ${f.m(s * e)}, ${s} million shares. What are the earnings per share?`, `Reingewinn ${f.m(s * e)}, ${s} Millionen Aktien. Wie hoch ist der Gewinn pro Aktie?`),
      [f.c(e, 2), f.c(1 / e, 2), f.c(e + 0.5, 2), f.c(e * 2, 2)],
      f.t('Net income divided by shares.', 'Reingewinn geteilt durch Anzahl Aktien.'),
    ];
  }),
  tpl('ib-leverage', 1, (r) => {
    const b = r.pick([50, 60, 80, 100]), k = r.pick([2, 2.5, 3, 4]), c = r.pick([20, 30, 40]);
    return (f) => [
      f.t(`Debt ${f.m(b * k + c)}, cash ${f.m(c)}, EBITDA ${f.m(b)}. What is net debt / EBITDA?`, `Schulden ${f.m(b * k + c)}, Cash ${f.m(c)}, EBITDA ${f.m(b)}. Wie hoch ist Nettoschulden / EBITDA?`),
      [f.x(k), f.x((b * k + c) / b), f.x((b * k + 2 * c) / b), f.x(k - 0.7)],
      f.t('Take cash off the debt first, then divide by EBITDA.', 'Zuerst das Cash von den Schulden abziehen, dann durch EBITDA teilen.'),
    ];
  }),
  facts('ib-facts', 1, [
    {
      q: ['Which cash flow belongs with WACC in a DCF?', 'Welcher Cashflow gehört in einem DCF zum WACC?'],
      o: [['Unlevered free cash flow', 'Unlevered Free Cash Flow'], ['Levered free cash flow', 'Levered Free Cash Flow'], ['Net income', 'Reingewinn'], ['Dividends', 'Dividenden']],
      why: ['WACC is the cost of all capital, so the cash flow must be before interest.', 'Der WACC gilt für das ganze Kapital, darum muss der Cashflow vor Zinsen stehen.'],
    },
    {
      q: ['Which multiple does not depend on the capital structure?', 'Welches Multiple hängt nicht von der Kapitalstruktur ab?'],
      o: [['EV / EBITDA', 'EV / EBITDA'], ['P / E', 'KGV'], ['Price / book', 'Kurs-Buchwert'], ['Dividend yield', 'Dividendenrendite']],
      why: ['Both EV and EBITDA are measured before payments to lenders.', 'EV und EBITDA stehen beide vor Zahlungen an Kreditgeber.'],
    },
    {
      q: ['Which valuation usually gives the highest value because it includes a control premium?', 'Welche Bewertung liegt meist höher, weil sie eine Kontrollprämie enthält?'],
      o: [['Precedent transactions', 'Precedent Transactions'], ['Trading comparables', 'Trading Comps'], ['Book value', 'Buchwert'], ['Liquidation value', 'Liquidationswert']],
      why: ['Buyers paid extra to get control in those deals.', 'Käufer haben in diesen Deals für die Kontrolle extra bezahlt.'],
    },
    {
      q: ['Where does depreciation appear in the cash flow statement?', 'Wo steht die Abschreibung in der Geldflussrechnung?'],
      o: [['Added back in operating cash flow', 'Im operativen Cashflow wieder dazugezählt'], ['Deducted in investing cash flow', 'Im Investitions-Cashflow abgezogen'], ['Deducted in financing cash flow', 'Im Finanzierungs-Cashflow abgezogen'], ['It does not appear', 'Gar nicht']],
      why: ['It lowered net income but no cash left the company.', 'Sie hat den Gewinn gesenkt, aber es ist kein Geld abgeflossen.'],
    },
  ]),

  tpl('ib-da-cash', 2, (r) => {
    const d = r.pick([10, 20, 40, 60, 80]), t = r.pick([20, 25, 30, 40]);
    return (f) => [
      f.t(`Depreciation rises by ${f.m(d)}, the tax rate is ${f.p(t)}. What happens to cash?`, `Die Abschreibung steigt um ${f.m(d)}, der Steuersatz ist ${f.p(t)}. Was passiert mit dem Cash?`),
      [f.t(`Up ${f.m((d * t) / 100)}`, `Plus ${f.m((d * t) / 100)}`), f.t(`Down ${f.m((d * (100 - t)) / 100)}`, `Minus ${f.m((d * (100 - t)) / 100)}`), f.t(`Down ${f.m(d)}`, `Minus ${f.m(d)}`), f.t('No change', 'Keine Änderung')],
      f.t('Depreciation costs no cash but saves tax.', 'Abschreibung kostet kein Geld, spart aber Steuern.'),
    ];
  }),
  tpl('ib-da-income', 2, (r) => {
    const d = r.pick([10, 20, 40, 60, 80]), t = r.pick([20, 25, 30, 40]);
    return (f) => [
      f.t(`Depreciation rises by ${f.m(d)}, the tax rate is ${f.p(t)}. What happens to net income?`, `Die Abschreibung steigt um ${f.m(d)}, der Steuersatz ist ${f.p(t)}. Was passiert mit dem Reingewinn?`),
      [f.t(`Down ${f.m((d * (100 - t)) / 100)}`, `Minus ${f.m((d * (100 - t)) / 100)}`), f.t(`Down ${f.m(d)}`, `Minus ${f.m(d)}`), f.t(`Up ${f.m((d * t) / 100)}`, `Plus ${f.m((d * t) / 100)}`), f.t('No change', 'Keine Änderung')],
      f.t('Pre-tax profit falls by the full amount, tax takes back a part.', 'Der Gewinn vor Steuern sinkt voll, die Steuer fängt einen Teil auf.'),
    ];
  }),
  tpl('ib-comps', 2, (r) => {
    const b = r.pick([50, 70, 90, 120]), k = r.pick([8, 9, 11, 12]), nd = r.pick([100, 150, 200]);
    return (f) => [
      f.t(`EBITDA ${f.m(b)}, multiple ${f.x(k)}, net debt ${f.m(nd)}. What is the equity value?`, `EBITDA ${f.m(b)}, Multiple ${f.x(k)}, Nettoschulden ${f.m(nd)}. Wie hoch ist der Equity Value?`),
      [f.m(b * k - nd), f.m(b * k + nd), f.m(b * k), f.m(b * (k - 1) - nd)],
      f.t('EBITDA times multiple, minus net debt.', 'EBITDA mal Multiple, minus Nettoschulden.'),
    ];
  }),
  tpl('ib-kd', 2, (r) => {
    const k = r.pick([5, 6, 8, 10]), t = r.pick([20, 25, 30]);
    return (f) => [
      f.t(`A company borrows at ${f.p(k)}, the tax rate is ${f.p(t)}. What is the after-tax cost of debt?`, `Eine Firma leiht zu ${f.p(k)}, der Steuersatz ist ${f.p(t)}. Wie hoch sind die Fremdkapitalkosten nach Steuern?`),
      [f.p((k * (100 - t)) / 100), f.p(k), f.p((k * (100 + t)) / 100), f.p((k * t) / 100)],
      f.t('Interest is tax-deductible: cost × (1 − tax rate).', 'Zinsen sind abzugsfähig: Kosten × (1 − Steuersatz).'),
    ];
  }),
  tpl('ib-capm', 2, (r) => {
    const rf = r.pick([2, 3, 4]), b = r.pick([0.8, 1.2, 1.5, 2]), e = r.pick([5, 6]);
    return (f) => [
      f.t(`Risk-free rate ${f.p(rf)}, beta ${f.n(b)}, equity risk premium ${f.p(e)}. What is the cost of equity?`, `Risikofreier Zins ${f.p(rf)}, Beta ${f.n(b)}, Marktrisikoprämie ${f.p(e)}. Wie hoch sind die Eigenkapitalkosten?`),
      [f.p(rf + b * e, 1), f.p((rf + e) * b, 1), f.p(b * e, 1), f.p(rf + b * (e - rf), 1)],
      f.t('Risk-free rate plus beta times the premium. The premium is already net of the risk-free rate.', 'Risikofreier Zins plus Beta mal Prämie. Der risikofreie Zins ist in der Prämie schon abgezogen.'),
    ];
  }),
  tpl('ib-shield', 2, (r) => {
    const d = r.pick([200, 300, 400, 500]), i = r.pick([4, 5, 6, 8]), t = r.pick([20, 25, 30]);
    const int = (d * i) / 100;
    return (f) => [
      f.t(`Debt ${f.m(d)} at ${f.p(i)} interest, tax rate ${f.p(t)}. How much tax does the interest save per year?`, `Schulden ${f.m(d)} zu ${f.p(i)} Zins, Steuersatz ${f.p(t)}. Wie viel Steuern spart der Zins pro Jahr?`),
      [f.m((int * t) / 100), f.m(int), f.m((int * (100 - t)) / 100), f.m((int * t) / 100 + 2)],
      f.t('Interest times the tax rate.', 'Zins mal Steuersatz.'),
    ];
  }),
  tpl('ib-nwc', 2, (r) => {
    const a = r.pick([15, 25, 35]), i = r.pick([10, 20, 30]), p = r.pick([5, 12, 18]);
    return (f) => [
      f.t(`Receivables rise by ${f.m(a)}, inventory by ${f.m(i)}, payables by ${f.m(p)}. What is the effect on cash?`, `Forderungen steigen um ${f.m(a)}, Lager um ${f.m(i)}, Lieferantenschulden um ${f.m(p)}. Was heisst das fürs Cash?`),
      [f.m(p - a - i), f.m(a + i - p), f.m(-(a + i + p)), f.m(a - i + p)],
      f.t('More receivables and inventory tie up cash, more payables free it.', 'Mehr Forderungen und Lager binden Geld, mehr Lieferantenschulden geben es frei.'),
    ];
  }),
  tpl('ib-conversion', 2, (r) => {
    const b = r.pick([50, 80, 100, 200]), c = r.pick([10, 20, 30, 40]);
    return (f) => [
      f.t(`EBITDA ${f.m(b)}, capex ${f.m((b * c) / 100)}. What is the cash conversion, (EBITDA − capex) / EBITDA?`, `EBITDA ${f.m(b)}, Investitionen (Capex) ${f.m((b * c) / 100)}. Wie hoch ist die Cash Conversion, (EBITDA − Capex) / EBITDA?`),
      [f.p(100 - c), f.p(c), f.p(100 - c / 2), f.p(100 + c)],
      f.t('What is left of EBITDA after investments.', 'Was vom EBITDA nach Investitionen übrig bleibt.'),
    ];
  }),
  tpl('ib-goodwill', 2, (r) => {
    const p = r.pick([500, 700, 900]), a = r.pick([600, 650, 800]), l = r.pick([250, 350, 380]);
    return (f) => [
      f.t(`A buyer pays ${f.m(p)}. The target has assets of ${f.m(a)} and liabilities of ${f.m(l)} at fair value. How much goodwill arises?`, `Ein Käufer zahlt ${f.m(p)}. Das Ziel hat Vermögen von ${f.m(a)} und Schulden von ${f.m(l)} zum Zeitwert. Wie viel Goodwill entsteht?`),
      [f.m(p - (a - l)), f.m(a - l), f.m(p - l), f.m(p + a - l)],
      f.t('Purchase price minus the fair value of net assets.', 'Kaufpreis minus Zeitwert des Nettovermögens.'),
    ];
  }),

  tpl('ib-implied', 3, (r) => {
    const s = r.pick([20, 25, 40, 50]), px = r.pick([12, 14, 16, 18, 22]), b = r.pick([50, 60, 80]), k = r.pick([10, 12]);
    // Net debt that makes the numbers fit; only sensible cases are used.
    const nd = b * k - s * px;
    if (nd < 40 || nd > b * 6) return () => ['', ['', '', '', ''], ''];
    return (f) => [
      f.t(`EBITDA ${f.m(b)}, multiple ${f.x(k)}, net debt ${f.m(nd)}, ${s} million shares. What is the implied share price?`, `EBITDA ${f.m(b)}, Multiple ${f.x(k)}, Nettoschulden ${f.m(nd)}, ${s} Millionen Aktien. Welcher Aktienkurs ergibt sich?`),
      [f.c(px, 2), f.c((b * k) / s, 2), f.c((b * k + nd) / s, 2), f.c(px + 3, 2)],
      f.t('Enterprise value minus net debt, divided by shares.', 'Enterprise Value minus Nettoschulden, geteilt durch Aktien.'),
    ];
  }),
  tpl('ib-gordon', 3, (r) => {
    const c = r.pick([30, 42, 60, 84]), g = r.pick([2, 3]), sp = r.pick([5, 6, 7.5]);
    return (f) => [
      f.t(`Next year’s free cash flow is ${f.m(c)}, WACC ${f.p(g + sp)}, growth forever ${f.p(g)}. What is the terminal value?`, `Der Free Cash Flow im nächsten Jahr ist ${f.m(c)}, WACC ${f.p(g + sp)}, ewiges Wachstum ${f.p(g)}. Wie hoch ist der Terminal Value?`),
      [f.m((c * 100) / sp, 0), f.m((c * 100) / (g + sp), 0), f.m((c * 100) / (sp + 2 * g), 0), f.m((c * 100) / (sp - 1), 0)],
      f.t(`Cash flow divided by WACC minus growth: ${c} / ${f.p(sp)}.`, `Cashflow geteilt durch WACC minus Wachstum: ${c} / ${f.p(sp)}.`),
    ];
  }),
  tpl('ib-wacc', 3, (r) => {
    const w = r.pick([50, 60, 75, 80]), ke = r.pick([10, 12]), kd = r.pick([5, 8]), t = r.pick([20, 25]);
    const v = (w * ke + (100 - w) * kd * (1 - t / 100)) / 100;
    return (f) => [
      f.t(`${f.p(w)} equity at ${f.p(ke)}, ${f.p(100 - w)} debt at ${f.p(kd)}, tax rate ${f.p(t)}. What is the WACC?`, `${f.p(w)} Eigenkapital zu ${f.p(ke)}, ${f.p(100 - w)} Schulden zu ${f.p(kd)}, Steuersatz ${f.p(t)}. Wie hoch ist der WACC?`),
      [f.p(v, 1), f.p((w * ke + (100 - w) * kd) / 100, 1), f.p((ke + kd) / 2, 1), f.p(v - 1, 1)],
      f.t('Weight both costs and take the tax saving off the debt part.', 'Beide Kosten gewichten und beim Schuldenteil die Steuerersparnis abziehen.'),
    ];
  }),
  tpl('ib-accretion', 3, (r) => {
    const a = r.pick([12, 15, 18, 22]), b = r.pick([10, 14, 16, 25]), acc = a > b;
    return (f) => [
      f.t(`A company with a P/E of ${a} buys one at a purchase P/E of ${b}, paid only in shares, no synergies. What happens to the buyer’s EPS?`, `Eine Firma mit KGV ${a} kauft eine andere zum Kauf-KGV ${b}, bezahlt nur mit Aktien, ohne Synergien. Was passiert mit dem Gewinn pro Aktie des Käufers?`),
      [acc ? f.t('It rises', 'Er steigt') : f.t('It falls', 'Er fällt'), acc ? f.t('It falls', 'Er fällt') : f.t('It rises', 'Er steigt'), f.t('It stays exactly the same', 'Er bleibt genau gleich'), f.t('It depends on the buyer’s cash', 'Das hängt vom Cash des Käufers ab')],
      f.t(`An all-share deal adds to EPS only if the buyer’s P/E is higher: ${a} against ${b}.`, `Ein reiner Aktiendeal erhöht den Gewinn pro Aktie nur, wenn das KGV des Käufers höher ist: ${a} gegen ${b}.`),
    ];
  }),
  tpl('ib-proforma', 3, (r) => {
    const s = r.pick([50, 80, 100]), n = r.pick([20, 25, 50]), e = r.pick([2, 3, 4]), x = r.pick([-10, 15, 30]);
    const a = s * e, b = n * e + x;
    return (f) => [
      f.t(`Buyer: net income ${f.m(a)}, ${s} million shares. Target: net income ${f.m(b)}. The buyer issues ${n} million new shares to pay. What is the combined EPS?`, `Käufer: Reingewinn ${f.m(a)}, ${s} Millionen Aktien. Ziel: Reingewinn ${f.m(b)}. Der Käufer gibt dafür ${n} Millionen neue Aktien aus. Wie hoch ist der gemeinsame Gewinn pro Aktie?`),
      [f.c((a + b) / (s + n), 2), f.c((a + b) / s, 2), f.c(a / s, 2), f.c(a / s + b / n, 2)],
      f.t('Both profits divided by old plus new shares.', 'Beide Gewinne geteilt durch alte plus neue Aktien.'),
    ];
  }),
  tpl('ib-tsm', 3, (r) => {
    const n = r.pick([4, 6, 8, 10, 12]), [k, p] = r.pick([[10, 20], [15, 20], [30, 40], [20, 50], [12, 16]] as const);
    return (f) => [
      f.t(`${n} million options with a strike of ${f.c(k)}, share price ${f.c(p)}. How many new shares does the treasury stock method add?`, `${n} Millionen Optionen mit Ausübungspreis ${f.c(k)}, Aktienkurs ${f.c(p)}. Wie viele neue Aktien ergibt die Treasury-Stock-Methode?`),
      [n * (1 - k / p), n, (n * k) / p, n * (1 - k / p) + 0.5].map((v) => f.t(`${f.n(v, 1)}m`, `${f.n(v, 1)} Mio.`)) as [string, string, string, string],
      f.t(`The ${f.m(n * k)} from exercising buys back shares at ${f.c(p)}.`, `Mit den ${f.m(n * k)} aus der Ausübung werden Aktien zu ${f.c(p)} zurückgekauft.`),
    ];
  }),
  tpl('ib-exchange', 3, (r) => {
    const t = r.pick([20, 30, 40]), x = r.pick([20, 25, 50]), a = r.pick([50, 60, 80, 100]);
    const o = t * (1 + x / 100);
    return (f) => [
      f.t(`A target trades at ${f.c(t)}, the buyer at ${f.c(a)}. The offer is all shares with a ${f.p(x)} premium. What is the exchange ratio?`, `Das Ziel notiert bei ${f.c(t)}, der Käufer bei ${f.c(a)}. Geboten werden nur Aktien mit ${f.p(x)} Prämie. Wie hoch ist das Umtauschverhältnis?`),
      [f.x(o / a, 3), f.x(t / a, 3), f.x(a / o, 3), f.x(t / (a * (1 + x / 100)), 3)],
      f.t(`Offer price ${f.c(o)} divided by the buyer’s price.`, `Angebotspreis ${f.c(o)} geteilt durch den Kurs des Käufers.`),
    ];
  }),
  tpl('ib-synergy', 3, (r) => {
    const s = r.pick([20, 40, 60]), t = r.pick([20, 25]), k = r.pick([8, 10]), p = r.pick([100, 150, 250]);
    const v = (s * (100 - t) * k) / 100;
    return (f) => [
      f.t(`Synergies of ${f.m(s)} a year before tax, tax rate ${f.p(t)}, valued at ${f.x(k, 0)}. The premium is ${f.m(p)}. How much value does the buyer gain or lose?`, `Synergien von ${f.m(s)} pro Jahr vor Steuern, Steuersatz ${f.p(t)}, bewertet mit ${f.x(k, 0)}. Die Prämie ist ${f.m(p)}. Wie viel Wert gewinnt oder verliert der Käufer?`),
      [f.m(v - p), f.m(s * k - p), f.m(v), f.m(p - v)],
      f.t('Tax the synergies, multiply, then take off the premium.', 'Synergien versteuern, malnehmen, dann die Prämie abziehen.'),
    ];
  }),
];
