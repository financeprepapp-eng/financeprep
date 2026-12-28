/** `deletion` is the public page Google Play asks for. The app shows the others. */
export type LegalDocId = 'privacy' | 'terms' | 'refund' | 'cookies' | 'imprint' | 'deletion';

/** Languages the legal texts exist in. Other app languages show English. */
export type LegalLang = 'en' | 'de';

export type LegalSection = {
  heading: string;
  /** Paragraphs. A paragraph starting with "- " is shown as a bullet point. */
  body: string[];
};

export type LegalText = {
  title: string;
  sections: LegalSection[];
};

/** Both languages must say the same: same sections, same number of paragraphs (tests/compliance.test.ts). */
export type LegalDoc = Record<LegalLang, LegalText>;
