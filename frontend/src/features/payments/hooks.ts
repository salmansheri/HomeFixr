import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Linking, Platform } from 'react-native';

import { bookingKeys } from '@/features/bookings/hooks';
import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Payment = components['schemas']['PaymentView'];
export type Earnings = components['schemas']['EarningsView'];
export type LedgerEntry = components['schemas']['LedgerEntryView'];

// Under ['bookings'] and ['worker'], so the realtime client refreshes them on PAYMENT_UPDATED.
export const paymentKeys = {
  detail: (bookingId: string) => [...bookingKeys.all, 'payment', bookingId] as const,
  earnings: [...bookingKeys.worker, 'earnings'] as const,
};

/**
 * A completed booking's payment. `awaiting`: the customer is paying in the browser, so check every
 * few seconds until it lands (the WebSocket usually gets there first).
 */
export function usePayment(bookingId: string, enabled: boolean, awaiting = false) {
  return useQuery({
    queryKey: paymentKeys.detail(bookingId),
    enabled,
    queryFn: async () =>
      (await api.GET('/api/v1/bookings/{id}/payment', { params: { path: { id: bookingId } } })).data!,
    refetchInterval: (q) => (awaiting && q.state.data?.status === 'DUE' ? 4_000 : false),
  });
}

/** Gets the Razorpay payment link (UPI or card) and opens it in the browser. */
export function usePayOnline(bookingId: string) {
  return useMutation({
    mutationFn: async () => {
      const link = (await api.POST('/api/v1/bookings/{id}/payment/link', { params: { path: { id: bookingId } } }))
        .data!;
      // On web a window opened after an await is popup-blocked, so pay in this tab instead.
      if (Platform.OS === 'web') window.location.assign(link.url);
      else await Linking.openURL(link.url);
      return link;
    },
  });
}

export function useConfirmCash(bookingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      (await api.POST('/api/v1/worker/jobs/{id}/cash-received', { params: { path: { id: bookingId } } })).data!,
    onSuccess: (payment) => {
      qc.setQueryData(paymentKeys.detail(bookingId), payment);
      qc.invalidateQueries({ queryKey: paymentKeys.earnings });
    },
  });
}

export function useEarnings() {
  return useQuery({
    queryKey: paymentKeys.earnings,
    queryFn: async () => (await api.GET('/api/v1/worker/earnings')).data!,
  });
}

export function useReview(bookingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { stars: number; comment?: string }) =>
      (await api.POST('/api/v1/bookings/{id}/review', { params: { path: { id: bookingId } }, body })).data!,
    onSuccess: (booking) => qc.setQueryData(bookingKeys.detail(bookingId), booking),
  });
}
