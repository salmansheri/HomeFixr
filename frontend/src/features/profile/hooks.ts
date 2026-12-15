import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';
import { signOut, updateSessionUser } from '@/lib/auth/session-store';

type UpdateMe = components['schemas']['UpdateMeRequest'];

export function useUpdateProfile() {
  return useMutation({
    mutationFn: async (body: UpdateMe) => (await api.PATCH('/api/v1/me', { body })).data!,
    onSuccess: updateSessionUser,
  });
}

/** Customers pick their role themselves; workers get theirs by registering. */
export function useBecomeCustomer() {
  return useMutation({
    mutationFn: async () => (await api.POST('/api/v1/me/roles', { body: { role: 'CUSTOMER' } })).data!,
    onSuccess: updateSessionUser,
  });
}

/** Deletes the account on the server, then ends the session here. */
export function useDeleteAccount() {
  return useMutation({
    mutationFn: async () => {
      await api.DELETE('/api/v1/me');
      await signOut();
    },
  });
}
