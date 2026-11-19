import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserLocation } from '@/stores/location';

import { repo } from './repository';
import type { CategoryType, ProFilters } from './types';

export const qk = {
  categories: (type?: CategoryType) => ['categories', type ?? 'all'] as const,
  areas: ['areas'] as const,
  nearby: (filters: ProFilters, lat: number, lng: number) => ['pros', 'nearby', filters, lat, lng] as const,
  pro: (id: string) => ['pros', 'detail', id] as const,
  reviews: (proId: string) => ['reviews', proId] as const,
  bookings: ['bookings'] as const,
  booking: (id: string) => ['bookings', id] as const,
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
  return useQuery({ queryKey: qk.bookings, queryFn: () => repo.listBookings() });
}

export function useBooking(id: string | undefined) {
  return useQuery({ queryKey: qk.booking(id ?? ''), queryFn: () => repo.getBooking(id ?? ''), enabled: !!id });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  const { coords } = useUserLocation();
  return useMutation({
    mutationFn: (input: { proId: string; serviceId: string }) => repo.createBooking({ ...input, destination: coords }),
    onSuccess: (booking) => {
      qc.setQueryData(qk.booking(booking.id), booking);
      void qc.invalidateQueries({ queryKey: qk.bookings });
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
