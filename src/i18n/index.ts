import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isLocale, type Locale } from './locales';
import { DICTIONARIES, type MessageKey } from './ui';

export type { MessageKey };

export { LOCALES, LOCALE_NAMES, LOCALE_ENGLISH_NAMES, isLocale, matchLocale, type Locale } from './locales';

export function deviceLocale(): Locale {
  try {
    const nav = (globalThis as { navigator?: { languages?: readonly string[]; language?: string } }).navigator;
    const tags = [...(nav?.languages ?? []), nav?.language, Intl.DateTimeFormat().resolvedOptions().locale];
    for (const tag of tags) {
      const base = (tag ?? '').toLowerCase().split(/[-_]/)[0];
      if (isLocale(base)) return base;
    }
  } catch {
    // Intl missing: use English.
  }
  return 'en';
}

type LocaleState = {
  /** null follows the device language. */
  choice: Locale | null;
  setChoice: (l: Locale | null) => void;
};

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      choice: null,
      setChoice: (choice) => set({ choice }),
    }),
    { name: 'financeprep-locale', storage: createJSONStorage(() => AsyncStorage) }
  )
);

const resolve = (choice: Locale | null): Locale => choice ?? deviceLocale();

/** Current UI language, outside React. */
export function getLocale(): Locale {
  return resolve(useLocaleStore.getState().choice);
}

/** Current UI language. Re-renders when it changes. */
export function useLocale(): Locale {
  return resolve(useLocaleStore((s) => s.choice));
}

type Params = Record<string, string | number>;

export function translate(locale: Locale, key: MessageKey, params?: Params): string {
  const text = DICTIONARIES[locale][key] ?? DICTIONARIES.en[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** Translate outside React (uses the current language). */
export function t(key: MessageKey, params?: Params): string {
  return translate(getLocale(), key, params);
}

/** Translate inside components. Re-renders on language change. */
export function useT() {
  const locale = useLocale();
  return (key: MessageKey, params?: Params) => translate(locale, key, params);
}
