import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type ChatMessage = components['schemas']['ChatMessageView'];
export type Conversation = components['schemas']['ConversationView'];
export type ChatReply = components['schemas']['ChatReplyResponse'];
export type Ticket = components['schemas']['TicketSummary'];
export type Faq = components['schemas']['FaqView'];
export type TicketCategory = Ticket['category'];

export const supportKeys = {
  chat: ['support', 'chat'] as const,
  faqs: ['support', 'faqs'] as const,
  tickets: ['support', 'tickets'] as const,
};

export function useConversation() {
  return useQuery({
    queryKey: supportKeys.chat,
    queryFn: async () => (await api.GET('/api/v1/support/chat')).data!,
  });
}

/** Adds the reply to the cached conversation, so the screen updates without a refetch. */
function appendReply(qc: ReturnType<typeof useQueryClient>, reply: ChatReply, question?: ChatMessage) {
  qc.setQueryData<Conversation>(supportKeys.chat, (old) => ({
    id: reply.conversationId,
    messages: [...(old?.messages ?? []).filter((m) => m.id !== -1), ...(question ? [question] : []), reply.reply],
    suggestions: reply.suggestions,
  }));
  if (reply.ticket) qc.invalidateQueries({ queryKey: supportKeys.tickets });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { conversationId: string | null; message: string }) =>
      (
        await api.POST('/api/v1/support/chat', {
          body: { conversationId: vars.conversationId ?? undefined, message: vars.message },
        })
      ).data!,
    // Show the question at once (id -1 while sending; afterwards a negative id, as the server does not return it).
    onMutate: ({ message }) => {
      const pending: ChatMessage = { id: -1, role: 'USER', content: message, createdAt: new Date().toISOString(), feedback: null };
      qc.setQueryData<Conversation>(supportKeys.chat, (old) => ({
        id: old?.id ?? null,
        messages: [...(old?.messages ?? []), pending],
        suggestions: old?.suggestions ?? [],
      }));
      return { pending };
    },
    onSuccess: (reply, _vars, ctx) =>
      appendReply(qc, reply, ctx?.pending ? { ...ctx.pending, id: -reply.reply.id } : undefined),
    onError: () => qc.invalidateQueries({ queryKey: supportKeys.chat }),
  });
}

export function useTalkToPerson() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (conversationId: string) =>
      (await api.POST('/api/v1/support/chat/escalate', { body: { conversationId } })).data!,
    onSuccess: (reply) => appendReply(qc, reply),
  });
}

export function useChatFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { messageId: number; helpful: boolean }) => {
      await api.PUT('/api/v1/support/chat/messages/{id}/feedback', {
        params: { path: { id: vars.messageId } },
        body: { helpful: vars.helpful },
      });
      return vars;
    },
    onSuccess: ({ messageId, helpful }) =>
      qc.setQueryData<Conversation>(supportKeys.chat, (old) =>
        old && {
          ...old,
          messages: old.messages.map((m) => (m.id === messageId ? { ...m, feedback: helpful ? 1 : -1 } : m)),
        },
      ),
  });
}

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
