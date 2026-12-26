// Arena: general quiz. Money basics everyone can meet, on the clock.
import { facts, tpl, type Template } from './lib.ts';

export const GENERAL: Template[] = [
  tpl('gen-recover', 1, (r) => {
    const x = r.pick([10, 20, 25, 50, 60, 75, 80]);
    const need = (100 / (100 - x) - 1) * 100;
    return (f) => [
      f.t(`Your portfolio falls ${f.p(x)}. By how much must it rise to get back to the start?`, `Dein Depot fällt um ${f.p(x)}. Um wie viel muss es steigen, bis du wieder am Start bist?`),
      [f.p(need, 1), f.p(x, 1), f.p((x / (100 + x)) * 100, 1), f.p(need * 1.5, 1)],
      f.t(`You climb back from a smaller base: ${x} / ${100 - x}.`, `Du startest von einer kleineren Basis: ${x} / ${100 - x}.`),
    ];
  }),
  tpl('gen-rise', 1, (r) => {
    const p = r.pick([60, 80, 120, 140, 160, 240]), a = r.pick([5, 15, 25, 35]);
    return (f) => [
      f.t(`A share costs ${f.c(p)} and rises ${f.p(a)}. What is the new price?`, `Eine Aktie kostet ${f.c(p)} und steigt um ${f.p(a)}. Wie hoch ist der neue Kurs?`),
      [f.c(p * (1 + a / 100)), f.c(p + a), f.c(p * (1 + (a + 5) / 100)), f.c(p * (1 + (a - 2) / 100))],
      f.t(`${p} × ${f.n(1 + a / 100)}.`, `${p} × ${f.n(1 + a / 100)}.`),
    ];
  }),
  tpl('gen-up-down', 1, (r) => {
    const a = r.pick([10, 20, 30, 40, 50]);
    const loss = (a * a) / 100;
    return (f) => [
      f.t(`A share first rises ${f.p(a)}, then falls ${f.p(a)}. Where does it end compared with the start?`, `Eine Aktie steigt zuerst um ${f.p(a)} und fällt dann um ${f.p(a)}. Wo steht sie im Vergleich zum Start?`),
      [f.p(-loss), f.p(0), f.p(loss), f.p(-2 * loss)],
      f.t('The fall applies to the higher price, so it costs more than the rise brought.', 'Der Verlust trifft den höheren Kurs und kostet mehr, als der Gewinn gebracht hat.'),
    ];
  }),
  tpl('gen-pe', 1, (r) => {
    const e = r.pick([3, 4, 5, 6, 8]), k = r.pick([9, 12, 14, 16, 18, 22]);
    return (f) => [
      f.t(`A share costs ${f.c(e * k)} and earns ${f.c(e)} per share. What is the P/E ratio?`, `Eine Aktie kostet ${f.c(e * k)}, der Gewinn pro Aktie ist ${f.c(e)}. Wie hoch ist das KGV?`),
      [f.n(k), f.n(k + e), f.n(k - 2), f.n(k * 2)],
      f.t('Price divided by earnings per share.', 'Kurs geteilt durch Gewinn pro Aktie.'),
    ];
  }),
  tpl('gen-yield', 1, (r) => {
    const y = r.pick([2, 3, 4, 5, 6]), p = r.pick([50, 150, 200, 250, 300]);
    return (f) => [
      f.t(`A share costs ${f.c(p)} and pays a dividend of ${f.c((p * y) / 100)} a year. What is the dividend yield?`, `Eine Aktie kostet ${f.c(p)} und zahlt ${f.c((p * y) / 100)} Dividende pro Jahr. Wie hoch ist die Dividendenrendite?`),
      [f.p(y), f.p(y + 1), f.p(y * 2), f.p(y / 2)],
      f.t('Dividend divided by price.', 'Dividende geteilt durch Kurs.'),
    ];
  }),
  tpl('gen-cap', 1, (r) => {
    const s = r.pick([15, 25, 35, 45, 60]), p = r.pick([12, 16, 24, 32]);
    return (f) => [
      f.t(`A company has ${s} million shares at ${f.c(p)} each. What is its market capitalisation?`, `Eine Firma hat ${s} Millionen Aktien zu je ${f.c(p)}. Wie hoch ist der Börsenwert?`),
      [f.m(s * p), f.m(s * p * 10), f.m((s + 5) * p), f.m(s * (p + 5))],
      f.t('Number of shares times price.', 'Anzahl Aktien mal Kurs.'),
    ];
  }),
  tpl('gen-72', 1, (r) => {
    const i = r.pick([2, 3, 4, 6, 8, 9]);
    return (f) => [
      f.t(`Money grows ${f.p(i)} a year with compounding. Roughly how long until it doubles?`, `Geld wächst mit Zinseszins um ${f.p(i)} pro Jahr. Wie lange dauert es ungefähr, bis es sich verdoppelt?`),
      [72 / i, 100 / i, 50 / i, 120 / i].map((y) => f.t(`${f.n(y, 0)} years`, `${f.n(y, 0)} Jahre`)) as [string, string, string, string],
      f.t(`Rule of 72: 72 / ${i}.`, `72er-Regel: 72 / ${i}.`),
    ];
  }),
  facts('gen-facts', 1, [
    {
      q: ['Market interest rates rise. What happens to the price of an existing fixed-rate bond?', 'Die Marktzinsen steigen. Was passiert mit dem Kurs einer bestehenden Anleihe mit festem Zins?'],
      o: [['It falls', 'Er fällt'], ['It rises', 'Er steigt'], ['It stays the same', 'Er bleibt gleich'], ['It goes to face value at once', 'Er springt sofort auf den Nennwert']],
      why: ['New bonds pay more, so the old one must get cheaper.', 'Neue Anleihen zahlen mehr, darum muss die alte billiger werden.'],
    },
    {
      q: ['Who is paid first when a company goes bankrupt?', 'Wer bekommt bei einer Firmenpleite zuerst Geld?'],
      o: [['Senior secured lenders', 'Vorrangige besicherte Kreditgeber'], ['Ordinary shareholders', 'Stammaktionäre'], ['Preferred shareholders', 'Vorzugsaktionäre'], ['Subordinated bondholders', 'Nachrangige Anleihegläubiger']],
      why: ['Secured debt ranks first, shareholders last.', 'Besicherte Schulden kommen zuerst, Aktionäre zuletzt.'],
    },
    {
      q: ['Which risk can you reduce by holding many different shares?', 'Welches Risiko senkst du, wenn du viele verschiedene Aktien hältst?'],
      o: [['Company-specific risk', 'Das Risiko einzelner Firmen'], ['Market risk', 'Das Marktrisiko'], ['Inflation risk', 'Das Inflationsrisiko'], ['Interest rate risk', 'Das Zinsrisiko']],
      why: ['Single-company shocks average out. Moves of the whole market do not.', 'Pech bei einzelnen Firmen gleicht sich aus. Bewegungen des ganzen Marktes nicht.'],
    },
    {
      q: ['A company buys back its own shares and profit stays the same. What happens to earnings per share?', 'Eine Firma kauft eigene Aktien zurück, der Gewinn bleibt gleich. Was passiert mit dem Gewinn pro Aktie?'],
      o: [['They rise', 'Er steigt'], ['They fall', 'Er fällt'], ['They stay the same', 'Er bleibt gleich'], ['They become zero', 'Er wird null']],
      why: ['The same profit is split among fewer shares.', 'Derselbe Gewinn verteilt sich auf weniger Aktien.'],
    },
  ]),

  tpl('gen-compound', 2, (r) => {
    const p = r.pick([1000, 2000, 4000, 5000, 8000]), i = r.pick([4, 5, 6, 10, 20]);
    const v = p * (1 + i / 100) ** 2;
    return (f) => [
      f.t(`You invest ${f.c(p)} for two years at ${f.p(i)} a year, compounded. How much do you have?`, `Du legst ${f.c(p)} zwei Jahre zu ${f.p(i)} mit Zinseszins an. Wie viel hast du am Ende?`),
      [f.c(v, 0), f.c(p * (1 + (2 * i) / 100), 0), f.c(p * (1 + i / 100), 0), f.c(v + (p * i) / 100, 0)],
      f.t('In year two you also earn interest on the first year’s interest.', 'Im zweiten Jahr verzinst sich auch der Zins aus dem ersten.'),
    ];
  }),
  tpl('gen-real', 2, (r) => {
    const n = r.pick([5, 6, 7, 8, 9]), i = r.pick([2, 3, 4]);
    return (f) => [
      f.t(`Your savings earn ${f.p(n)}, inflation is ${f.p(i)}. What is your real return, roughly?`, `Dein Geld bringt ${f.p(n)}, die Inflation ist ${f.p(i)}. Wie hoch ist deine reale Rendite ungefähr?`),
      [f.p(n - i), f.p(n + i), f.p(n), f.p(i - n)],
      f.t('Nominal return minus inflation.', 'Nominale Rendite minus Inflation.'),
    ];
  }),
  tpl('gen-mix', 2, (r) => {
    const w = r.pick([60, 70, 80]), a = r.pick([8, 10, 12]), b = r.pick([1, 2, 3]);
    const v = (w * a + (100 - w) * b) / 100;
    return (f) => [
      f.t(`${f.p(w)} of your money is in shares that return ${f.p(a)}, the rest in bonds that return ${f.p(b)}. What does the whole portfolio return?`, `${f.p(w)} deines Geldes liegt in Aktien mit ${f.p(a)} Rendite, der Rest in Anleihen mit ${f.p(b)}. Was bringt das ganze Depot?`),
      [f.p(v, 1), f.p((a + b) / 2, 1), f.p(((100 - w) * a + w * b) / 100, 1), f.p((w * a) / 100 + b, 1)],
      f.t('Weight each return by its share of the money.', 'Jede Rendite zählt so viel wie ihr Anteil am Geld.'),
    ];
  }),
  tpl('gen-fx', 2, (r) => {
    const e = r.pick([200, 400, 600, 800, 1200]), x = r.pick([1.05, 1.1, 1.15, 1.25]);
    return (f) => [
      f.t(`1 euro costs ${f.n(x, 2)} dollars. How many dollars do you pay for ${f.n(e)} euros?`, `1 Euro kostet ${f.n(x, 2)} Dollar. Wie viele Dollar zahlst du für ${f.n(e)} Euro?`),
      [f.n(e * x, 0), f.n(e / x, 0), f.n(e * (x + 0.1), 0), f.n(e * (2 - x), 0)],
      f.t('Multiply: every euro costs more than one dollar.', 'Malnehmen: jeder Euro kostet mehr als einen Dollar.'),
    ];
  }),
  tpl('gen-margin', 2, (r) => {
    const s = r.pick([200, 250, 400, 500, 800]), g = r.pick([15, 25, 35, 45]);
    return (f) => [
      f.t(`Revenue is ${f.m(s)}, the cost of goods sold ${f.m((s * (100 - g)) / 100)}. What is the gross margin?`, `Der Umsatz ist ${f.m(s)}, die Herstellkosten sind ${f.m((s * (100 - g)) / 100)}. Wie hoch ist die Bruttomarge?`),
      [f.p(g), f.p(100 - g), f.p((g / (100 - g)) * 100, 0), f.p(g + 10)],
      f.t('Revenue minus cost, divided by revenue.', 'Umsatz minus Kosten, geteilt durch Umsatz.'),
    ];
  }),
  tpl('gen-fee', 2, (r) => {
    const p = r.pick([20000, 30000, 50000, 80000]), g = r.pick([6, 7, 8]), c = r.pick([0.5, 1, 1.5]);
    return (f) => [
      f.t(`A fund manages ${f.c(p)} for you. It gains ${f.p(g)} and charges a fee of ${f.p(c)} of the starting amount. What is your profit after one year?`, `Ein Fonds verwaltet ${f.c(p)} für dich. Er gewinnt ${f.p(g)} und kostet ${f.p(c)} Gebühr auf den Startbetrag. Wie viel Gewinn bleibt nach einem Jahr?`),
      [f.c((p * (g - c)) / 100), f.c((p * g) / 100), f.c((p * (g + c)) / 100), f.c((p * (g - 2 * c)) / 100)],
      f.t('Take the fee off the return, then multiply.', 'Zuerst die Gebühr von der Rendite abziehen, dann malnehmen.'),
    ];
  }),
  tpl('gen-breakeven', 2, (r) => {
    const m = r.pick([5, 8, 10, 20]), v = r.pick([10, 15, 30]), q = r.pick([300, 500, 700, 900]);
    return (f) => [
      f.t(`A shop has fixed costs of ${f.c(m * q)}. Each item sells for ${f.c(v + m)} and costs ${f.c(v)}. How many must it sell to break even?`, `Ein Shop hat ${f.c(m * q)} Fixkosten. Ein Artikel kostet im Verkauf ${f.c(v + m)}, im Einkauf ${f.c(v)}. Wie viele muss er verkaufen, um bei null zu landen?`),
      [f.n(q), f.n((m * q) / (v + m), 0), f.n((m * q) / v, 0), f.n(q + 100)],
      f.t(`Fixed costs divided by ${f.c(m)} profit per item.`, `Fixkosten geteilt durch ${f.c(m)} Gewinn pro Artikel.`),
    ];
  }),
  tpl('gen-double', 2, (r) => {
    const y = r.pick([3, 4, 5, 6]), k = r.pick([2, 3, 4]), p = r.pick([1000, 2000, 5000]);
    return (f) => [
      f.t(`An investment doubles every ${y} years. What do ${f.c(p)} become after ${y * k} years?`, `Eine Anlage verdoppelt sich alle ${y} Jahre. Was wird aus ${f.c(p)} nach ${y * k} Jahren?`),
      [f.c(p * 2 ** k), f.c(p * 2 * k + p), f.c(p * 2 ** (k + 1)), f.c(p * 2 ** (k - 1))],
      f.t(`It doubles ${k} times.`, `Sie verdoppelt sich ${k}-mal.`),
    ];
  }),
  tpl('gen-split', 2, (r) => {
    const n = r.pick([2, 3, 4, 5]), p = r.pick([60, 120, 180, 240]), s = r.pick([10, 20, 30]);
    return (f) => [
      f.t(`You own ${s} shares at ${f.c(p)}. The company does a ${n}-for-1 split. What do you own now?`, `Du hast ${s} Aktien zu ${f.c(p)}. Die Firma macht einen Aktiensplit ${n} zu 1. Was hast du jetzt?`),
      ([[s * n, p / n], [s * n, p], [s, p / n], [s / n, p * n]] as const).map(([a, b]) => f.t(`${f.n(a, 0)} shares at ${f.c(b)}`, `${f.n(a, 0)} Aktien zu ${f.c(b)}`)) as [string, string, string, string],
      f.t('More shares at a lower price. The total value stays the same.', 'Mehr Aktien zu tieferem Kurs. Der Gesamtwert bleibt gleich.'),
    ];
  }),

  tpl('gen-two-moves', 3, (r) => {
    const a = r.pick([20, 25, 40, 50]), b = r.pick([10, 20, 30]);
    const v = ((1 + a / 100) * (1 - b / 100) - 1) * 100;
    return (f) => [
      f.t(`A share rises ${f.p(a)} in year one and falls ${f.p(b)} in year two. What is the total return?`, `Eine Aktie steigt im ersten Jahr um ${f.p(a)} und fällt im zweiten um ${f.p(b)}. Wie hoch ist die Gesamtrendite?`),
      [f.p(v, 1), f.p(a - b, 1), f.p((a - b) / 2, 1), f.p(v - 5, 1)],
      f.t(`${f.n(1 + a / 100)} × ${f.n(1 - b / 100)} − 1.`, `${f.n(1 + a / 100)} × ${f.n(1 - b / 100)} − 1.`),
    ];
  }),
  tpl('gen-average', 3, (r) => {
    const p = r.pick([20, 40, 60]), q = r.pick([10, 20, 30]);
    return (f) => [
      f.t(`You buy ${q} shares at ${f.c(p)} and later ${3 * q} more at ${f.c(p / 2)}. What is your average price?`, `Du kaufst ${q} Aktien zu ${f.c(p)} und später ${3 * q} weitere zu ${f.c(p / 2)}. Wie hoch ist dein Durchschnittspreis?`),
      [f.c((p * 5) / 8), f.c((p * 3) / 4), f.c((p * 7) / 8), f.c(p / 2)],
      f.t('The cheaper purchase counts three times as much.', 'Der günstigere Kauf zählt dreimal so stark.'),
    ];
  }),
  tpl('gen-pv', 3, (r) => {
    const p = r.pick([1000, 2000, 5000, 10000]), i = r.pick([10, 20, 50]);
    const fv = p * (1 + i / 100) ** 2;
    return (f) => [
      f.t(`You will receive ${f.c(fv)} in two years. The interest rate is ${f.p(i)}. What is it worth today?`, `Du bekommst in zwei Jahren ${f.c(fv)}. Der Zins ist ${f.p(i)}. Was ist das heute wert?`),
      [f.c(p), f.c(fv / (1 + i / 100), 0), f.c(fv * (1 - i / 100) ** 2, 0), f.c(fv / (1 + (2 * i) / 100), 0)],
      f.t(`Divide by ${f.n(1 + i / 100)} twice.`, `Zweimal durch ${f.n(1 + i / 100)} teilen.`),
    ];
  }),
  tpl('gen-perpetuity', 3, (r) => {
    const c = r.pick([200, 400, 600, 1200]), i = r.pick([4, 5, 8, 10]);
    return (f) => [
      f.t(`An investment pays ${f.c(c)} every year forever. You want a return of ${f.p(i)}. What is the most you should pay?`, `Eine Anlage zahlt für immer ${f.c(c)} pro Jahr. Du willst ${f.p(i)} Rendite. Wie viel darfst du höchstens zahlen?`),
      [f.c((c * 100) / i), f.c(c * i), f.c((c * 100) / (i + 1), 0), f.c((c * 100) / (i - 1), 0)],
      f.t(`Yearly payment divided by the return: ${c} / ${f.n(i / 100)}.`, `Jährliche Zahlung geteilt durch die Rendite: ${c} / ${f.n(i / 100)}.`),
    ];
  }),
  tpl('gen-leverage', 3, (r) => {
    const e = r.pick([10, 20, 25, 40]), a = r.pick([4, 5, 8, 10]);
    return (f) => [
      f.t(`You buy a flat with ${f.p(e)} of your own money, the rest is a loan. The price rises ${f.p(a)}. What is the gain on your own money, before interest?`, `Du kaufst eine Wohnung mit ${f.p(e)} eigenem Geld, der Rest ist Kredit. Der Preis steigt um ${f.p(a)}. Wie viel gewinnt dein eigenes Geld, vor Zinsen?`),
      [f.p((a / e) * 100), f.p(a), f.p(a + e), f.p((a / (100 - e)) * 100, 1)],
      f.t(`The whole gain is yours: ${a} / ${e}.`, `Der ganze Gewinn gehört dir: ${a} / ${e}.`),
    ];
  }),
  tpl('gen-vat', 3, (r) => {
    const n = r.pick([200, 400, 600, 1000]), v = r.pick([10, 20, 25]);
    const g = n * (1 + v / 100);
    return (f) => [
      f.t(`A bill shows ${f.c(g)} including ${f.p(v)} sales tax. What is the price without tax?`, `Eine Rechnung zeigt ${f.c(g)} inklusive ${f.p(v)} Mehrwertsteuer. Wie hoch ist der Preis ohne Steuer?`),
      [f.c(n), f.c(g * (1 - v / 100)), f.c(g - v), f.c(n * 1.05)],
      f.t(`Divide by ${f.n(1 + v / 100)}. Taking ${f.p(v)} off the total is the classic mistake.`, `Durch ${f.n(1 + v / 100)} teilen. ${f.p(v)} vom Total abziehen ist der klassische Fehler.`),
    ];
  }),
  tpl('gen-short', 3, (r) => {
    const n = r.pick([50, 100, 200]), a = r.pick([40, 60, 90]), d = r.pick([-15, -10, 10, 15, 25]), fee = r.pick([50, 100]);
    const v = n * d - fee;
    return (f) => [
      f.t(`You sell ${n} borrowed shares at ${f.c(a)} and buy them back at ${f.c(a - d)}. Borrowing costs ${f.c(fee)} in total. What is your result?`, `Du verkaufst ${n} geliehene Aktien zu ${f.c(a)} und kaufst sie zu ${f.c(a - d)} zurück. Das Leihen kostet total ${f.c(fee)}. Was ist dein Ergebnis?`),
      [f.c(v), f.c(-v), f.c(n * d + fee), f.c(-n * d - fee)],
      f.t('Selling price minus buying price, times shares, minus the fee.', 'Verkaufspreis minus Kaufpreis, mal Anzahl, minus Gebühr.'),
    ];
  }),
  tpl('gen-duration', 3, (r) => {
    const d = r.pick([3, 5, 6, 7, 9]), y = r.pick([0.5, 2, 1.5]), up = r.pick([true, false]);
    const v = d * y * (up ? -1 : 1);
    return (f) => [
      f.t(`A bond has a duration of ${d}. Yields ${up ? 'rise' : 'fall'} by ${f.n(y)} percentage points. What happens to its price, roughly?`, `Eine Anleihe hat eine Duration von ${d}. Die Zinsen ${up ? 'steigen' : 'fallen'} um ${f.n(y)} Prozentpunkte. Was macht der Kurs ungefähr?`),
      [f.p(v, 1), f.p(-v, 1), f.p(-Math.sign(v) * -y, 1), f.p(v * 2, 1)],
      f.t(`Duration times the change in yields, in the opposite direction: ${d} × ${f.n(y)}.`, `Duration mal Zinsänderung, in die Gegenrichtung: ${d} × ${f.n(y)}.`),
    ];
  }),
];
