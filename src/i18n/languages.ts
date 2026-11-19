export const LANGUAGES = ['fr', 'ar', 'en', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'fr';

/** Native names — shown untranslated, as every language picker should. */
export const LANGUAGE_META: Record<Language, { native: string; code: string; rtl: boolean }> = {
  fr: { native: 'Français', code: 'FR', rtl: false },
  ar: { native: 'العربية', code: 'AR', rtl: true },
  en: { native: 'English', code: 'EN', rtl: false },
  es: { native: 'Español', code: 'ES', rtl: false },
};

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

export function isRTLLanguage(lang: Language): boolean {
  return LANGUAGE_META[lang].rtl;
}

/** A value translated into every supported language (matches the jsonb columns in Supabase). */
export type I18nText = Record<Language, string>;
