import type { TFunction } from 'i18next';

import type { I18nText, Language } from '@/i18n/languages';

/**
 * Number formatting is done by hand rather than with Intl so it is identical on
 * iOS/Android Hermes builds. Morocco uses Western digits in Arabic too, with a comma decimal.
 */
const DECIMAL_SEP: Record<Language, string> = { fr: ',', ar: ',', es: ',', en: '.' };

export function formatDecimal(value: number, lang: Language, digits = 1): string {
  return value.toFixed(digits).replace('.', DECIMAL_SEP[lang]);
}

export function formatInt(value: number, lang: Language): string {
  const sep = lang === 'en' ? ',' : ' '; // narrow no-break space in fr/es/ar
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

export function formatRating(value: number, lang: Language): string {
  return formatDecimal(value, lang, 1);
}

export function formatPrice(t: TFunction, value: number, lang: Language): string {
  return t('common.price', { value: formatInt(value, lang) });
}

export function formatDistance(t: TFunction, km: number, lang: Language): string {
  return t('common.distanceKm', { value: formatDecimal(km, lang, 1) });
}

/** "30 min – 1 h", "45 min – 1 h 30", "2 – 3 h" */
export function formatDurationRange(t: TFunction, minMinutes: number, maxMinutes: number): string {
  const m = t('time.minuteShort');
  const h = t('time.hourShort');
  const one = (mins: number, withUnit: boolean) => {
    if (mins < 60) return withUnit ? `${mins} ${m}` : `${mins}`;
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;
    if (rest === 0) return withUnit ? `${hours} ${h}` : `${hours}`;
    return `${hours} ${h} ${rest}`;
  };
  const bothWholeHours = minMinutes % 60 === 0 && maxMinutes % 60 === 0 && minMinutes >= 60;
  if (bothWholeHours) return `${one(minMinutes, false)} – ${one(maxMinutes, true)}`;
  return `${one(minMinutes, true)} – ${one(maxMinutes, true)}`;
}

/** 24h clock "14:42" (used in all four locales in Morocco). */
export function formatClock(date: Date): string {
  const hh = date.getHours().toString().padStart(2, '0');
  const mm = date.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatRelativeDays(t: TFunction, daysAgo: number): string {
  if (daysAgo <= 0) return t('time.today');
  if (daysAgo === 1) return t('time.yesterday');
  if (daysAgo < 7) return t('time.daysAgo', { count: daysAgo });
  if (daysAgo < 30) return t('time.weeksAgo', { count: Math.floor(daysAgo / 7) });
  return t('time.monthsAgo', { count: Math.floor(daysAgo / 30) });
}

export function pick(text: I18nText, lang: Language): string {
  return text[lang] || text.fr;
}

export function initials(first: string, last: string): string {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}
