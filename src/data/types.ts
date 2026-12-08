/**
 * Domain types. They mirror the Supabase schema planned for phase 2, so swapping
 * the mock repository for the real one doesn't touch any screen.
 */
import type { I18nText } from '@/i18n/languages';
import type { LatLng } from '@/lib/geo';

export type CategoryType = 'service' | 'shop';

/** Icon keys map to lucide icons in components/CategoryIcon. */
export type CategoryIconKey =
  | 'plumber'
  | 'electrician'
  | 'mechanic'
  | 'architect'
  | 'painter'
  | 'carpenter'
  | 'locksmith'
  | 'cleaner'
  | 'ac'
  | 'mason'
  | 'gardener'
  | 'mover'
  | 'welder'
  | 'hardware'
  | 'autoParts'
  | 'materials'
  | 'lighting'
  | 'furniture'
  | 'paintShop'
  | 'sanitary'
  | 'electricalSupply';

export type Category = {
  slug: string;
  type: CategoryType;
  icon: CategoryIconKey;
  /** Singular trade name: "Plombier". */
  name: I18nText;
  /** Plural used in titles: "Plombiers près de vous". */
  plural: I18nText;
  /** Featured on Home's 4-column grid, in this order. */
  featuredRank?: number;
};

export type Area = {
  key: string;
  name: I18nText;
  city: I18nText;
  center: LatLng;
};

export type SpokenLanguage = 'darija' | 'tamazight' | 'ar' | 'fr' | 'en' | 'es';

export type ProService = {
  id: string;
  name: I18nText;
  durationMin: number;
  durationMax: number;
  priceFrom: number;
};

export type Vehicle = {
  model: string;
  color: I18nText;
  /** Moroccan plate: number | Arabic letter | region code, e.g. 12345 | أ | 6 */
  plate: { number: string; letter: string; region: number };
};

export type Pro = {
  id: string;
  firstName: string;
  lastName: string;
  /** Name in Arabic script, shown when the UI is in Arabic. */
  fullNameAr: string;
  categorySlug: string;
  areaKey: string;
  location: LatLng;
  rating: number;
  reviewsCount: number;
  yearsExperience: number;
  jobsDone: number;
  priceFrom: number;
  travelFee: number;
  verified: boolean;
  isAvailable: boolean;
  responseMinutes: number;
  languages: SpokenLanguage[];
  bio: I18nText;
  services: ProService[];
  photosCount: number;
  vehicle: Vehicle;
  phone: string;
};

/** Pro enriched with distance from the user (what nearby_pros() will return). */
export type NearbyPro = Pro & { distanceKm: number };

export type Review = {
  id: string;
  proId: string;
  authorFirstName: string;
  authorLastInitial: string;
  rating: number;
  serviceId: string;
  daysAgo: number;
  text: I18nText;
};

export type BookingStatus = 'pending' | 'confirmed' | 'en_route' | 'on_site' | 'completed' | 'cancelled';

export type Booking = {
  id: string;
  proId: string;
  serviceId: string;
  status: BookingStatus;
  problem: string | null;
  /** Local URIs (mock) or storage paths (Supabase). */
  photos: string[];
  addressText: string;
  addressDetails: string | null;
  destination: LatLng;
  /** ISO date, or null for "as soon as possible". */
  scheduledAt: string | null;
  priceEstimate: number | null;
  travelFee: number;
  /** Initial estimate; live ETA comes from the route during tracking. */
  etaMinutes: number | null;
  /** Null when the code isn't readable (e.g. not the booking's client). */
  securityCode: string | null;
  /** Declined or cancelled by the pro rather than the client. */
  cancelledByPro: boolean;
  /** Price agreed on site, set when the pro completes the job. */
  finalPrice: number | null;
  createdAt: string;
};

/** Signed-in user's own pro listing (pro mode). */
export type MyPro = {
  id: string;
  firstName: string;
  lastName: string;
  categorySlug: string;
  areaKey: string;
  isAvailable: boolean;
  verified: boolean;
  rating: number;
  reviewsCount: number;
  jobsDone: number;
  travelFee: number;
};

export type NewProListing = {
  firstName: string;
  lastName: string;
  fullNameAr: string;
  categorySlug: string;
  areaKey: string;
  yearsExperience: number;
  languages: SpokenLanguage[];
  travelFee: number;
  bio: string;
  services: { name: I18nText; durationMin: number; durationMax: number; priceFrom: number }[];
};

/** What a pro needs to reach the client during a job. */
export type ClientContact = { firstName: string; phone: string | null };

export type NewBooking = {
  proId: string;
  serviceId: string;
  problem: string;
  photoUris: string[];
  addressText: string;
  addressDetails: string;
  destination: LatLng;
  scheduledAt: string | null;
};

/** Where a pro is right now (Supabase Realtime in phase 2, simulated with mocks). */
export type LiveLocation = LatLng & { heading: number | null; updatedAt: string };

export type ProSort = 'distance' | 'rating' | 'price';

export type ProFilters = {
  categorySlug?: string;
  availableNow?: boolean;
  verifiedOnly?: boolean;
  minRating?: number;
  sort?: ProSort;
  query?: string;
};

// ── Chat ────────────────────────────────────────────────────────────────────

/** One message in the chat attached to a booking. */
export type ChatMessage = {
  id: string;
  bookingId: string;
  senderId: string;
  body: string | null;
  /** Storage path in chat-photos (or a local URI while sending / in mock mode). */
  imagePath: string | null;
  readAt: string | null;
  createdAt: string;
  /** Local only: optimistic message waiting for the server. */
  pending?: boolean;
  /** Local only: the send failed; tap to retry. */
  failed?: boolean;
  /** Local only: the picked photo, shown until the signed URL is ready. */
  localImageUri?: string;
};

/** A row of the inbox: one booking and its latest message. */
export type Conversation = {
  bookingId: string;
  /** True when the signed-in user is the pro on this booking. */
  asPro: boolean;
  proId: string;
  proFirstName: string;
  proLastName: string;
  categorySlug: string;
  /** Empty when the client never set a first name. */
  clientFirstName: string;
  serviceName: I18nText | null;
  status: BookingStatus;
  lastBody: string | null;
  lastHasImage: boolean;
  lastAt: string;
  lastFromMe: boolean;
  unread: number;
};

export type OutgoingMessage = { body?: string; imageUri?: string };

// ── Pro identity verification ───────────────────────────────────────────────

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

/** The signed-in pro's latest request. */
export type MyVerification = {
  status: VerificationStatus;
  submittedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
};

export type NewVerification = { cin: string; frontUri: string; backUri: string; selfieUri: string };

/** A request as an admin reviews it. */
export type VerificationRequest = {
  id: string;
  proId: string;
  firstName: string;
  lastName: string;
  fullNameAr: string;
  categorySlug: string;
  areaKey: string;
  phone: string | null;
  listingCreatedAt: string;
  cinNumber: string;
  frontPath: string;
  backPath: string;
  selfiePath: string;
  status: VerificationStatus;
  submittedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
};
