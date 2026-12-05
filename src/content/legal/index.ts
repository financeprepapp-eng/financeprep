import { cookies } from './cookies';
import { imprint } from './imprint';
import { privacy } from './privacy';
import { refund } from './refund';
import { terms } from './terms';
import type { LegalDoc, LegalDocId } from './types';

export type { LegalDoc, LegalDocId, LegalSection } from './types';

/** Legal texts are English only for now; a translation must be checked by a lawyer too. */
export const LEGAL_DOCS: Record<LegalDocId, LegalDoc> = { privacy, terms, refund, cookies, imprint };

export const LEGAL_ORDER: LegalDocId[] = ['privacy', 'terms', 'refund', 'cookies', 'imprint'];

export function isLegalDocId(x: unknown): x is LegalDocId {
  return typeof x === 'string' && x in LEGAL_DOCS;
}
