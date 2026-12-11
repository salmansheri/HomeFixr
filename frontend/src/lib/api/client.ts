import createClient, { type Middleware } from 'openapi-fetch';

import { API_URL } from './config';
import { ApiError, type ProblemDetail } from './errors';
import type { paths } from './schema';

const REQUEST_TIMEOUT_MS = 15_000;

/** Turns every non-2xx response into a thrown ApiError, so callers only handle the happy path. */
const throwOnError: Middleware = {
  async onResponse({ response }) {
    if (response.ok) return undefined;
    let body: ProblemDetail | undefined;
    try {
      body = (await response.clone().json()) as ProblemDetail;
    } catch {
      body = undefined;
    }
    throw ApiError.fromProblem(response.status, body);
  },
  onError({ error }) {
    if (error instanceof ApiError) return error;
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return timedOut
      ? new ApiError(0, 'TIMEOUT', 'Request timed out')
      : new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
  },
};

/**
 * Typed API client generated from the backend's OpenAPI spec (`npm run api:types`).
 * Usage: `const { data } = await api.GET('/api/v1/system/health')`. Paths, params and
 * response types are all checked against `schema.d.ts`.
 */
export const api = createClient<paths>({
  baseUrl: API_URL,
  fetch: (request) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
  },
});

api.use(throwOnError);
