// Pure locale data, safe to import from content and tests.

export const LOCALES = ['en', 'de', 'fr', 'it', 'es', 'pt', 'ru', 'zh'] as const;
export type Locale = (typeof LOCALES)[number];

/** Each language in its own name, for the language picker. */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  de: 'Deutsch',
  fr: 'Français',
  it: 'Italiano',
  es: 'Español',
  pt: 'Português',
  ru: 'Русский',
  zh: '中文',
};

/** English name of each language, for the AI recruiter prompt. */
export const LOCALE_ENGLISH_NAMES: Record<Locale, string> = {
  en: 'English',
  de: 'German',
  fr: 'French',
  it: 'Italian',
  es: 'Spanish',
  pt: 'Portuguese',
  ru: 'Russian',
  zh: 'Simplified Chinese',
};

export function isLocale(x: unknown): x is Locale {
  return typeof x === 'string' && (LOCALES as readonly string[]).includes(x);
}

/** Best match for a BCP 47 tag such as "de-CH" or "zh-Hans-CN". Falls back to English. */
export function matchLocale(tag: string | undefined | null): Locale {
  const base = (tag ?? '').toLowerCase().split(/[-_]/)[0];
  return isLocale(base) ? base : 'en';
}
