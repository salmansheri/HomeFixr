import createClient, { type Middleware } from 'openapi-fetch';

import { getAccessToken, refreshSession } from '@/lib/auth/session-store';

import { API_URL } from './config';
import { ApiError, type ProblemDetail } from './errors';
import type { paths } from './schema';

const REQUEST_TIMEOUT_MS = 15_000;
/** Photo uploads on slow mobile data need longer than ordinary JSON calls. */
const UPLOAD_TIMEOUT_MS = 60_000;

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
  onError({ error, request }) {
    if (error instanceof ApiError) return error;
    // The user sees a generic network message; keep the real cause visible while developing.
    if (__DEV__) console.warn(`[api] ${request.method} ${request.url} failed:`, error);
    const timedOut = error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
    return timedOut
      ? new ApiError(0, 'TIMEOUT', 'Request timed out')
      : new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
  },
};

function withTimeout(request: Request): Promise<Response> {
  const controller = new AbortController();
  const isUpload = request.method === 'POST' && new URL(request.url).pathname === '/api/v1/files';
  const timer = setTimeout(() => controller.abort(), isUpload ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

/**
 * Adds the bearer token, and on a 401 refreshes the session once and retries. If the session
 * can't be refreshed, the session store signs out and the 401 reaches the caller.
 */
async function authFetch(request: Request): Promise<Response> {
  const token = await getAccessToken();
  if (!token) return withTimeout(request);
  const retry = request.clone();
  request.headers.set('Authorization', `Bearer ${token}`);
  const response = await withTimeout(request);
  if (response.status !== 401) return response;
  if (!(await refreshSession())) return response;
  const fresh = await getAccessToken();
  if (fresh) retry.headers.set('Authorization', `Bearer ${fresh}`);
  return withTimeout(retry);
}

/**
 * Typed API client generated from the backend's OpenAPI spec (`npm run api:types`).
 * Usage: `const { data } = await api.GET('/api/v1/system/health')`. Paths, params and
 * response types are all checked against `schema.d.ts`.
 */
export const api = createClient<paths>({
  baseUrl: API_URL,
  fetch: authFetch,
});

api.use(throwOnError);
