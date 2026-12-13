import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Category = components['schemas']['CategorySummary'];
export type ServiceItem = components['schemas']['ServiceSummary'];

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.GET('/api/v1/categories')).data!,
    staleTime: 60 * 60 * 1000,
  });
}

export function useCategoryServices(categoryId: number) {
  return useQuery({
    queryKey: ['categories', categoryId, 'services'],
    queryFn: async () =>
      (await api.GET('/api/v1/categories/{categoryId}/services', { params: { path: { categoryId } } })).data!,
    staleTime: 10 * 60 * 1000,
  });
}

export function useService(serviceId: number) {
  return useQuery({
    queryKey: ['services', serviceId],
    queryFn: async () => (await api.GET('/api/v1/services/{serviceId}', { params: { path: { serviceId } } })).data!,
    staleTime: 10 * 60 * 1000,
  });
}

/** Free-text service search. Runs once the query has 2 or more characters; keeps old results while typing. */
export function useServiceSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: ['services', 'search', q.toLowerCase()],
    enabled: q.length >= 2,
    queryFn: async () => (await api.GET('/api/v1/services', { params: { query: { q } } })).data!,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}
