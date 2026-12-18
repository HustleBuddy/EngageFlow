/**
 * Internationalization (i18n) & RTL configuration for Customer Widget.
 * Supports English (LTR) and Arabic (RTL) with automatic <html dir/lang> syncing.
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import ar from './locales/ar.json';

export type SupportedLocale = 'en' | 'ar';

const STORAGE_KEY = 'engageflow_lang';

export function isRtlLocale(lang: string): boolean {
  return lang.startsWith('ar');
}

export function syncDocumentDirection(lang: string): void {
  if (typeof document === 'undefined') return;
  const normalized = isRtlLocale(lang) ? 'ar' : 'en';
  document.documentElement.lang = normalized;
  document.documentElement.dir = normalized === 'ar' ? 'rtl' : 'ltr';
}

function getInitialLocale(): SupportedLocale {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') {
      return saved;
    }
  }
  return 'en';
}

const initialLocale = getInitialLocale();

if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    lng: initialLocale,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
    },
  });

  syncDocumentDirection(initialLocale);

  i18n.on('languageChanged', (lng) => {
    syncDocumentDirection(lng);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, isRtlLocale(lng) ? 'ar' : 'en');
    }
  });
}

export default i18n;
