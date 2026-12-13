"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ApiError, type AuthResponse, publicFetch } from "@/lib/api";
import { accessCookie, refreshCookie } from "@/lib/session-cookies";

export type LoginState =
  | { step: "phone"; error?: string; phone?: string }
  | { step: "code"; phone: string; resendInSeconds: number; error?: string };

const PHONE = /^[6-9]\d{9}$/;
const CODE = /^\d{6}$/;

function message(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_FAILED") return err.errors[0]?.message ?? err.message;
    return err.message;
  }
  return "The HomeFixr server can’t be reached. Check that the backend is running and try again.";
}

export async function loginAction(state: LoginState, form: FormData): Promise<LoginState> {
  const intent = form.get("intent");

  if (intent === "change") return { step: "phone", phone: state.phone };

  if (intent === "send" || intent === "resend") {
    const digits = String(form.get("phone") ?? state.phone ?? "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
    if (!PHONE.test(digits)) return { step: "phone", phone: digits, error: "Enter a 10-digit Indian mobile number." };
    try {
      const res = await publicFetch<{ phone: string; resendInSeconds: number }>("/api/v1/auth/otp/request", {
        method: "POST",
        body: JSON.stringify({ phone: `+91${digits}` }),
      });
      return { step: "code", phone: digits, resendInSeconds: res.resendInSeconds };
    } catch (err) {
      if (intent === "resend" && state.step === "code") return { ...state, error: message(err) };
      return { step: "phone", phone: digits, error: message(err) };
    }
  }

  if (intent === "verify" && state.step === "code") {
    const code = String(form.get("code") ?? "").trim();
    if (!CODE.test(code)) return { ...state, error: "Enter the 6-digit code." };
    let auth: AuthResponse;
    try {
      auth = await publicFetch<AuthResponse>("/api/v1/auth/otp/verify", {
        method: "POST",
        body: JSON.stringify({ phone: `+91${state.phone}`, code }),
      });
    } catch (err) {
      return { ...state, error: message(err) };
    }
    if (!auth.user.roles.includes("ADMIN")) {
      // Don't leave a usable session behind for a non-admin account.
      await publicFetch("/api/v1/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      }).catch(() => undefined);
      return { step: "phone", phone: state.phone, error: "This number isn’t an admin account." };
    }
    const jar = await cookies();
    jar.set(accessCookie(auth));
    jar.set(refreshCookie(auth));
    const next = String(form.get("next") ?? "");
    redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
  }

  return state;
}
