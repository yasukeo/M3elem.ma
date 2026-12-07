import { getLocales } from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import ar from './locales/ar.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';
import { DEFAULT_LANGUAGE, isLanguage, type Language } from './languages';

export const resources = {
  fr: { translation: fr },
  ar: { translation: ar },
  en: { translation: en },
  es: { translation: es },
} as const;

/** First supported device language, else French. */
export function detectDeviceLanguage(): Language {
  for (const locale of getLocales()) {
    if (isLanguage(locale.languageCode)) return locale.languageCode;
  }
  return DEFAULT_LANGUAGE;
}

export function initI18n(language: Language): typeof i18n {
  if (!i18n.isInitialized) {
    // i18next's documented setup uses the default instance.
    // eslint-disable-next-line import/no-named-as-default-member
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: DEFAULT_LANGUAGE,
      interpolation: { escapeValue: false },
      returnNull: false,
      initAsync: false,
    });
  } else if (i18n.language !== language) {
    // eslint-disable-next-line import/no-named-as-default-member
    void i18n.changeLanguage(language);
  }
  return i18n;
}

export { i18n };
export * from './languages';
