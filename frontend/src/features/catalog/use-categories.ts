import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type Category = components['schemas']['CategorySummary'];

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.GET('/api/v1/categories')).data!,
    staleTime: 60 * 60 * 1000,
  });
}
