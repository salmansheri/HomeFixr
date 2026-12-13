"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { publicFetch } from "@/lib/api";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session-cookies";

export async function signOutAction() {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    await publicFetch("/api/v1/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken }) }).catch(
      () => undefined,
    );
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect("/login");
}
