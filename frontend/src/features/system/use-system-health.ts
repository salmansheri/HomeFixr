import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';

export function useSystemHealth() {
  return useQuery({
    queryKey: ['system', 'health'],
    queryFn: async () => {
      const { data } = await api.GET('/api/v1/system/health');
      return data!;
    },
    staleTime: 0,
  });
}
