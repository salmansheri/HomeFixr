/** Cookie names and helpers shared by the proxy and server code. No `server-only` import: proxy.ts uses it too. */
export const ACCESS_COOKIE = "hf_access";
export const REFRESH_COOKIE = "hf_refresh";

export type AuthTokens = {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
};

const base = { httpOnly: true, sameSite: "lax" as const, path: "/", secure: process.env.NODE_ENV === "production" };

export function accessCookie(tokens: AuthTokens) {
  return { name: ACCESS_COOKIE, value: tokens.accessToken, ...base, expires: new Date(tokens.accessTokenExpiresAt) };
}

export function refreshCookie(tokens: AuthTokens) {
  return { name: REFRESH_COOKIE, value: tokens.refreshToken, ...base, expires: new Date(tokens.refreshTokenExpiresAt) };
}

/**
 * Seconds left on a JWT, read from its payload without verifying the signature. Only used to decide
 * when to refresh; the backend verifies every token it receives.
 */
export function secondsLeft(jwt: string | undefined): number {
  if (!jwt) return 0;
  try {
    const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8")) as { exp?: number };
    return payload.exp ? payload.exp - Math.floor(Date.now() / 1000) : 0;
  } catch {
    return 0;
  }
}
