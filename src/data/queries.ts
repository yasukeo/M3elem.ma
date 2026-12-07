import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useAuth } from '@/stores/auth';
import { useUserLocation } from '@/stores/location';

import { repo } from './repo';
import type { CategoryType, MyPro, NewBooking, NewProListing, ProFilters } from './types';

export const qk = {
  categories: (type?: CategoryType) => ['categories', type ?? 'all'] as const,
  areas: ['areas'] as const,
  nearby: (filters: ProFilters, lat: number, lng: number) => ['pros', 'nearby', filters, lat, lng] as const,
  pro: (id: string) => ['pros', 'detail', id] as const,
  reviews: (proId: string) => ['reviews', proId] as const,
  bookings: (userId: string | null) => ['bookings', 'list', userId] as const,
  booking: (id: string) => ['bookings', 'detail', id] as const,
};

export function useCategories(type?: CategoryType) {
  return useQuery({ queryKey: qk.categories(type), queryFn: () => repo.listCategories(type), staleTime: Infinity });
}

export function useAreas() {
  return useQuery({ queryKey: qk.areas, queryFn: () => repo.listAreas(), staleTime: Infinity });
}

export function useNearbyPros(filters: ProFilters = {}) {
  const { coords } = useUserLocation();
  return useQuery({
    queryKey: qk.nearby(filters, coords.latitude, coords.longitude),
    queryFn: () => repo.listNearbyPros(coords, filters),
    placeholderData: keepPreviousData,
  });
}

export function usePro(id: string | undefined) {
  const { coords } = useUserLocation();
  return useQuery({
    queryKey: qk.pro(id ?? ''),
    queryFn: () => repo.getPro(id ?? '', coords),
    enabled: !!id,
  });
}

export function useProReviews(proId: string | undefined) {
  return useQuery({ queryKey: qk.reviews(proId ?? ''), queryFn: () => repo.listReviews(proId ?? ''), enabled: !!proId });
}

export function useBookings() {
  const userId = useAuth((s) => s.userId);
  return useQuery({
    queryKey: qk.bookings(userId),
    queryFn: () => repo.listBookings(),
    // With Supabase, bookings belong to the signed-in user.
    enabled: !repo.live || !!userId,
  });
}

export function useBooking(id: string | undefined) {
  return useQuery({ queryKey: qk.booking(id ?? ''), queryFn: () => repo.getBooking(id ?? ''), enabled: !!id });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewBooking) => repo.createBooking(input),
    onSuccess: (booking) => {
      qc.setQueryData(qk.booking(booking.id), booking);
      void qc.invalidateQueries({ queryKey: ['bookings', 'list'] });
    },
  });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repo.cancelBooking(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['bookings'] }),
  });
}


// ── Pro mode ────────────────────────────────────────────────────────────────

export const proKeys = {
  myPro: (userId: string | null) => ['pro', 'me', userId] as const,
  bookings: (proId: string) => ['pro', 'bookings', proId] as const,
  contact: (bookingId: string) => ['pro', 'contact', bookingId] as const,
  photos: (paths: string[]) => ['booking-photos', ...paths] as const,
};

/** The signed-in user's pro listing (null when they aren't a pro). */
export function useMyPro() {
  const userId = useAuth((s) => s.userId);
  return useQuery({
    queryKey: proKeys.myPro(userId),
    queryFn: () => repo.getMyPro(),
    enabled: repo.live && !!userId,
  });
}

export function useBecomePro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewProListing) => repo.becomePro(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['pro', 'me'] });
      void qc.invalidateQueries({ queryKey: ['pros'] });
    },
  });
}

export function useSetAvailability() {
  const qc = useQueryClient();
  const userId = useAuth((s) => s.userId);
  return useMutation({
    mutationFn: ({ proId, available }: { proId: string; available: boolean }) => repo.setAvailability(proId, available),
    // Flip the switch immediately; roll back if the server refuses.
    onMutate: async ({ available }) => {
      const key = proKeys.myPro(userId);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<MyPro | null>(key);
      if (previous) qc.setQueryData<MyPro>(key, { ...previous, isAvailable: available });
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(proKeys.myPro(userId), ctx.previous);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['pros'] }),
  });
}

export function useProBookings(proId: string | undefined) {
  return useQuery({
    queryKey: proKeys.bookings(proId ?? ''),
    queryFn: () => repo.listProBookings(proId ?? ''),
    enabled: !!proId,
  });
}

/** Keeps a pro's job list live; calls onNewRequest when a client books them. */
export function useProBookingsRealtime(proId: string | undefined, onNewRequest: () => void) {
  const qc = useQueryClient();
  const callback = useRef(onNewRequest);
  useEffect(() => {
    callback.current = onNewRequest;
  }, [onNewRequest]);
  useEffect(() => {
    if (!proId || !repo.live) return;
    return repo.subscribeProBookings(proId, (event) => {
      void qc.invalidateQueries({ queryKey: proKeys.bookings(proId) });
      void qc.invalidateQueries({ queryKey: ['bookings', 'detail'] });
      if (event === 'insert') callback.current();
    });
  }, [proId, qc]);
}

type JobAction =
  | { kind: 'status'; status: 'confirmed' | 'en_route' | 'on_site' | 'cancelled' }
  | { kind: 'verify'; code: string }
  | { kind: 'complete'; finalPrice: number };

/** Every pro-side step of a job. 'verify' resolves to whether the code was right. */
export function useJobAction(bookingId: string, proId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (action: JobAction): Promise<boolean> => {
      if (action.kind === 'status') await repo.updateBookingStatus(bookingId, action.status);
      if (action.kind === 'verify') return repo.verifySecurityCode(bookingId, action.code);
      if (action.kind === 'complete') await repo.completeBooking(bookingId, action.finalPrice);
      return true;
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: qk.booking(bookingId) });
      if (proId) void qc.invalidateQueries({ queryKey: proKeys.bookings(proId) });
      void qc.invalidateQueries({ queryKey: ['pro', 'me'] });
    },
  });
}

export function useClientContact(bookingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: proKeys.contact(bookingId ?? ''),
    queryFn: () => repo.getClientContact(bookingId ?? ''),
    enabled: !!bookingId && enabled,
  });
}

export function useBookingPhotos(paths: string[]) {
  return useQuery({
    queryKey: proKeys.photos(paths),
    queryFn: () => repo.getBookingPhotoUrls(paths),
    enabled: paths.length > 0,
    staleTime: 50 * 60_000, // signed URLs last an hour
  });
}

export const isLiveBackend = repo.live;
export { repo };
