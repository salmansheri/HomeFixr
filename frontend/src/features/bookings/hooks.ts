import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';
import { useRealtimeConnected } from '@/lib/realtime';

export type Booking = components['schemas']['BookingView'];
export type BookingSummary = components['schemas']['BookingSummary'];
export type BookingStatus = Booking['status'];
export type Offer = components['schemas']['OfferView'];
export type Slot = components['schemas']['SlotView'];
export type NewBooking = components['schemas']['CreateBookingRequest'];

/** Query keys. The realtime client invalidates these when a booking changes. */
export const bookingKeys = {
  all: ['bookings'] as const,
  list: (scope: 'active' | 'past') => ['bookings', 'list', scope] as const,
  detail: (id: string) => ['bookings', 'detail', id] as const,
  slots: ['booking-slots'] as const,
  offers: ['worker', 'offers'] as const,
  jobs: (scope: 'active' | 'past') => ['worker', 'jobs', scope] as const,
  worker: ['worker'] as const,
};

/** Live updates come over the WebSocket; poll only when it's down (or for countdown-critical data). */
function usePollWhenOffline(ms: number) {
  const connected = useRealtimeConnected();
  return connected ? false : ms;
}

export function useBookingSlots() {
  return useQuery({
    queryKey: bookingKeys.slots,
    queryFn: async () => (await api.GET('/api/v1/booking-slots')).data!,
    staleTime: 5 * 60_000,
  });
}

export function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: NewBooking) => (await api.POST('/api/v1/bookings', { body })).data!,
    onSuccess: (booking) => {
      qc.setQueryData(bookingKeys.detail(booking.id), booking);
      qc.invalidateQueries({ queryKey: bookingKeys.all });
    },
  });
}

export function useMyBookings(scope: 'active' | 'past') {
  const poll = usePollWhenOffline(30_000);
  return useQuery({
    queryKey: bookingKeys.list(scope),
    queryFn: async () =>
      (await api.GET('/api/v1/bookings', { params: { query: { active: scope === 'active' } } })).data!,
    refetchInterval: scope === 'active' ? poll : false,
  });
}

export function useBooking(id: string) {
  const poll = usePollWhenOffline(15_000);
  return useQuery({
    queryKey: bookingKeys.detail(id),
    queryFn: async () => (await api.GET('/api/v1/bookings/{id}', { params: { path: { id } } })).data!,
    refetchInterval: (q) => (q.state.data && isFinished(q.state.data.status) ? false : poll),
  });
}

export function useCancelBooking(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reason?: string) =>
      (await api.POST('/api/v1/bookings/{id}/cancel', { params: { path: { id } }, body: { reason } })).data!,
    onSuccess: (booking) => {
      qc.setQueryData(bookingKeys.detail(id), booking);
      qc.invalidateQueries({ queryKey: bookingKeys.all });
      qc.invalidateQueries({ queryKey: bookingKeys.worker });
    },
  });
}

// --- Workers ---

export function useOffers(enabled = true) {
  const poll = usePollWhenOffline(10_000);
  return useQuery({
    queryKey: bookingKeys.offers,
    enabled,
    queryFn: async () => (await api.GET('/api/v1/worker/offers')).data!,
    // Offers expire within a minute, so keep the list fresh even with the WebSocket up.
    refetchInterval: poll || 30_000,
    staleTime: 0,
  });
}

/**
 * `onAccepted` is a hook-level callback on purpose: the live update that closes the offer can
 * unmount the offer card before the response arrives, and per-call `mutate` callbacks would be lost.
 */
export function useAcceptOffer(onAccepted?: (booking: Booking) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) =>
      (await api.POST('/api/v1/worker/offers/{bookingId}/accept', { params: { path: { bookingId } } })).data!,
    onSuccess: (booking) => {
      qc.setQueryData(bookingKeys.detail(booking.id), booking);
      onAccepted?.(booking);
    },
    // Whether it won or lost, the offer list and jobs changed.
    onSettled: () => qc.invalidateQueries({ queryKey: bookingKeys.worker }),
  });
}

export function useDeclineOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) =>
      api.POST('/api/v1/worker/offers/{bookingId}/decline', { params: { path: { bookingId } } }),
    onMutate: async (bookingId) => {
      await qc.cancelQueries({ queryKey: bookingKeys.offers });
      qc.setQueryData<Offer[]>(bookingKeys.offers, (old) => old?.filter((o) => o.bookingId !== bookingId));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: bookingKeys.offers }),
  });
}

export function useMyJobs(scope: 'active' | 'past', enabled = true) {
  const poll = usePollWhenOffline(30_000);
  return useQuery({
    queryKey: bookingKeys.jobs(scope),
    enabled,
    queryFn: async () =>
      (await api.GET('/api/v1/worker/jobs', { params: { query: { active: scope === 'active' } } })).data!,
    refetchInterval: scope === 'active' ? poll : false,
  });
}

export function useAdvanceJob(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (status: 'ON_THE_WAY' | 'IN_PROGRESS' | 'COMPLETED') =>
      (await api.POST('/api/v1/worker/jobs/{bookingId}/status', { params: { path: { bookingId: id } }, body: { status } }))
        .data!,
    onSuccess: (booking) => {
      qc.setQueryData(bookingKeys.detail(id), booking);
      qc.invalidateQueries({ queryKey: bookingKeys.worker });
    },
  });
}

export function isFinished(status: BookingStatus) {
  return status === 'COMPLETED' || status === 'CANCELLED';
}
