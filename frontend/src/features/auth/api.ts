import { api } from '@/lib/api/client';
import { signIn } from '@/lib/auth/session-store';

export async function requestOtp(phone: string) {
  const { data } = await api.POST('/api/v1/auth/otp/request', { body: { phone } });
  return data!;
}

/** Verifies the code and starts the session; the root navigator then moves on by itself. */
export async function verifyOtp(phone: string, code: string) {
  const { data } = await api.POST('/api/v1/auth/otp/verify', { body: { phone, code } });
  await signIn(data!);
  return data!.user;
}
