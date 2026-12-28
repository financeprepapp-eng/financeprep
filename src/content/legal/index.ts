import { cookies } from './cookies';
import { deletion } from './deletion';
import { imprint } from './imprint';
import { privacy } from './privacy';
import { refund } from './refund';
import { terms } from './terms';
import type { LegalDoc, LegalDocId, LegalLang } from './types';

export type { LegalDoc, LegalDocId, LegalLang, LegalSection, LegalText } from './types';

export const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = { privacy, terms, refund, cookies, imprint, deletion };

export const LEGAL_LANGS: LegalLang[] = ['en', 'de'];

/** Texts listed in the app. `deletion` is only a web page: in the app the button itself is there. */
export const LEGAL_ORDER: Exclude<LegalDocId, 'deletion'>[] = ['privacy', 'terms', 'refund', 'cookies', 'imprint'];

/** Pages of the website. */
export const LEGAL_WEB_ORDER: LegalDocId[] = [...LEGAL_ORDER, 'deletion'];

/** The language a legal text is shown in: German for German, English for everyone else. */
export const legalLang = (locale: string): LegalLang => (locale === 'de' ? 'de' : 'en');

/** Words around the texts, for the app and the website. */
export const LEGAL_UI: Record<LegalLang, { updated: string; draft: string }> = {
  en: { updated: 'Last updated', draft: 'Draft, not yet reviewed by a lawyer. Values in [PLACEHOLDER] are still missing.' },
  de: { updated: 'Stand', draft: 'Entwurf, noch nicht von einer Anwältin oder einem Anwalt geprüft. Werte in [PLACEHOLDER] fehlen noch.' },
};

export function isLegalDocId(x: unknown): x is LegalDocId {
  return typeof x === 'string' && Object.hasOwn(LEGAL_DOCS, x);
}
