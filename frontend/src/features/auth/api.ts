import { api } from '@/lib/api/client';
import { signIn } from '@/lib/auth/session-store';

/** Must match PrivacyService.CURRENT_CONSENT_VERSION on the backend. */
export const CONSENT_VERSION = '2026-12';

export async function requestOtp(phone: string) {
  const { data } = await api.POST('/api/v1/auth/otp/request', { body: { phone } });
  return data!;
}

/** Verifies the code and starts the session; the root navigator then moves on by itself. */
export async function verifyOtp(phone: string, code: string) {
  const { data } = await api.POST('/api/v1/auth/otp/verify', { body: { phone, code } });
  await signIn(data!);
  // The verify screen says continuing means accepting the terms; record which version.
  api.POST('/api/v1/me/consent', { body: { version: CONSENT_VERSION } }).catch(() => {});
  return data!.user;
}
