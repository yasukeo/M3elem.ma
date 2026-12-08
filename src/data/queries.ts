import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useAuth } from '@/stores/auth';
import { useUserLocation } from '@/stores/location';

import { repo } from './repo';
import type { CategoryType, ChatMessage, Conversation, MyPro, NewBooking, NewProListing, NewVerification, OutgoingMessage, ProFilters, VerificationStatus } from './types';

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

// ── Chat ────────────────────────────────────────────────────────────────────

export const chatKeys = {
  inbox: (userId: string | null) => ['chat', 'inbox', userId] as const,
  messages: (bookingId: string) => ['chat', 'messages', bookingId] as const,
  photos: (paths: string[]) => ['chat', 'photos', ...paths] as const,
};

/** Inbox rows for the signed-in user (both sides: as client and as pro). */
export function useConversations() {
  const userId = useAuth((s) => s.userId);
  return useQuery({
    queryKey: chatKeys.inbox(userId),
    queryFn: () => repo.listConversations(),
    enabled: !repo.live || !!userId,
  });
}

/** Unread messages, for the tab badge of one side. */
export function useUnreadCount(asPro: boolean): number {
  const { data = [] } = useConversations();
  return data.reduce((n, c) => (c.asPro === asPro ? n + c.unread : n), 0);
}

/** Newest first (the chat list is inverted). */
export function useMessages(bookingId: string | undefined) {
  return useQuery({
    queryKey: chatKeys.messages(bookingId ?? ''),
    queryFn: () => repo.listMessages(bookingId ?? ''),
    enabled: !!bookingId,
    staleTime: 0,
  });
}

/** Sends with an optimistic bubble; a failed message stays in the list, marked failed. */
export function useSendMessage(bookingId: string) {
  const qc = useQueryClient();
  const key = chatKeys.messages(bookingId);
  return useMutation({
    mutationFn: ({ message }: { message: OutgoingMessage; localId: string }) => repo.sendMessage(bookingId, message),
    onMutate: async ({ message, localId }) => {
      await qc.cancelQueries({ queryKey: key });
      const draft: ChatMessage = {
        id: localId,
        bookingId,
        senderId: repo.currentUserId() ?? '',
        body: message.body?.trim() || null,
        imagePath: message.imageUri ?? null,
        readAt: null,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      qc.setQueryData<ChatMessage[]>(key, (old = []) => [draft, ...old.filter((m) => m.id !== localId)]);
    },
    onSuccess: (sent, { localId, message }) => {
      // Keep the local image URI so the photo doesn't flash while the signed URL loads.
      const shown = message.imageUri ? { ...sent, localImageUri: message.imageUri } : sent;
      qc.setQueryData<ChatMessage[]>(key, (old = []) => {
        const rest = old.filter((m) => m.id !== localId && m.id !== sent.id);
        return [shown, ...rest];
      });
    },
    onError: (_e, { localId }) => {
      qc.setQueryData<ChatMessage[]>(key, (old = []) => old.map((m) => (m.id === localId ? { ...m, pending: false, failed: true } : m)));
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['chat', 'inbox'] }),
  });
}

/** Marks the other side's messages read when the thread is open and has unread ones. */
export function useMarkRead(bookingId: string | undefined, messages: ChatMessage[] | undefined) {
  const qc = useQueryClient();
  const me = repo.currentUserId();
  const hasUnread = !!messages?.some((m) => m.senderId !== me && !m.readAt && !m.pending);
  useEffect(() => {
    if (!bookingId || !hasUnread) return;
    void repo
      .markMessagesRead(bookingId)
      .then(() => {
        void qc.invalidateQueries({ queryKey: chatKeys.messages(bookingId) });
        void qc.invalidateQueries({ queryKey: ['chat', 'inbox'] });
      })
      .catch(() => undefined);
  }, [bookingId, hasUnread, qc]);
}

export function useChatPhotoUrls(paths: string[]) {
  return useQuery({
    queryKey: chatKeys.photos(paths),
    queryFn: () => repo.getChatPhotoUrls(paths),
    enabled: paths.length > 0,
    staleTime: 50 * 60_000,
  });
}

/** One app-wide subscription: refreshes the inbox and the open thread on any message event. */
export function useChatRealtime() {
  const qc = useQueryClient();
  const userId = useAuth((s) => s.userId);
  useEffect(() => {
    if (repo.live && !userId) return;
    return repo.subscribeMessages((bookingId) => {
      void qc.invalidateQueries({ queryKey: chatKeys.messages(bookingId) });
      void qc.invalidateQueries({ queryKey: ['chat', 'inbox'] });
    });
  }, [qc, userId]);
}

// ── Pro identity verification ───────────────────────────────────────────────

export const verifyKeys = {
  mine: (userId: string | null) => ['verification', 'mine', userId] as const,
  admin: ['verification', 'admin'] as const,
  list: (status: VerificationStatus) => ['verification', 'admin', 'list', status] as const,
  isAdmin: (userId: string | null) => ['verification', 'is-admin', userId] as const,
  photos: (paths: string[]) => ['verification', 'photos', ...paths] as const,
};

export function useMyVerification(enabled = true) {
  const userId = useAuth((s) => s.userId);
  return useQuery({
    queryKey: verifyKeys.mine(userId),
    queryFn: () => repo.getMyVerification(),
    enabled: repo.live && !!userId && enabled,
  });
}

export function useSubmitVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ proId, input }: { proId: string; input: NewVerification }) => repo.submitVerification(proId, input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['verification', 'mine'] }),
  });
}

export function useIsAdmin() {
  const userId = useAuth((s) => s.userId);
  const { data = false } = useQuery({
    queryKey: verifyKeys.isAdmin(userId),
    queryFn: () => repo.isAdmin(),
    enabled: repo.live && !!userId,
    staleTime: 5 * 60_000,
  });
  return data;
}

export function useVerificationRequests(status: VerificationStatus) {
  return useQuery({ queryKey: verifyKeys.list(status), queryFn: () => repo.adminListVerifications(status), enabled: repo.live });
}

export function useReviewVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, approve, reason }: { id: string; approve: boolean; reason?: string }) => repo.adminReviewVerification(id, approve, reason),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: verifyKeys.admin });
      void qc.invalidateQueries({ queryKey: ['pros'] });
    },
  });
}

export function useVerificationPhotoUrls(paths: string[]) {
  return useQuery({
    queryKey: verifyKeys.photos(paths),
    queryFn: () => repo.getVerificationPhotoUrls(paths),
    enabled: paths.length > 0,
    staleTime: 50 * 60_000,
  });
}

// ── Reviews ─────────────────────────────────────────────────────────────────

export function useMyReview(bookingId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['reviews', 'mine', bookingId ?? ''] as const,
    queryFn: () => repo.getMyReview(bookingId ?? ''),
    enabled: !!bookingId && enabled,
  });
}

export function useSubmitReview(bookingId: string, proId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ rating, body, language }: { rating: number; body: string; language: string }) => repo.submitReview(bookingId, rating, body, language),
    onSuccess: (_d, { rating }) => {
      qc.setQueryData(['reviews', 'mine', bookingId], rating);
      void qc.invalidateQueries({ queryKey: qk.reviews(proId) });
      void qc.invalidateQueries({ queryKey: qk.pro(proId) });
    },
  });
}

// ── Own profile ─────────────────────────────────────────────────────────────

export function useMyProfile() {
  const userId = useAuth((s) => s.userId);
  return useQuery({ queryKey: ['profile', 'me', userId] as const, queryFn: () => repo.getMyProfile(), enabled: !!userId });
}

export function useUpdateMyProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ firstName, lastName }: { firstName: string; lastName: string }) => repo.updateMyProfile(firstName, lastName),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['profile', 'me'] });
      void qc.invalidateQueries({ queryKey: ['chat', 'inbox'] });
    },
  });
}

export type { Conversation };

export const isLiveBackend = repo.live;
export { repo };
