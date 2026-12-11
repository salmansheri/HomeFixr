import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/lib/api/errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Retry network and 5xx failures (patchy mobile data), never 4xx.
      retry: (failureCount, error) =>
        failureCount < 2 && (!(error instanceof ApiError) || error.isRetryable),
    },
    mutations: {
      retry: false,
    },
  },
});
