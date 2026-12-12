export type LegalDocId = 'privacy' | 'terms' | 'refund' | 'cookies' | 'imprint';

export type LegalSection = {
  heading: string;
  /** Paragraphs. A paragraph starting with "- " is shown as a bullet point. */
  body: string[];
};

export type LegalDoc = {
  id: LegalDocId;
  title: string;
  updated: string;
  /** True until a lawyer has reviewed the text. Shown as a banner. */
  draft: boolean;
  sections: LegalSection[];
};
