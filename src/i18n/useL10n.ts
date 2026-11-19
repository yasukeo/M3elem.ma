import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { areas } from '@/data/mock/areas';
import { categories } from '@/data/mock/categories';
import type { Pro } from '@/data/types';
import {
  formatDistance,
  formatDurationRange,
  formatInt,
  formatPrice,
  formatRating,
  formatRelativeDays,
  pick,
} from '@/lib/format';

import { useLanguage } from './direction';
import type { I18nText } from './languages';

/**
 * One hook for every localized value a screen needs: t(), the language, and
 * number / price / name helpers bound to it.
 */
export function useL10n() {
  const { t } = useTranslation();
  const lang = useLanguage();

  const tr = useCallback((text: I18nText | undefined) => (text ? pick(text, lang) : ''), [lang]);

  return useMemo(
    () => ({
      t,
      lang,
      tr,
      rating: (v: number) => formatRating(v, lang),
      int: (v: number) => formatInt(v, lang),
      price: (v: number) => formatPrice(t, v, lang),
      distance: (km: number) => formatDistance(t, km, lang),
      duration: (min: number, max: number) => formatDurationRange(t, min, max),
      relativeDays: (d: number) => formatRelativeDays(t, d),
      proName: (p: Pick<Pro, 'firstName' | 'lastName' | 'fullNameAr'>) =>
        lang === 'ar' ? p.fullNameAr : `${p.firstName} ${p.lastName}`,
      proShortName: (p: Pick<Pro, 'firstName' | 'lastName' | 'fullNameAr'>) =>
        lang === 'ar' ? (p.fullNameAr.split(' ')[0] ?? p.fullNameAr) : p.firstName,
      /** "Karim B." style, used on compact cards. */
      proCompactName: (p: Pick<Pro, 'firstName' | 'lastName' | 'fullNameAr'>) =>
        lang === 'ar' ? p.fullNameAr : `${p.firstName} ${p.lastName.charAt(0)}.`,
      categoryName: (slug: string) => tr(categories.find((c) => c.slug === slug)?.name),
      categoryPlural: (slug: string) => tr(categories.find((c) => c.slug === slug)?.plural),
      areaName: (key: string) => tr(areas.find((a) => a.key === key)?.name),
      /** "Agdal, Rabat" (Arabic comma in Arabic). */
      areaLabel: (key: string) => {
        const a = areas.find((x) => x.key === key);
        if (!a) return '';
        return `${tr(a.name)}${lang === 'ar' ? '، ' : ', '}${tr(a.city)}`;
      },
    }),
    [t, lang, tr],
  );
}
