import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

export type NearbyWorker = components['schemas']['NearbyWorkerSummary'];
export type PublicWorker = components['schemas']['PublicWorkerProfileView'];

export type Point = { latitude: number; longitude: number };

/** Approved, available workers for a service whose area covers the point. Nearest first. */
export function useNearbyWorkers(serviceId: number, point: Point | null) {
  return useQuery({
    queryKey: ['workers', 'nearby', serviceId, point?.latitude, point?.longitude],
    enabled: point != null,
    queryFn: async () =>
      (
        await api.GET('/api/v1/workers/nearby', {
          params: { query: { serviceId, lat: point!.latitude, lng: point!.longitude } },
        })
      ).data!,
    // Workers go on and offline through the day, so don't trust a list for long.
    staleTime: 30 * 1000,
  });
}

export function usePublicWorker(workerId: string) {
  return useQuery({
    queryKey: ['workers', workerId],
    queryFn: async () => (await api.GET('/api/v1/workers/{workerId}', { params: { path: { workerId } } })).data!,
  });
}

/** "4.6 (12)", or "New" before the first review. */
export function ratingLabel(average: number | null, count: number): string {
  if (average == null || count === 0) return 'New';
  return `${average.toFixed(1)} (${count})`;
}

export function experienceLabel(years: number): string {
  if (years === 0) return 'Under a year';
  return years === 1 ? '1 year' : `${years} years`;
}

export function initials(name: string | null): string {
  if (!name?.trim()) return '?';
  const parts = name.trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}
