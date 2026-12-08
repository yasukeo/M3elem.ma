import type { I18nText } from '@/i18n/languages';
import { distanceKm, type LatLng } from '@/lib/geo';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from '@/stores/auth';

import { applyFilters } from './filters';
import type { Repository } from './repository';
import type { Area, Booking, Category, ChatMessage, Conversation, LiveLocation, NearbyPro, ProService, Review, SpokenLanguage, VerificationRequest } from './types';

// ── Row shapes (see supabase/migrations) ─────────────────────────────────────
type ProRow = {
  id: string;
  slug: string;
  first_name: string;
  last_name: string;
  full_name_ar: string;
  category_slug: string;
  area_key: string | null;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  bio: I18nText | null;
  years_experience: number;
  languages: string[];
  verified: boolean;
  is_available: boolean;
  response_minutes: number;
  travel_fee: number;
  jobs_done: number;
  rating_avg: number | string;
  reviews_count: number;
  photos_count: number;
  vehicle_model: string | null;
  vehicle_color: I18nText | null;
  plate_number: string | null;
  plate_letter: string | null;
  plate_region: number | null;
  price_from: number | null;
  distance_km?: number;
};
type ServiceRow = { id: string; pro_id: string; name: I18nText; duration_min: number; duration_max: number; price_from: number; sort: number };
type BookingRow = {
  id: string;
  pro_id: string;
  service_id: string | null;
  status: Booking['status'];
  problem_description: string | null;
  photo_paths: string[];
  address_text: string;
  address_details: string | null;
  lat: number;
  lng: number;
  scheduled_at: string | null;
  price_estimate: number | null;
  travel_fee: number;
  eta_minutes: number | null;
  cancelled_by_pro: boolean;
  final_price: number | null;
  created_at: string;
};
type MessageRow = { id: string; booking_id: string; sender_id: string; body: string | null; image_path: string | null; read_at: string | null; created_at: string };
type ConversationRow = {
  booking_id: string;
  as_pro: boolean;
  pro_id: string;
  pro_first_name: string;
  pro_last_name: string;
  category_slug: string;
  client_first_name: string;
  service_name: I18nText | null;
  status: Booking['status'];
  last_body: string | null;
  last_has_image: boolean;
  last_at: string;
  last_from_me: boolean;
  unread: number;
};
type VerificationRow = {
  id: string;
  pro_id: string;
  first_name: string;
  last_name: string;
  full_name_ar: string;
  category_slug: string;
  area_key: string | null;
  phone: string | null;
  listing_created_at: string;
  cin_number: string;
  id_front_path: string;
  id_back_path: string;
  selfie_path: string;
  status: VerificationRequest['status'];
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
};
type LiveRow = { pro_id: string; lat: number; lng: number; heading: number | null; updated_at: string };

const EMPTY: I18nText = { fr: '', ar: '', en: '', es: '' };
const PRO_COLUMNS =
  'id, slug, first_name, last_name, full_name_ar, category_slug, area_key, lat, lng, bio, years_experience, languages, verified, is_available, response_minutes, travel_fee, jobs_done, rating_avg, reviews_count, photos_count, vehicle_model, vehicle_color, plate_number, plate_letter, plate_region, price_from';
const BOOKING_COLUMNS =
  'id, pro_id, service_id, status, problem_description, photo_paths, address_text, address_details, lat, lng, scheduled_at, price_estimate, travel_fee, eta_minutes, cancelled_by_pro, final_price, created_at';

function toService(s: ServiceRow): ProService {
  return { id: s.id, name: s.name, durationMin: s.duration_min, durationMax: s.duration_max, priceFrom: s.price_from };
}

function toPro(row: ProRow, services: ProService[], origin: LatLng): NearbyPro {
  const location = { latitude: row.latitude ?? row.lat ?? 0, longitude: row.longitude ?? row.lng ?? 0 };
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    fullNameAr: row.full_name_ar,
    categorySlug: row.category_slug,
    areaKey: row.area_key ?? '',
    location,
    rating: Number(row.rating_avg),
    reviewsCount: row.reviews_count,
    yearsExperience: row.years_experience,
    jobsDone: row.jobs_done,
    priceFrom: row.price_from ?? 0,
    travelFee: row.travel_fee,
    verified: row.verified,
    isAvailable: row.is_available,
    responseMinutes: row.response_minutes,
    languages: row.languages as SpokenLanguage[],
    bio: row.bio ?? EMPTY,
    services,
    photosCount: row.photos_count,
    vehicle: {
      model: row.vehicle_model ?? '',
      color: row.vehicle_color ?? EMPTY,
      plate: { number: row.plate_number ?? '', letter: row.plate_letter ?? '', region: row.plate_region ?? 0 },
    },
    phone: '', // private — fetched with getProContact() during a booking
    distanceKm: row.distance_km ?? distanceKm(origin, location),
  };
}

function toBooking(row: BookingRow, code: string | null): Booking {
  return {
    id: row.id,
    proId: row.pro_id,
    serviceId: row.service_id ?? '',
    status: row.status,
    problem: row.problem_description,
    photos: row.photo_paths,
    addressText: row.address_text,
    addressDetails: row.address_details,
    destination: { latitude: row.lat, longitude: row.lng },
    scheduledAt: row.scheduled_at,
    priceEstimate: row.price_estimate,
    travelFee: row.travel_fee,
    etaMinutes: row.eta_minutes,
    securityCode: code,
    cancelledByPro: row.cancelled_by_pro,
    finalPrice: row.final_price,
    createdAt: row.created_at,
  };
}

const MESSAGE_COLUMNS = 'id, booking_id, sender_id, body, image_path, read_at, created_at';

function toMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    bookingId: row.booking_id,
    senderId: row.sender_id,
    body: row.body,
    imagePath: row.image_path,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

function contentType(ext: string): string {
  if (ext === 'png') return 'image/png';
  if (ext === 'heic') return 'image/heic';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

function toLive(row: LiveRow): LiveLocation {
  return { latitude: row.lat, longitude: row.lng, heading: row.heading, updatedAt: row.updated_at };
}

async function servicesFor(proIds: string[]): Promise<Map<string, ProService[]>> {
  const map = new Map<string, ProService[]>();
  if (proIds.length === 0) return map;
  const { data, error } = await requireSupabase()
    .from('pro_services')
    .select('id, pro_id, name, duration_min, duration_max, price_from, sort')
    .in('pro_id', proIds)
    .eq('active', true)
    .order('sort');
  if (error) throw error;
  for (const s of (data ?? []) as ServiceRow[]) {
    const list = map.get(s.pro_id) ?? [];
    list.push(toService(s));
    map.set(s.pro_id, list);
  }
  return map;
}

const extOf = (uri: string) => (/\.(\w+)(?:\?|$)/.exec(uri)?.[1] ?? 'jpg').toLowerCase();

/** Uploads a local image to {bucket}/{folder}/{name}.{ext} and returns the storage path. */
async function uploadImage(bucket: string, folder: string, name: string, uri: string): Promise<string> {
  const ext = extOf(uri);
  const path = `${folder}/${name}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await requireSupabase().storage.from(bucket).upload(path, body, { contentType: contentType(ext) });
  if (error) throw error;
  return path;
}

/** Uploads a picked photo to booking-photos/{uid}/… and returns its storage path. */
function uploadBookingPhoto(uid: string, uri: string, index: number): Promise<string> {
  return uploadImage('booking-photos', uid, `${Date.now().toString(36)}-${index}`, uri);
}

async function signedUrls(bucket: string, paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const { data, error } = await requireSupabase().storage.from(bucket).createSignedUrls(paths, 60 * 60);
  if (error) throw error;
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

export const supabaseRepository: Repository = {
  live: true,

  async listCategories(type) {
    let query = requireSupabase().from('categories').select('slug, type, icon, name, plural, featured_rank').order('sort');
    if (type) query = query.eq('type', type);
    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []).map(
      (c): Category => ({
        slug: c.slug,
        type: c.type,
        icon: c.icon,
        name: c.name,
        plural: c.plural,
        featuredRank: c.featured_rank ?? undefined,
      }),
    );
  },

  async listAreas() {
    const { data, error } = await requireSupabase().from('areas').select('key, name, city');
    if (error) throw error;
    // Area centres aren't needed by the UI (labels only).
    return (data ?? []).map((a): Area => ({ key: a.key, name: a.name, city: a.city, center: { latitude: 0, longitude: 0 } }));
  },

  async listNearbyPros(origin, filters = {}, radiusKm = 30) {
    const { data, error } = await requireSupabase().rpc('nearby_pros', {
      lat: origin.latitude,
      lng: origin.longitude,
      category: filters.categorySlug ?? null,
      radius_km: radiusKm,
    });
    if (error) throw error;
    const rows = (data ?? []) as ProRow[];
    const services = await servicesFor(rows.map((r) => r.id));
    const list = rows.map((r) => toPro(r, services.get(r.id) ?? [], origin));
    // Category is already applied by the RPC (including secondary trades).
    return applyFilters(list, { ...filters, categorySlug: undefined });
  },

  async getPro(id, origin) {
    const { data, error } = await requireSupabase().from('pros_public').select(PRO_COLUMNS).eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const services = await servicesFor([id]);
    return toPro(data as ProRow, services.get(id) ?? [], origin);
  },

  async listReviews(proId) {
    const { data, error } = await requireSupabase()
      .from('reviews')
      .select('id, pro_id, author_display_name, service_id, rating, body, body_i18n, created_at')
      .eq('pro_id', proId)
      .order('created_at', { ascending: false })
      .limit(10);
    if (error) throw error;
    return (data ?? []).map((r): Review => {
      const [first = '', last = ''] = String(r.author_display_name).split(' ');
      const body = String(r.body ?? '');
      return {
        id: r.id,
        proId: r.pro_id,
        authorFirstName: first,
        authorLastInitial: last.replace('.', ''),
        rating: r.rating,
        serviceId: r.service_id ?? '',
        daysAgo: Math.max(0, Math.floor((Date.now() - new Date(r.created_at).getTime()) / 86_400_000)),
        // Real reviews are shown in the language they were written in.
        text: (r.body_i18n as I18nText | null) ?? { fr: body, ar: body, en: body, es: body },
      };
    });
  },

  async listBookings() {
    const { data, error } = await requireSupabase().from('bookings_view').select(BOOKING_COLUMNS).order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return ((data ?? []) as BookingRow[]).map((r) => toBooking(r, null));
  },

  async getBooking(id) {
    const sb = requireSupabase();
    const { data, error } = await sb.from('bookings_view').select(BOOKING_COLUMNS).eq('id', id).maybeSingle();
    if (error) throw error;
    if (!data) return null;
    const { data: code } = await sb.rpc('my_booking_code', { p_booking_id: id });
    return toBooking(data as BookingRow, (code as string | null) ?? null);
  },

  async createBooking(input) {
    const uid = useAuth.getState().userId;
    if (!uid) throw new Error('not_authenticated');
    const photoPaths = await Promise.all(input.photoUris.map((uri, i) => uploadBookingPhoto(uid, uri, i)));
    const { data: id, error } = await requireSupabase().rpc('create_booking', {
      p_pro_id: input.proId,
      p_service_id: input.serviceId,
      p_address_text: input.addressText,
      p_lat: input.destination.latitude,
      p_lng: input.destination.longitude,
      p_address_details: input.addressDetails || null,
      p_problem: input.problem || null,
      p_photo_paths: photoPaths,
      p_scheduled_at: input.scheduledAt,
    });
    if (error) throw error;
    const booking = await this.getBooking(id as string);
    if (!booking) throw new Error('booking_not_found');
    return booking;
  },

  async cancelBooking(id) {
    const { error } = await requireSupabase().rpc('cancel_booking', { p_booking_id: id });
    if (error) throw error;
  },

  async getProContact(bookingId) {
    const { data, error } = await requireSupabase().rpc('booking_pro_contact', { p_booking_id: bookingId });
    if (error) throw error;
    return (data as string | null) ?? null;
  },

  async getLiveLocation(proId) {
    const { data, error } = await requireSupabase()
      .from('pro_live_locations')
      .select('pro_id, lat, lng, heading, updated_at')
      .eq('pro_id', proId)
      .maybeSingle();
    if (error) throw error;
    return data ? toLive(data as LiveRow) : null;
  },

  subscribeLiveLocation(proId, onChange) {
    const sb = requireSupabase();
    const channel = sb
      .channel(`live:${proId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pro_live_locations', filter: `pro_id=eq.${proId}` }, (payload) => {
        const row = payload.new as LiveRow | undefined;
        if (row?.lat !== undefined) onChange(toLive(row));
      })
      .subscribe();
    return () => void sb.removeChannel(channel);
  },

  subscribeBooking(id, onChange) {
    const sb = requireSupabase();
    const channel = sb
      .channel(`booking:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings', filter: `id=eq.${id}` }, () => onChange())
      .subscribe();
    return () => void sb.removeChannel(channel);
  },

  // ── Pro mode ──────────────────────────────────────────────────────────────
  async getMyPro() {
    const uid = useAuth.getState().userId;
    if (!uid) return null;
    const sb = requireSupabase();
    // Which account owns a listing is private: ask the server for ours.
    const { data: ownId, error } = await sb.rpc('my_pro_id');
    if (error) throw error;
    if (!ownId) return null;
    const own = { id: ownId as string };
    const { data, error: e2 } = await sb
      .from('pros_public')
      .select('id, first_name, last_name, category_slug, area_key, is_available, verified, rating_avg, reviews_count, jobs_done, travel_fee')
      .eq('id', own.id)
      .single();
    if (e2) throw e2;
    return {
      id: data.id,
      firstName: data.first_name,
      lastName: data.last_name,
      categorySlug: data.category_slug,
      areaKey: data.area_key ?? '',
      isAvailable: data.is_available,
      verified: data.verified,
      rating: Number(data.rating_avg),
      reviewsCount: data.reviews_count,
      jobsDone: data.jobs_done,
      travelFee: data.travel_fee,
    };
  },

  async becomePro(input) {
    const { data, error } = await requireSupabase().rpc('become_pro', {
      p_first_name: input.firstName,
      p_last_name: input.lastName,
      p_category_slug: input.categorySlug,
      p_area_key: input.areaKey,
      p_years_experience: input.yearsExperience,
      p_languages: input.languages,
      p_travel_fee: input.travelFee,
      p_services: input.services.map((s) => ({
        name: s.name,
        duration_min: s.durationMin,
        duration_max: s.durationMax,
        price_from: s.priceFrom,
      })),
      p_full_name_ar: input.fullNameAr || null,
      p_bio: input.bio || null,
    });
    if (error) throw error;
    return data as string;
  },

  async setAvailability(proId, available) {
    const { error } = await requireSupabase().from('pros').update({ is_available: available }).eq('id', proId);
    if (error) throw error;
  },

  async listProBookings(proId) {
    const { data, error } = await requireSupabase()
      .from('bookings_view')
      .select(BOOKING_COLUMNS)
      .eq('pro_id', proId)
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    // Pros never get the security code: the client gives it to them on site.
    return ((data ?? []) as BookingRow[]).map((r) => toBooking(r, null));
  },

  subscribeProBookings(proId, onChange) {
    const sb = requireSupabase();
    const channel = sb
      .channel(`pro-bookings:${proId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bookings', filter: `pro_id=eq.${proId}` }, () => onChange('insert'))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings', filter: `pro_id=eq.${proId}` }, () => onChange('update'))
      .subscribe();
    return () => void sb.removeChannel(channel);
  },

  async updateBookingStatus(id, status) {
    const { error } = await requireSupabase().rpc('update_booking_status', { p_booking_id: id, p_status: status });
    if (error) throw error;
  },

  async verifySecurityCode(id, code) {
    const { data, error } = await requireSupabase().rpc('verify_security_code', { p_booking_id: id, p_code: code });
    if (error) throw error;
    return data === true;
  },

  async completeBooking(id, finalPrice) {
    const { error } = await requireSupabase().rpc('complete_booking', { p_booking_id: id, p_final_price: finalPrice });
    if (error) throw error;
  },

  async getClientContact(bookingId) {
    const { data, error } = await requireSupabase().rpc('booking_client_contact', { p_booking_id: bookingId });
    if (error) throw error;
    const row = (data as { first_name: string; phone: string | null }[] | null)?.[0];
    return row ? { firstName: row.first_name, phone: row.phone } : null;
  },

  async shareLocation(position, heading, speedKmh) {
    const { error } = await requireSupabase().rpc('upsert_live_location', {
      p_lat: position.latitude,
      p_lng: position.longitude,
      p_heading: heading,
      p_speed_kmh: speedKmh,
    });
    if (error) throw error;
  },

  async getBookingPhotoUrls(paths) {
    if (paths.length === 0) return [];
    const { data, error } = await requireSupabase().storage.from('booking-photos').createSignedUrls(paths, 60 * 60);
    if (error) throw error;
    return (data ?? []).map((d) => d.signedUrl).filter((u): u is string => !!u);
  },

  // ── Chat ──────────────────────────────────────────────────────────────────
  currentUserId() {
    return useAuth.getState().userId;
  },

  async listConversations() {
    const { data, error } = await requireSupabase().rpc('my_conversations');
    if (error) throw error;
    return ((data ?? []) as ConversationRow[]).map(
      (r): Conversation => ({
        bookingId: r.booking_id,
        asPro: r.as_pro,
        proId: r.pro_id,
        proFirstName: r.pro_first_name,
        proLastName: r.pro_last_name,
        categorySlug: r.category_slug,
        clientFirstName: r.client_first_name,
        serviceName: r.service_name,
        status: r.status,
        lastBody: r.last_body,
        lastHasImage: r.last_has_image,
        lastAt: r.last_at,
        lastFromMe: r.last_from_me,
        unread: r.unread,
      }),
    );
  },

  async listMessages(bookingId) {
    const { data, error } = await requireSupabase()
      .from('messages')
      .select(MESSAGE_COLUMNS)
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw error;
    return ((data ?? []) as MessageRow[]).map(toMessage);
  },

  async sendMessage(bookingId, message) {
    const uid = useAuth.getState().userId;
    if (!uid) throw new Error('not_authenticated');
    const sb = requireSupabase();
    let imagePath: string | null = null;
    if (message.imageUri) {
      imagePath = await uploadImage('chat-photos', bookingId, `${uid}-${Date.now().toString(36)}`, message.imageUri);
    }
    const text = message.body?.trim() || null;
    const { data, error } = await sb
      .from('messages')
      .insert({ booking_id: bookingId, sender_id: uid, body: text, image_path: imagePath })
      .select(MESSAGE_COLUMNS)
      .single();
    if (error) throw error;
    return toMessage(data as MessageRow);
  },

  async markMessagesRead(bookingId) {
    const { error } = await requireSupabase().rpc('mark_messages_read', { p_booking_id: bookingId });
    if (error) throw error;
  },

  getChatPhotoUrls(paths) {
    return signedUrls('chat-photos', paths);
  },

  subscribeMessages(onChange) {
    const sb = requireSupabase();
    // Postgres Changes respect RLS: only threads this user takes part in arrive here.
    const channel = sb
      .channel(`messages:${useAuth.getState().userId ?? 'anon'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        const row = (payload.new ?? payload.old) as Partial<MessageRow> | undefined;
        if (row?.booking_id) onChange(row.booking_id);
      })
      .subscribe();
    return () => void sb.removeChannel(channel);
  },

  // ── Pro identity verification ─────────────────────────────────────────────
  async getMyVerification() {
    const { data, error } = await requireSupabase().rpc('my_verification');
    if (error) throw error;
    const row = (data as { status: VerificationRequest['status']; submitted_at: string; reviewed_at: string | null; rejection_reason: string | null }[] | null)?.[0];
    return row ? { status: row.status, submittedAt: row.submitted_at, reviewedAt: row.reviewed_at, rejectionReason: row.rejection_reason } : null;
  },

  async submitVerification(proId, input) {
    const stamp = Date.now().toString(36);
    // Files are never overwritten: each request keeps its own set as evidence.
    const [front, back, selfie] = await Promise.all([
      uploadImage('pro-verification', proId, `${stamp}-front`, input.frontUri),
      uploadImage('pro-verification', proId, `${stamp}-back`, input.backUri),
      uploadImage('pro-verification', proId, `${stamp}-selfie`, input.selfieUri),
    ]);
    const { error } = await requireSupabase().rpc('submit_pro_verification', { p_cin: input.cin, p_front: front, p_back: back, p_selfie: selfie });
    if (error) throw error;
  },

  async isAdmin() {
    if (!useAuth.getState().userId) return false;
    const { data, error } = await requireSupabase().rpc('is_admin');
    if (error) throw error;
    return data === true;
  },

  async adminListVerifications(status) {
    const { data, error } = await requireSupabase().rpc('admin_list_verifications', { p_status: status });
    if (error) throw error;
    return ((data ?? []) as VerificationRow[]).map(
      (r): VerificationRequest => ({
        id: r.id,
        proId: r.pro_id,
        firstName: r.first_name,
        lastName: r.last_name,
        fullNameAr: r.full_name_ar,
        categorySlug: r.category_slug,
        areaKey: r.area_key ?? '',
        phone: r.phone,
        listingCreatedAt: r.listing_created_at,
        cinNumber: r.cin_number,
        frontPath: r.id_front_path,
        backPath: r.id_back_path,
        selfiePath: r.selfie_path,
        status: r.status,
        submittedAt: r.submitted_at,
        reviewedAt: r.reviewed_at,
        rejectionReason: r.rejection_reason,
      }),
    );
  },

  async adminReviewVerification(id, approve, reason) {
    const { error } = await requireSupabase().rpc('admin_review_verification', { p_id: id, p_approve: approve, p_reason: reason ?? null });
    if (error) throw error;
  },

  getVerificationPhotoUrls(paths) {
    return signedUrls('pro-verification', paths);
  },

  // ── Reviews ───────────────────────────────────────────────────────────────
  async getMyReview(bookingId) {
    const { data, error } = await requireSupabase().rpc('my_booking_review', { p_booking_id: bookingId });
    if (error) throw error;
    return typeof data === 'number' ? data : null;
  },

  async submitReview(bookingId, rating, body, language) {
    const { error } = await requireSupabase().rpc('submit_review', {
      p_booking_id: bookingId,
      p_rating: rating,
      p_body: body.trim() || null,
      p_language: language,
    });
    if (error) throw error;
  },

  // ── Own profile ───────────────────────────────────────────────────────────
  async getMyProfile() {
    const uid = useAuth.getState().userId;
    if (!uid) return null;
    const { data, error } = await requireSupabase().from('profiles').select('first_name, last_name').eq('id', uid).maybeSingle();
    if (error) throw error;
    return data ? { firstName: data.first_name ?? '', lastName: data.last_name ?? '' } : null;
  },

  async updateMyProfile(firstName, lastName) {
    const uid = useAuth.getState().userId;
    if (!uid) throw new Error('not_authenticated');
    const { error } = await requireSupabase()
      .from('profiles')
      .update({ first_name: firstName.trim().slice(0, 40) || null, last_name: lastName.trim().slice(0, 40) || null })
      .eq('id', uid);
    if (error) throw error;
  },

  async deleteAccount() {
    const sb = requireSupabase();
    const { error } = await sb.functions.invoke('delete-account', { method: 'POST' });
    if (error) {
      // FunctionsHttpError carries the JSON body: surface its code ('active_jobs', …).
      const body = await (error as { context?: Response }).context?.json?.().catch(() => null);
      throw new Error((body as { error?: string } | null)?.error ?? 'delete_failed');
    }
    // The user no longer exists: drop the local session.
    await sb.auth.signOut({ scope: 'local' });
  },
};
