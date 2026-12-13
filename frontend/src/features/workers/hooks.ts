import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import { ApiError } from '@/lib/api/errors';
import type { components } from '@/lib/api/schema';
import { updateSessionUser } from '@/lib/auth/session-store';

export type WorkerProfile = components['schemas']['WorkerProfileView'];
export type WorkerRegistration = components['schemas']['WorkerRegistrationRequest'];

const KEY = ['worker-profile'] as const;

/** The signed-in user's worker profile, or null if they haven't registered yet. */
export function useMyWorkerProfile(enabled = true) {
  return useQuery({
    queryKey: KEY,
    enabled,
    queryFn: async () => {
      try {
        return (await api.GET('/api/v1/workers/me')).data!;
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

export function useRegisterWorker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: WorkerRegistration) => (await api.PUT('/api/v1/workers/me', { body })).data!,
    onSuccess: async (profile) => {
      qc.setQueryData(KEY, profile);
      // Registration grants the WORKER role; refresh the cached user so navigation updates.
      const { data } = await api.GET('/api/v1/me');
      if (data) updateSessionUser(data);
    },
  });
}

/** Goes online or offline. The switch flips at once and rolls back if the server refuses. */
export function useSetAvailability() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (available: boolean) =>
      (await api.PUT('/api/v1/workers/me/availability', { body: { available } })).data!,
    onMutate: async (available) => {
      await qc.cancelQueries({ queryKey: KEY });
      const previous = qc.getQueryData<WorkerProfile | null>(KEY);
      if (previous) qc.setQueryData(KEY, { ...previous, available });
      return { previous };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.previous) qc.setQueryData(KEY, ctx.previous);
    },
    onSuccess: (profile) => qc.setQueryData(KEY, profile),
  });
}
