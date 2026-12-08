import { i18n } from '@/i18n';
import { distanceKm } from '@/lib/geo';
import { useAuth } from '@/stores/auth';

import { applyFilters } from './filters';
import { areas } from './mock/areas';
import { categories } from './mock/categories';
import { pros } from './mock/pros';
import { reviewsFor } from './mock/reviews';
import type { Repository } from './repository';
import type { Booking, ChatMessage, Conversation, NearbyPro } from './types';

const bookings: Booking[] = [];
const messages: ChatMessage[] = [];
const messageListeners = new Set<(bookingId: string) => void>();
const MOCK_PRO_SENDER = 'mock-pro';
const me = () => useAuth.getState().userId ?? 'mock-me';
const emitMessage = (bookingId: string) => messageListeners.forEach((fn) => fn(bookingId));
const myRatings = new Map<string, number>();
let myProfile = { firstName: '', lastName: '' };
const ONGOING = new Set<Booking['status']>(['pending', 'confirmed', 'en_route', 'on_site']);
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

  // ── Chat: in memory; the pro answers the first message so the demo feels alive ──
  currentUserId() {
    return me();
  },
  async listConversations() {
    const list = bookings
      .map((b): Conversation | null => {
        const pro = pros.find((p) => p.id === b.proId);
        const thread = messages.filter((m) => m.bookingId === b.id);
        const last = thread[thread.length - 1];
        if (!pro || (!last && !ONGOING.has(b.status))) return null;
        return {
          bookingId: b.id,
          asPro: false,
          proId: pro.id,
          proFirstName: pro.firstName,
          proLastName: pro.lastName,
          categorySlug: pro.categorySlug,
          clientFirstName: '',
          serviceName: pro.services.find((s) => s.id === b.serviceId)?.name ?? null,
          status: b.status,
          lastBody: last?.body ?? null,
          lastHasImage: !!last?.imagePath,
          lastAt: last?.createdAt ?? b.createdAt,
          lastFromMe: last?.senderId === me(),
          unread: thread.filter((m) => m.senderId !== me() && !m.readAt).length,
        };
      })
      .filter((c): c is Conversation => !!c);
    return tick(list.sort((a, b) => b.lastAt.localeCompare(a.lastAt)));
  },
  async listMessages(bookingId) {
    return tick(messages.filter((m) => m.bookingId === bookingId).reverse());
  },
  async sendMessage(bookingId, message) {
    const sent: ChatMessage = {
      id: `msg_${Date.now().toString(36)}`,
      bookingId,
      senderId: me(),
      body: message.body?.trim() || null,
      imagePath: message.imageUri ?? null,
      readAt: null,
      createdAt: new Date().toISOString(),
    };
    const first = !messages.some((m) => m.bookingId === bookingId);
    messages.push(sent);
    if (first) {
      setTimeout(() => {
        sent.readAt = new Date().toISOString();
        messages.push({
          id: `msg_${Date.now().toString(36)}_r`,
          bookingId,
          senderId: MOCK_PRO_SENDER,
          body: i18n.t('chat.mockReply'),
          imagePath: null,
          readAt: null,
          createdAt: new Date().toISOString(),
        });
        emitMessage(bookingId);
      }, 2500);
    }
    return tick(sent);
  },
  async markMessagesRead(bookingId) {
    const now = new Date().toISOString();
    for (const m of messages) if (m.bookingId === bookingId && m.senderId !== me() && !m.readAt) m.readAt = now;
    return tick(undefined);
  },
  async getChatPhotoUrls(paths) {
    // Mock photos stay as local file URIs.
    return Object.fromEntries(paths.map((p) => [p, p]));
  },
  subscribeMessages(onChange) {
    messageListeners.add(onChange);
    return () => void messageListeners.delete(onChange);
  },

  // Verification needs accounts, storage and an admin: Supabase only.
  async getMyVerification() {
    return null;
  },
  async submitVerification() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async isAdmin() {
    return false;
  },
  async adminListVerifications() {
    return [];
  },
  async adminReviewVerification() {
    throw new Error(PRO_MODE_UNAVAILABLE);
  },
  async getVerificationPhotoUrls() {
    return {};
  },

  async getMyReview(bookingId) {
    return tick(myRatings.get(bookingId) ?? null);
  },
  async submitReview(bookingId, rating) {
    myRatings.set(bookingId, rating);
    return tick(undefined);
  },

  async getMyProfile() {
    return tick(myProfile);
  },
  async updateMyProfile(firstName, lastName) {
    myProfile = { firstName: firstName.trim(), lastName: lastName.trim() };
    return tick(undefined);
  },

  async deleteAccount() {
    bookings.length = 0;
    messages.length = 0;
    myRatings.clear();
    myProfile = { firstName: '', lastName: '' };
    return tick(undefined);
  },
};
