import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Address = components['schemas']['AddressResponse'];
export type AddressInput = components['schemas']['AddressRequest'];

const KEY = ['addresses'] as const;

export function useAddresses() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => (await api.GET('/api/v1/me/addresses')).data!,
  });
}

export function useSaveAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: AddressInput }) =>
      id
        ? (await api.PUT('/api/v1/me/addresses/{id}', { params: { path: { id } }, body: input })).data!
        : (await api.POST('/api/v1/me/addresses', { body: input })).data!,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMakeDefaultAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (await api.POST('/api/v1/me/addresses/{id}/default', { params: { path: { id } } })).data!,
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteAddress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.DELETE('/api/v1/me/addresses/{id}', { params: { path: { id } } });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
