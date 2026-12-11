import "server-only";

/** Backend base URL. Read on the server only, so the admin never exposes it to the browser. */
export const API_URL = (process.env.HOMEFIXR_API_URL ?? "http://localhost:8090").replace(/\/$/, "");

export type SystemHealth = { status: string; version: string; serverTime: string };

export async function getSystemHealth(): Promise<SystemHealth> {
  const res = await fetch(`${API_URL}/api/v1/system/health`, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Health check failed (${res.status})`);
  return res.json();
}
