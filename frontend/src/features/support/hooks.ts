import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Ticket = components['schemas']['TicketSummary'];
export type Faq = components['schemas']['FaqView'];
export type TicketCategory = Ticket['category'];

export const supportKeys = {
  faqs: ['support', 'faqs'] as const,
  tickets: ['support', 'tickets'] as const,
};

export function useFaqs() {
  return useQuery({
    queryKey: supportKeys.faqs,
    queryFn: async () => (await api.GET('/api/v1/support/faqs')).data!,
    staleTime: 60 * 60_000,
  });
}

export function useMyTickets() {
  return useQuery({
    queryKey: supportKeys.tickets,
    queryFn: async () => (await api.GET('/api/v1/support/tickets')).data!,
  });
}

export function useReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { category: TicketCategory; bookingId?: string; description?: string; sos: boolean }) =>
      (await api.POST('/api/v1/support/tickets', { body })).data!,
    onSuccess: () => qc.invalidateQueries({ queryKey: supportKeys.tickets }),
  });
}
