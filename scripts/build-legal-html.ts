// Writes the legal texts from src/content/legal as static HTML pages for the website,
// so app and website always show the same text. Usage: npx tsx scripts/build-legal-html.ts <out-dir>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { LEGAL_DRAFT, LEGAL_UPDATED } from '../src/config/legal';
import { LEGAL_DOCS, LEGAL_LANGS, LEGAL_UI, LEGAL_WEB_ORDER, type LegalDocId, type LegalLang } from '../src/content/legal';

const out = process.argv[2];
if (!out) {
  console.error('Usage: tsx scripts/build-legal-html.ts <out-dir>');
  process.exit(1);
}
mkdirSync(out, { recursive: true });

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Placeholders stand out so nobody publishes them by accident.
const mark = (s: string) => esc(s).replace(/\[PLACEHOLDER:[^\]]*\]/g, (m) => `<mark>${m}</mark>`);

/** English keeps the plain name (privacy.html), German gets privacy.de.html. */
const file = (id: LegalDocId, lang: LegalLang) => `${id === 'deletion' ? 'delete-account' : id}${lang === 'en' ? '' : `.${lang}`}.html`;
const WORDS = {
  en: { nav: 'Legal', back: 'Back to FinancePrep', name: 'English' },
  de: { nav: 'Rechtliches', back: 'Zurück zu FinancePrep', name: 'Deutsch' },
};

for (const lang of LEGAL_LANGS) for (const id of LEGAL_WEB_ORDER) {
  const nav = LEGAL_WEB_ORDER.map((x) => `<a href="${file(x, lang)}"${x === id ? ' aria-current="page"' : ''}>${esc(LEGAL_DOCS[x][lang].title)}</a>`).join('');
  const languages = LEGAL_LANGS.map((l) => (l === lang ? `<strong>${WORDS[l].name}</strong>` : `<a href="${file(id, l)}" hreflang="${l}" lang="${l}">${WORDS[l].name}</a>`)).join(' · ');
  const d = LEGAL_DOCS[id][lang];
  const sections = d.sections
    .map((s) => {
      let html = `<h2>${esc(s.heading)}</h2>\n`;
      let list: string[] = [];
      const flush = () => {
        if (list.length) html += `<ul>${list.map((l) => `<li>${mark(l)}</li>`).join('')}</ul>\n`;
        list = [];
      };
      for (const p of s.body) {
        if (p.startsWith('- ')) list.push(p.slice(2));
        else {
          flush();
          html += `<p>${mark(p)}</p>\n`;
        }
      }
      flush();
      return html;
    })
    .join('\n');

  const page = `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(d.title)} · FinancePrep</title>
<link rel="stylesheet" href="fonts/fonts.css">
<style>
:root{--bg:#fff;--fg:#0B1630;--muted:#55627A;--accent:#2456F5;--border:#E3E8F0;--warn:#FFF4DE}
@media (prefers-color-scheme: dark){:root{--bg:#0B1222;--fg:#EEF2F9;--muted:#A4B0C6;--accent:#7D9BFF;--border:#1F2C45;--warn:#3A2E12}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 "Inter",system-ui,-apple-system,"Segoe UI",sans-serif}
.wrap{max-width:760px;margin:0 auto;padding:32px 20px 64px}
a{color:var(--accent)}
:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:4px}
header a.home{font:800 18px "Manrope",sans-serif;text-decoration:none;color:var(--fg)}
nav{display:flex;flex-wrap:wrap;gap:8px 18px;margin:18px 0 28px;font-size:14px}
h1{font:800 34px/1.15 "Manrope",sans-serif;letter-spacing:-.02em;margin:8px 0 4px}
h2{font:700 20px/1.3 "Manrope",sans-serif;margin:32px 0 8px}
.meta{color:var(--muted);font-size:14px}
.draft{background:var(--warn);border-radius:10px;padding:12px 16px;margin:18px 0;font-size:14px}
mark{background:#FDE68A;color:#0B1630;padding:0 3px;border-radius:3px}
ul{padding-left:22px}
footer{margin-top:48px;padding-top:20px;border-top:1px solid var(--border);color:var(--muted);font-size:14px}
</style>
</head>
<body>
<div class="wrap">
<header><a class="home" href="index.html">FinancePrep</a></header>
<nav aria-label="${WORDS[lang].nav}">${nav}</nav>
<p class="meta">${languages}</p>
<main>
<h1>${esc(d.title)}</h1>
<p class="meta">${LEGAL_UI[lang].updated}: ${LEGAL_UPDATED}</p>
${LEGAL_DRAFT ? `<p class="draft">${esc(LEGAL_UI[lang].draft)}</p>` : ''}
${sections}
</main>
<footer><a href="index.html">${WORDS[lang].back}</a></footer>
</div>
</body>
</html>
`;
  writeFileSync(join(out, file(id, lang)), page);
  console.log(`wrote ${file(id, lang)}`);
}
