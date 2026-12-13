import { type NextRequest, NextResponse } from "next/server";

import {
  ACCESS_COOKIE,
  type AuthTokens,
  REFRESH_COOKIE,
  accessCookie,
  refreshCookie,
  secondsLeft,
} from "@/lib/session-cookies";

const API_URL = (process.env.HOMEFIXR_API_URL ?? "http://localhost:8090").replace(/\/$/, "");

/**
 * Keeps the admin session usable before any page renders: pages can't set cookies, so token refresh
 * happens here. Signed-out visitors go to /login; signed-in ones are kept off it.
 */
export async function proxy(request: NextRequest) {
  const onLogin = request.nextUrl.pathname === "/login";
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  if (secondsLeft(access) > 30) {
    return onLogin ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (!refresh) {
    return onLogin ? NextResponse.next() : toLogin(request);
  }

  const tokens = await refreshTokens(refresh);
  if (!tokens) {
    return onLogin ? clear(NextResponse.next()) : clear(toLogin(request));
  }

  if (onLogin) {
    const res = NextResponse.redirect(new URL("/", request.url));
    res.cookies.set(accessCookie(tokens));
    res.cookies.set(refreshCookie(tokens));
    return res;
  }
  // Let this request's render see the new token, and store both tokens in the browser.
  request.cookies.set(ACCESS_COOKIE, tokens.accessToken);
  request.cookies.set(REFRESH_COOKIE, tokens.refreshToken);
  const res = NextResponse.next({ request: { headers: request.headers } });
  res.cookies.set(accessCookie(tokens));
  res.cookies.set(refreshCookie(tokens));
  return res;
}

async function refreshTokens(refreshToken: string): Promise<AuthTokens | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as AuthTokens & { user: { roles: string[] } };
    // A revoked admin role ends the admin session even if the tokens are still valid.
    return body.user.roles.includes("ADMIN") ? body : null;
  } catch {
    return null;
  }
}

function toLogin(request: NextRequest) {
  const url = new URL("/login", request.url);
  if (request.nextUrl.pathname !== "/") url.searchParams.set("next", request.nextUrl.pathname);
  return NextResponse.redirect(url);
}

function clear(res: NextResponse) {
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
