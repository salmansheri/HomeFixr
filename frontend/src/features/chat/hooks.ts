import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useRealtimeConnected } from '@/lib/realtime';
import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type BookingChat = components['schemas']['BookingChatView'];
export type ChatLine = components['schemas']['ChatLineView'];

// Under ['bookings'], so realtime CHAT_MESSAGE (and status changes) refresh it.
export const chatKey = (bookingId: string) => ['bookings', 'chat', bookingId] as const;

export function useBookingChat(bookingId: string) {
  const live = useRealtimeConnected();
  return useQuery({
    queryKey: chatKey(bookingId),
    queryFn: async () =>
      (await api.GET('/api/v1/bookings/{id}/messages', { params: { path: { id: bookingId } } })).data!,
    // Poll only while the WebSocket is down.
    refetchInterval: live ? false : 10_000,
  });
}

export function useSendChat(bookingId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: string) =>
      (await api.POST('/api/v1/bookings/{id}/messages', { params: { path: { id: bookingId } }, body: { body } })).data!,
    onSuccess: (chat) => qc.setQueryData(chatKey(bookingId), chat),
  });
}
