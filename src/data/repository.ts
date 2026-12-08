/**
 * Data access contract. Two implementations:
 *  - mockRepository (src/data/mockRepository.ts): in-memory, used when Supabase isn't configured.
 *  - supabaseRepository (src/data/supabaseRepository.ts): nearby_pros RPC, RLS, Storage, Realtime.
 * Screens only ever use the TanStack Query hooks in src/data/queries.ts.
 */
import type { LatLng } from '@/lib/geo';

import type {
  Area,
  Booking,
  BookingStatus,
  Category,
  CategoryType,
  ChatMessage,
  ClientContact,
  Conversation,
  LiveLocation,
  MyPro,
  MyVerification,
  NearbyPro,
  NewBooking,
  NewProListing,
  NewVerification,
  OutgoingMessage,
  ProFilters,
  Review,
  VerificationRequest,
  VerificationStatus,
} from './types';

export interface Repository {
  /** True when backed by Supabase (live tracking, real auth, pro mode). */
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

  // ── Pro mode ──
  /** The signed-in user's pro listing, or null. */
  getMyPro(): Promise<MyPro | null>;
  becomePro(input: NewProListing): Promise<string>;
  setAvailability(proId: string, available: boolean): Promise<void>;
  listProBookings(proId: string): Promise<Booking[]>;
  /** New requests and status changes for this pro. @returns unsubscribe */
  subscribeProBookings(proId: string, onChange: (event: 'insert' | 'update') => void): () => void;
  updateBookingStatus(id: string, status: Extract<BookingStatus, 'confirmed' | 'en_route' | 'on_site' | 'cancelled'>): Promise<void>;
  verifySecurityCode(id: string, code: string): Promise<boolean>;
  completeBooking(id: string, finalPrice: number): Promise<void>;
  getClientContact(bookingId: string): Promise<ClientContact | null>;
  /** Pro device position while driving to a job. */
  shareLocation(position: LatLng, heading: number | null, speedKmh: number | null): Promise<void>;
  /** Short-lived URLs for the problem photos attached to a booking. */
  getBookingPhotoUrls(paths: string[]): Promise<string[]>;

  // ── Chat (client ↔ pro, one thread per booking) ──
  /** The signed-in user's id as stored in messages.sender_id. */
  currentUserId(): string | null;
  listConversations(): Promise<Conversation[]>;
  listMessages(bookingId: string): Promise<ChatMessage[]>;
  sendMessage(bookingId: string, message: OutgoingMessage): Promise<ChatMessage>;
  /** Marks the other side's messages as read. */
  markMessagesRead(bookingId: string): Promise<void>;
  /** Short-lived URLs for chat photos, keyed by storage path. */
  getChatPhotoUrls(paths: string[]): Promise<Record<string, string>>;
  /** Any new or read message visible to this user. @returns unsubscribe */
  subscribeMessages(onChange: (bookingId: string) => void): () => void;

  // ── Pro identity verification ──
  getMyVerification(): Promise<MyVerification | null>;
  /** Uploads the three photos to the private bucket, then files the request. */
  submitVerification(proId: string, input: NewVerification): Promise<void>;
  isAdmin(): Promise<boolean>;
  adminListVerifications(status: VerificationStatus): Promise<VerificationRequest[]>;
  adminReviewVerification(id: string, approve: boolean, reason?: string): Promise<void>;
  /** Short-lived URLs for identity documents (owner pro or admin only), keyed by path. */
  getVerificationPhotoUrls(paths: string[]): Promise<Record<string, string>>;

  // ── Reviews written in the app ──
  /** The rating this client gave to a booking, or null. */
  getMyReview(bookingId: string): Promise<number | null>;
  submitReview(bookingId: string, rating: number, body: string, language: string): Promise<void>;

  // ── The signed-in user's own profile ──
  getMyProfile(): Promise<{ firstName: string; lastName: string } | null>;
  updateMyProfile(firstName: string, lastName: string): Promise<void>;
  /** Deletes the account and its files (server side); signs out locally on success. */
  deleteAccount(): Promise<void>;
}
