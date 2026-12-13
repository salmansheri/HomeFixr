import { API_URL } from '@/lib/api/config';
import { ApiError, type ProblemDetail } from '@/lib/api/errors';
import { queryClient } from '@/lib/query-client';
import type { components } from '@/lib/api/schema';

import { loadRefreshToken, saveRefreshToken } from './token-storage';

export type AuthResponse = components['schemas']['AuthResponse'];
export type SessionUser = components['schemas']['UserResponse'];

export type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  /** A saved session exists but the server couldn't be reached to restore it. */
  | { status: 'offline'; error: ApiError }
  | { status: 'signedIn'; user: SessionUser };

/**
 * App-wide auth session, outside React so the API client can read and refresh tokens.
 * React reads it through `useSession()` (useSyncExternalStore).
 */
let state: SessionState = { status: 'loading' };
let accessToken: string | null = null;
let accessTokenExpiresAt = 0;
let refreshing: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  listeners.forEach((l) => l());
}

export function getSessionState(): SessionState {
  return state;
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function applyAuthResponse(auth: AuthResponse) {
  accessToken = auth.accessToken;
  accessTokenExpiresAt = Date.parse(auth.accessTokenExpiresAt);
  await saveRefreshToken(auth.refreshToken);
  setState({ status: 'signedIn', user: auth.user });
}

/** Called after OTP verification. Cached data from a previous account is dropped. */
export function signIn(auth: AuthResponse): Promise<void> {
  queryClient.clear();
  return applyAuthResponse(auth);
}

/** Keeps the cached user in sync after profile or role changes. */
export function updateSessionUser(user: SessionUser) {
  if (state.status === 'signedIn') setState({ status: 'signedIn', user });
}

let beforeSignOut: (() => Promise<void>) | null = null;

/** Runs while the session is still valid, e.g. to unregister this phone's push token. */
export function setBeforeSignOut(hook: () => Promise<void>) {
  beforeSignOut = hook;
}

export async function signOut(): Promise<void> {
  await beforeSignOut?.().catch(() => undefined);
  const refreshToken = await loadRefreshToken();
  accessToken = null;
  accessTokenExpiresAt = 0;
  await saveRefreshToken(null);
  setState({ status: 'signedOut' });
  queryClient.clear();
  if (refreshToken) {
    // Best effort: revoke on the server; the local session is already gone.
    fetch(`${API_URL}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => undefined);
  }
}

/**
 * Exchanges the stored refresh token for new tokens. Single-flight: concurrent callers share one
 * request, because the backend treats a reused refresh token as theft and ends every session.
 * Resolves false when the session is gone (and signs out); throws ApiError on network trouble.
 */
export function refreshSession(): Promise<boolean> {
  refreshing ??= doRefresh().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function doRefresh(): Promise<boolean> {
  const refreshToken = await loadRefreshToken();
  if (!refreshToken) {
    setState({ status: 'signedOut' });
    return false;
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
  }
  if (response.ok) {
    await applyAuthResponse((await response.json()) as AuthResponse);
    return true;
  }
  if (response.status === 401 || response.status === 403) {
    accessToken = null;
    await saveRefreshToken(null);
    setState({ status: 'signedOut' });
    return false;
  }
  const body = (await response.json().catch(() => undefined)) as ProblemDetail | undefined;
  throw ApiError.fromProblem(response.status, body);
}

/** Restores the saved session on app start. */
export async function bootstrapSession(): Promise<void> {
  setState({ status: 'loading' });
  try {
    await refreshSession();
  } catch (error) {
    setState({
      status: 'offline',
      error: error instanceof ApiError ? error : new ApiError(0, 'NETWORK_ERROR', 'Network request failed'),
    });
  }
}

/** A valid access token, refreshing first if it expires within 30 seconds. Null when signed out. */
export async function getAccessToken(): Promise<string | null> {
  if (accessToken && accessTokenExpiresAt - Date.now() > 30_000) return accessToken;
  if (state.status !== 'signedIn') return null;
  const ok = await refreshSession();
  return ok ? accessToken : null;
}
