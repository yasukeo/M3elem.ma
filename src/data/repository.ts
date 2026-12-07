/**
 * Data access contract. Two implementations:
 *  - mockRepository (src/data/mockRepository.ts): in-memory, used when Supabase isn't configured.
 *  - supabaseRepository (src/data/supabaseRepository.ts): nearby_pros RPC, RLS, Storage, Realtime.
 * Screens only ever use the TanStack Query hooks in src/data/queries.ts.
 */
import type { LatLng } from '@/lib/geo';

import type { Area, Booking, Category, CategoryType, LiveLocation, NearbyPro, NewBooking, ProFilters, Review } from './types';

export interface Repository {
  /** True when backed by Supabase (live tracking, real auth). */
  readonly live: boolean;
  listCategories(type?: CategoryType): Promise<Category[]>;
  listAreas(): Promise<Area[]>;
  listNearbyPros(origin: LatLng, filters?: ProFilters, radiusKm?: number): Promise<NearbyPro[]>;
  getPro(id: string, origin: LatLng): Promise<NearbyPro | null>;
  listReviews(proId: string): Promise<Review[]>;
  listBookings(): Promise<Booking[]>;
  getBooking(id: string): Promise<Booking | null>;
  createBooking(input: NewBooking): Promise<Booking>;
  cancelBooking(id: string): Promise<void>;
  /** Pro's phone, only while a booking with them is ongoing. */
  getProContact(bookingId: string): Promise<string | null>;
  getLiveLocation(proId: string): Promise<LiveLocation | null>;
  /** @returns unsubscribe */
  subscribeLiveLocation(proId: string, onChange: (location: LiveLocation) => void): () => void;
  /** @returns unsubscribe */
  subscribeBooking(id: string, onChange: () => void): () => void;
}
