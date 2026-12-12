// Operator details and legal settings. Everything in [PLACEHOLDER: ...] must be filled in by
// the operator before release. The legal texts in src/content/legal read from here, so each
// value is changed in one place only. All legal texts are drafts until a lawyer has reviewed them.

export const BUSINESS = {
  /** Full legal name of the person or company that runs FinancePrep. */
  name: '[PLACEHOLDER: legal name of the operator]',
  /** Person responsible for the content (for a company: its managing director). */
  responsible: '[PLACEHOLDER: name of the responsible person]',
  street: '[PLACEHOLDER: street and number]',
  town: '[PLACEHOLDER: postcode and town]',
  country: 'Switzerland',
  email: '[PLACEHOLDER: contact email]',
  /** Swiss UID / commercial register number. Remove the line if not registered. */
  register: '[PLACEHOLDER: UID or commercial register number, or "not registered"]',
  /** GDPR Art. 27 representative in the EU, if the lawyer says one is needed. */
  euRepresentative: '[PLACEHOLDER: EU representative, or remove after legal review]',
  /** Supabase project region (Supabase dashboard > Project settings > General). */
  dataRegion: '[PLACEHOLDER: Supabase region, e.g. Frankfurt (eu-central-1)]',
  /** Court for disputes, usually the operator's seat. */
  venue: '[PLACEHOLDER: town of the competent court]',
} as const;

/** Minimum age for creating an account. Younger people can use the app as a guest (data stays on the device). */
export const MIN_ACCOUNT_AGE = 16;

/** Date shown as "Last updated" on every legal text. */
export const LEGAL_UPDATED = '2026-12-05';

/** Public web addresses of the legal pages, for store listings. Fill in once the website has a domain. */
export const LEGAL_URLS = {
  privacy: '[PLACEHOLDER: https://<domain>/privacy.html]',
  terms: '[PLACEHOLDER: https://<domain>/terms.html]',
} as const;
