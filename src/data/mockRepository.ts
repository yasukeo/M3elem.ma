import { distanceKm } from '@/lib/geo';

import { applyFilters } from './filters';
import { areas } from './mock/areas';
import { categories } from './mock/categories';
import { pros } from './mock/pros';
import { reviewsFor } from './mock/reviews';
import type { Repository } from './repository';
import type { Booking, NearbyPro } from './types';

const bookings: Booking[] = [];
const PRO_MODE_UNAVAILABLE = 'pro_mode_requires_supabase';

const tick = <T,>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), 120));
const securityCode = () => Math.floor(1000 + Math.random() * 9000).toString();

/** In-memory data for running without a backend. Bookings live until the app reloads. */
export const mockRepository: Repository = {
  live: false,

  async listCategories(type) {
    return tick(type ? categories.filter((c) => c.type === type) : categories);
  },

  async listAreas() {
    return tick(areas);
  },

  async listNearbyPros(origin, filters = {}, radiusKm = 30) {
    const list: NearbyPro[] = pros
      .map((p) => ({ ...p, distanceKm: distanceKm(origin, p.location) }))
      .filter((p) => p.distanceKm <= radiusKm);
    return tick(applyFilters(list, filters));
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

  async createBooking(input) {
    const pro = pros.find((p) => p.id === input.proId);
    const service = pro?.services.find((s) => s.id === input.serviceId);
    const booking: Booking = {
      id: `bk_${Date.now().toString(36)}`,
      proId: input.proId,
      serviceId: input.serviceId,
      status: input.scheduledAt ? 'confirmed' : 'en_route',
      problem: input.problem.trim() || null,
      photos: input.photoUris,
      addressText: input.addressText,
      addressDetails: input.addressDetails.trim() || null,
      destination: input.destination,
      scheduledAt: input.scheduledAt,
      priceEstimate: service?.priceFrom ?? null,
      travelFee: pro?.travelFee ?? 0,
      etaMinutes: input.scheduledAt ? null : 12,
      securityCode: securityCode(),
      cancelledByPro: false,
      finalPrice: null,
      createdAt: new Date().toISOString(),
    };
    // One trip on the road at a time in the demo.
    if (!input.scheduledAt) for (const b of bookings) if (b.status === 'en_route') b.status = 'cancelled';
    bookings.push(booking);
    return tick(booking);
  },

  async cancelBooking(id) {
    const b = bookings.find((x) => x.id === id);
    if (b) b.status = 'cancelled';
    return tick(undefined);
  },

  async getProContact(bookingId) {
    const b = bookings.find((x) => x.id === bookingId);
    return tick(pros.find((p) => p.id === b?.proId)?.phone ?? null);
  },

  async getLiveLocation() {
    return tick(null);
  },

  subscribeLiveLocation() {
    return () => undefined;
  },

  subscribeBooking() {
    return () => undefined;
  },

  // Pro mode needs accounts and Realtime: it is only available with Supabase.
  async getMyPro() {
    return null;
  },
  async becomePro() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async setAvailability() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async listProBookings() {
    return [];
  },
  subscribeProBookings() {
    return () => undefined;
  },
  async updateBookingStatus() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async verifySecurityCode() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async completeBooking() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async getClientContact() {
    return null;
  },
  async shareLocation() {
    return undefined;
  },
  async getBookingPhotoUrls(paths) {
    // Mock bookings keep the local file URIs.
    return paths;
  },
};
