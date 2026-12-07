import { LANGUAGES } from '@/i18n/languages';

import { categories } from './mock/categories';
import type { NearbyPro, ProFilters } from './types';

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ْ]/g, ''); // strip Arabic diacritics (shadda etc.)

/** Free-text match on name (both scripts), trade and service names in every language. */
export function matchesQuery(p: NearbyPro, query: string): boolean {
  const q = normalize(query.trim());
  if (!q) return true;
  const cat = categories.find((c) => c.slug === p.categorySlug);
  const haystack = [
    p.firstName,
    p.lastName,
    p.fullNameAr,
    ...(cat ? LANGUAGES.flatMap((l) => [cat.name[l], cat.plural[l]]) : []),
    ...p.services.flatMap((s) => LANGUAGES.map((l) => s.name[l])),
  ]
    .map(normalize)
    .join(' ');
  return haystack.includes(q);
}

/** Filters + sort shared by both repositories (the RPC already narrowed by distance and category). */
export function applyFilters(list: NearbyPro[], filters: ProFilters): NearbyPro[] {
  let out = list;
  if (filters.categorySlug) out = out.filter((p) => p.categorySlug === filters.categorySlug);
  if (filters.availableNow) out = out.filter((p) => p.isAvailable);
  if (filters.verifiedOnly) out = out.filter((p) => p.verified);
  if (filters.minRating) out = out.filter((p) => p.rating >= (filters.minRating ?? 0));
  if (filters.query) out = out.filter((p) => matchesQuery(p, filters.query ?? ''));

  const sort = filters.sort ?? 'distance';
  return [...out].sort((a, b) => {
    if (sort === 'rating') return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
    if (sort === 'price') return a.priceFrom - b.priceFrom;
    return a.distanceKm - b.distanceKm;
  });
}
