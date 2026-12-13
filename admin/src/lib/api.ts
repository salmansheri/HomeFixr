import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ACCESS_COOKIE, type AuthTokens } from "./session-cookies";

/** Backend base URL. Read on the server only, so the admin never exposes it to the browser. */
export const API_URL = (process.env.HOMEFIXR_API_URL ?? "http://localhost:8090").replace(/\/$/, "");

export type SystemHealth = { status: string; version: string; serverTime: string };

export type Role = "CUSTOMER" | "WORKER" | "ADMIN";
export type User = { id: string; phone: string; fullName: string | null; email: string | null; roles: Role[] };
export type AuthResponse = AuthTokens & { user: User };

export type VerificationStatus = "PENDING" | "APPROVED" | "REJECTED";
export type WorkerProfile = {
  userId: string;
  fullName: string | null;
  phone: string;
  bio: string | null;
  experienceYears: number;
  skills: { id: number; slug: string; name: string; icon: string | null }[];
  baseLatitude: number;
  baseLongitude: number;
  serviceRadiusKm: number;
  profilePhotoId: string | null;
  idDocumentId: string;
  photoIds: string[];
  verificationStatus: VerificationStatus;
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
};
export type PriceUnit = "VISIT" | "HOUR";
export type AdminCategory = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  icon: string | null;
  sortOrder: number;
  active: boolean;
  serviceCount: number;
};
export type CategoryInput = Pick<AdminCategory, "name" | "description" | "icon" | "sortOrder" | "active">;
export type AdminService = {
  id: number;
  categoryId: number;
  categoryName: string;
  slug: string;
  name: string;
  description: string | null;
  /** INR */
  basePrice: number;
  priceUnit: PriceUnit;
  sortOrder: number;
  active: boolean;
  updatedAt: string;
};
export type ServiceInput = Pick<
  AdminService,
  "categoryId" | "name" | "description" | "basePrice" | "priceUnit" | "sortOrder" | "active"
>;
export type Page<T> = { items: T[]; page: number; size: number; totalItems: number; totalPages: number };

/** A non-2xx backend response, carrying the problem+json `code` the backend sends. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly errors: { field: string; message: string }[] = [],
  ) {
    super(message);
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as {
    code?: string;
    detail?: string;
    title?: string;
    errors?: { field: string; message: string }[];
  } | null;
  return new ApiError(res.status, body?.code ?? "UNKNOWN", body?.detail ?? body?.title ?? res.statusText, body?.errors);
}

/** Unauthenticated call (login flow, health). */
export async function publicFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

/**
 * Authenticated call with the admin's access token. The proxy refreshes the token before each
 * request, so a 401 here means the session is gone: send the admin back to sign in.
 */
export async function adminFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) redirect("/login");
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401) redirect("/login");
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function getSystemHealth(): Promise<SystemHealth> {
  return publicFetch<SystemHealth>("/api/v1/system/health");
}

export function getMe() {
  return adminFetch<User>("/api/v1/me");
}

export function listWorkers(status: VerificationStatus, page = 0) {
  return adminFetch<Page<WorkerProfile>>(`/api/v1/admin/workers?status=${status}&page=${page}&size=20`);
}

export function getWorker(id: string) {
  return adminFetch<WorkerProfile>(`/api/v1/admin/workers/${encodeURIComponent(id)}`);
}

export function approveWorker(id: string) {
  return adminFetch<WorkerProfile>(`/api/v1/admin/workers/${encodeURIComponent(id)}/approve`, { method: "POST" });
}

export function rejectWorker(id: string, reason: string) {
  return adminFetch<WorkerProfile>(`/api/v1/admin/workers/${encodeURIComponent(id)}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function listCategories() {
  return adminFetch<AdminCategory[]>("/api/v1/admin/categories");
}

export function saveCategory(id: number | null, input: CategoryInput) {
  return adminFetch<AdminCategory>(id == null ? "/api/v1/admin/categories" : `/api/v1/admin/categories/${id}`, {
    method: id == null ? "POST" : "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteCategory(id: number) {
  return adminFetch<void>(`/api/v1/admin/categories/${id}`, { method: "DELETE" });
}

export function listServices() {
  return adminFetch<AdminService[]>("/api/v1/admin/services");
}

export function saveService(id: number | null, input: ServiceInput) {
  return adminFetch<AdminService>(id == null ? "/api/v1/admin/services" : `/api/v1/admin/services/${id}`, {
    method: id == null ? "POST" : "PUT",
    body: JSON.stringify(input),
  });
}

export function deleteService(id: number) {
  return adminFetch<void>(`/api/v1/admin/services/${id}`, { method: "DELETE" });
}
