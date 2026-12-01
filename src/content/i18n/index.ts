import type { Locale } from '../../i18n/locales';

import de from './de.json';
import es from './es.json';
import fr from './fr.json';
import it from './it.json';
import pt from './pt.json';
import ru from './ru.json';
import zh from './zh.json';

/**
 * Lesson content is written in English (src/content/units). Each other language maps
 * the English text to its translation. Missing or outdated entries fall back to English,
 * so editing an English string never shows a stale translation.
 * Check coverage with: npm run validate-content
 */
export const CONTENT_TRANSLATIONS: Record<Exclude<Locale, 'en'>, Record<string, string>> = { de, fr, it, es, pt, ru, zh };

export function translateContent(text: string, locale: Locale): string {
  if (locale === 'en') return text;
  return CONTENT_TRANSLATIONS[locale][text] ?? text;
}
