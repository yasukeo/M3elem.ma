/**
 * Data access contract. Phase 1 uses the in-memory mock below; phase 2 adds a
 * Supabase implementation of the same interface (nearby_pros RPC, RLS, realtime).
 */
import { LANGUAGES } from '@/i18n/languages';
import { distanceKm, type LatLng } from '@/lib/geo';

import { areas } from './mock/areas';
import { categories } from './mock/categories';
import { pros } from './mock/pros';
import { reviewsFor } from './mock/reviews';
import { demoRoute } from './mock/route';
import type { Area, Booking, Category, CategoryType, NearbyPro, ProFilters, Review } from './types';

export interface Repository {
  listCategories(type?: CategoryType): Promise<Category[]>;
  listAreas(): Promise<Area[]>;
  listNearbyPros(origin: LatLng, filters?: ProFilters, radiusKm?: number): Promise<NearbyPro[]>;
  getPro(id: string, origin: LatLng): Promise<NearbyPro | null>;
  listReviews(proId: string): Promise<Review[]>;
  listBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | null>;
  createBooking(input: { proId: string; serviceId: string; destination: LatLng }): Promise<Booking>;
  cancelBooking(id: string): Promise<void>;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ْ]/g, ''); // strip Arabic diacritics (shadda etc.)

function matchesQuery(p: NearbyPro, query: string): boolean {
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

function securityCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

const bookings: Booking[] = [];

const tick = <T,>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), 120));

export const mockRepository: Repository = {
  async listCategories(type) {
    return tick(type ? categories.filter((c) => c.type === type) : categories);
  },

  async listAreas() {
    return tick(areas);
  },

  async listNearbyPros(origin, filters = {}, radiusKm = 30) {
    let list: NearbyPro[] = pros
      .map((p) => ({ ...p, distanceKm: distanceKm(origin, p.location) }))
      .filter((p) => p.distanceKm <= radiusKm);

    if (filters.categorySlug) list = list.filter((p) => p.categorySlug === filters.categorySlug);
    if (filters.availableNow) list = list.filter((p) => p.isAvailable);
    if (filters.verifiedOnly) list = list.filter((p) => p.verified);
    if (filters.minRating) list = list.filter((p) => p.rating >= (filters.minRating ?? 0));
    if (filters.query) list = list.filter((p) => matchesQuery(p, filters.query ?? ''));

    const sort = filters.sort ?? 'distance';
    list.sort((a, b) => {
      if (sort === 'rating') return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
      if (sort === 'price') return a.priceFrom - b.priceFrom;
      return a.distanceKm - b.distanceKm;
    });
    return tick(list);
  },

  async getPro(id, origin) {
    const p = pros.find((x) => x.id === id);
    return tick(p ? { ...p, distanceKm: distanceKm(origin, p.location) } : null);
  },

  async listReviews(proId) {
    const p = pros.find((x) => x.id === proId);
    return tick(p ? reviewsFor(p) : []);
  },

  async listBookings() {
    return tick([...bookings].reverse());
  },

  async getBooking(id) {
    return tick(bookings.find((b) => b.id === id) ?? null);
  },

  async createBooking({ proId, serviceId, destination }) {
    const booking: Booking = {
      id: `bk_${Date.now().toString(36)}`,
      proId,
      serviceId,
      status: 'en_route',
      address: {
        fr: '14 rue Oued Ziz, Agdal, Rabat',
        ar: '14 زنقة واد زيز، أكدال، الرباط',
        en: '14 Rue Oued Ziz, Agdal, Rabat',
        es: 'Calle Oued Ziz 14, Agdal, Rabat',
      },
      destination,
      route: demoRoute,
      etaMinutes: 12,
      securityCode: securityCode(),
      createdAt: new Date().toISOString(),
    };
    // One active job at a time in the demo.
    for (const b of bookings) if (b.status === 'en_route') b.status = 'cancelled';
    bookings.push(booking);
    return tick(booking);
  },

  async cancelBooking(id) {
    const b = bookings.find((x) => x.id === id);
    if (b) b.status = 'cancelled';
    return tick(undefined);
  },
};

/** The active implementation — phase 2 points this at Supabase. */
export const repo: Repository = mockRepository;
