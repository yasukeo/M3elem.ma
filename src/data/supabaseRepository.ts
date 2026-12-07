import type { I18nText } from '@/i18n/languages';
import { distanceKm, type LatLng } from '@/lib/geo';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from '@/stores/auth';

import { applyFilters } from './filters';
import type { Repository } from './repository';
import type { Area, Booking, Category, LiveLocation, NearbyPro, ProService, Review, SpokenLanguage } from './types';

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
  created_at: string;
};
type LiveRow = { pro_id: string; lat: number; lng: number; heading: number | null; updated_at: string };

const EMPTY: I18nText = { fr: '', ar: '', en: '', es: '' };
const PRO_COLUMNS =
  'id, slug, first_name, last_name, full_name_ar, category_slug, area_key, lat, lng, bio, years_experience, languages, verified, is_available, response_minutes, travel_fee, jobs_done, rating_avg, reviews_count, photos_count, vehicle_model, vehicle_color, plate_number, plate_letter, plate_region, price_from';
const BOOKING_COLUMNS =
  'id, pro_id, service_id, status, problem_description, photo_paths, address_text, address_details, lat, lng, scheduled_at, price_estimate, travel_fee, eta_minutes, created_at';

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
    createdAt: row.created_at,
  };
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

/** Uploads a picked photo to booking-photos/{uid}/… and returns its storage path. */
async function uploadBookingPhoto(uid: string, uri: string, index: number): Promise<string> {
  const ext = (/\.(\w+)(?:\?|$)/.exec(uri)?.[1] ?? 'jpg').toLowerCase();
  const path = `${uid}/${Date.now().toString(36)}-${index}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await requireSupabase()
    .storage.from('booking-photos')
    .upload(path, body, { contentType: ext === 'png' ? 'image/png' : ext === 'heic' ? 'image/heic' : 'image/jpeg' });
  if (error) throw error;
  return path;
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
};
