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
  countryDe: 'Schweiz',
  email: '[PLACEHOLDER: contact email]',
  /** Swiss UID / commercial register number. Remove the line if not registered. */
  register: '[PLACEHOLDER: UID or commercial register number, or "not registered"]',
  /** GDPR Art. 27 representative in the EU, if the lawyer says one is needed. */
  euRepresentative: '[PLACEHOLDER: EU representative, or remove after legal review]',
  /** Supabase project region (Supabase dashboard > Project settings > General). */
  dataRegion: '[PLACEHOLDER: Supabase region, e.g. Frankfurt (eu-central-1)]',
  /** How long Supabase keeps database backups. Depends on the plan (Pro: 7 days at the end of 2026). */
  backupRetention: '[PLACEHOLDER: backup retention, e.g. 7 days]',
  /** How long Supabase keeps server and login logs. Depends on the plan (dashboard > Logs). */
  logRetention: '[PLACEHOLDER: log retention, e.g. 7 days]',
  /** Company that hosts the website. */
  hosting: '[PLACEHOLDER: hosting provider of the website and its country]',
  /** Court for disputes, usually the operator's seat. */
  venue: '[PLACEHOLDER: town of the competent court]',
} as const;

/** Minimum age for creating an account. Younger people can use the app as a guest (data stays on the device). */
export const MIN_ACCOUNT_AGE = 16;

/** Date shown as "Last updated" on every legal text. */
export const LEGAL_UPDATED = '2026-12-28';

/** Shows the "not yet reviewed by a lawyer" banner on every legal text. Set to false after the review. */
export const LEGAL_DRAFT = true;

/**
 * Version of the permission for the AI interview (src/components/AiConsent.tsx). Change it when
 * the AI provider or the data sent to it changes: everyone is then asked again.
 */
export const AI_CONSENT_VERSION = '2026-12-28';

/** Public web addresses of the legal pages, for store listings. Fill in once the website has a domain. */
export const LEGAL_URLS = {
  privacy: '[PLACEHOLDER: https://<domain>/privacy.html]',
  terms: '[PLACEHOLDER: https://<domain>/terms.html]',
  /** Google Play > Data safety asks for this page. */
  deletion: '[PLACEHOLDER: https://<domain>/delete-account.html]',
} as const;
