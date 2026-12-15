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

// --- Bookings (Milestone 3) ---

export type BookingStatus = "REQUESTED" | "ACCEPTED" | "ON_THE_WAY" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
export type Actor = "CUSTOMER" | "WORKER" | "ADMIN" | "SYSTEM";
export type OfferStatus = "OFFERED" | "DECLINED" | "EXPIRED" | "ACCEPTED" | "WITHDRAWN";
export type AdminBookingSummary = {
  id: string;
  status: BookingStatus;
  serviceName: string;
  addressArea: string;
  customerName: string | null;
  customerPhone: string;
  workerName: string | null;
  scheduledFor: string | null;
  createdAt: string;
};
export type AdminBooking = {
  id: string;
  status: BookingStatus;
  serviceName: string;
  basePrice: number;
  priceUnit: PriceUnit;
  addressLabel: string;
  addressLine: string;
  latitude: number;
  longitude: number;
  scheduledFor: string | null;
  note: string | null;
  customerId: string;
  customerName: string | null;
  customerPhone: string;
  workerId: string | null;
  workerName: string | null;
  workerPhone: string | null;
  dispatchRound: number;
  cancelledBy: Actor | null;
  cancelReason: string | null;
  createdAt: string;
  offers: {
    workerId: string;
    workerName: string | null;
    status: OfferStatus;
    round: number;
    distanceKm: number;
    offeredAt: string;
    expiresAt: string;
    respondedAt: string | null;
  }[];
  timeline: { status: BookingStatus; actor: Actor; note: string | null; at: string }[];
};
export type BookingCandidate = {
  workerId: string;
  fullName: string | null;
  phone: string;
  distanceKm: number;
  available: boolean;
  busy: boolean;
};

export function listBookings(statuses: BookingStatus[], page = 0) {
  const q = new URLSearchParams({ page: String(page), size: "20" });
  statuses.forEach((s) => q.append("status", s));
  return adminFetch<Page<AdminBookingSummary>>(`/api/v1/admin/bookings?${q}`);
}

export function getBooking(id: string) {
  return adminFetch<AdminBooking>(`/api/v1/admin/bookings/${encodeURIComponent(id)}`);
}

export function getBookingCandidates(id: string) {
  return adminFetch<BookingCandidate[]>(`/api/v1/admin/bookings/${encodeURIComponent(id)}/candidates`);
}

export function cancelBooking(id: string, reason: string) {
  return adminFetch<AdminBooking>(`/api/v1/admin/bookings/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export function reassignBooking(id: string, workerId: string) {
  return adminFetch<AdminBooking>(`/api/v1/admin/bookings/${encodeURIComponent(id)}/reassign`, {
    method: "POST",
    body: JSON.stringify({ workerId }),
  });
}

// --- Payments (Milestone 4) ---

export type PaymentStatus = "DUE" | "PAID" | "PARTIALLY_REFUNDED" | "REFUNDED";
export type PaymentMethod = "ONLINE" | "CASH";
export type LedgerType = "EARNING" | "COMMISSION" | "REFUND" | "PAYOUT" | "SETTLEMENT";
/** Amounts are INR. */
export type AdminPaymentSummary = {
  id: string;
  receiptNumber: string;
  bookingId: string;
  serviceName: string;
  customerName: string | null;
  workerName: string | null;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  commissionAmount: number | null;
  refundedAmount: number;
  paidAt: string | null;
  createdAt: string;
};
export type AdminPayment = AdminPaymentSummary & {
  customerId: string;
  customerPhone: string;
  workerId: string;
  workerPhone: string;
  commissionPercent: number | null;
  refundable: number;
  gatewayLinkId: string | null;
  gatewayPaymentId: string | null;
  refunds: {
    id: string;
    amount: number;
    reason: string;
    gatewayRefundId: string | null;
    createdByName: string | null;
    createdAt: string;
  }[];
};
export type PaymentsOverview = {
  paidCount: number;
  collectedOnline: number;
  collectedCash: number;
  commission: number;
  refunded: number;
  owedToWorkers: number;
  owedByWorkers: number;
  commissionPercent: number;
};
export type Commission = { percent: number; updatedAt: string; updatedByName: string | null };
export type WorkerBalance = {
  workerId: string;
  fullName: string | null;
  phone: string;
  /** Positive: HomeFixr owes the worker. Negative: the worker owes commission. */
  balance: number;
  lastPayoutAt: string | null;
};
export type WorkerLedger = {
  workerId: string;
  balance: number;
  entries: {
    id: number;
    type: LedgerType;
    amount: number;
    bookingId: string | null;
    reference: string | null;
    note: string | null;
    createdAt: string;
  }[];
};

export function listPayments(statuses: PaymentStatus[], page = 0) {
  const q = new URLSearchParams({ page: String(page), size: "20" });
  statuses.forEach((s) => q.append("status", s));
  return adminFetch<Page<AdminPaymentSummary>>(`/api/v1/admin/payments?${q}`);
}

export function getPaymentsOverview() {
  return adminFetch<PaymentsOverview>("/api/v1/admin/payments/overview");
}

export function getPayment(id: string) {
  return adminFetch<AdminPayment>(`/api/v1/admin/payments/${encodeURIComponent(id)}`);
}

export function refundPayment(id: string, amount: number, reason: string) {
  return adminFetch<AdminPayment>(`/api/v1/admin/payments/${encodeURIComponent(id)}/refunds`, {
    method: "POST",
    body: JSON.stringify({ amount, reason }),
  });
}

export function getCommission() {
  return adminFetch<Commission>("/api/v1/admin/settings/commission");
}

export function setCommission(percent: number) {
  return adminFetch<Commission>("/api/v1/admin/settings/commission", {
    method: "PUT",
    body: JSON.stringify({ percent }),
  });
}

export function listWorkerBalances(page = 0) {
  return adminFetch<Page<WorkerBalance>>(`/api/v1/admin/payouts?page=${page}&size=20`);
}

export function getWorkerLedger(workerId: string) {
  return adminFetch<WorkerLedger>(`/api/v1/admin/payouts/${encodeURIComponent(workerId)}`);
}

export function recordPayout(
  workerId: string,
  input: { type: "PAYOUT" | "SETTLEMENT"; amount: number; reference?: string; note?: string },
) {
  return adminFetch<WorkerLedger>(`/api/v1/admin/payouts/${encodeURIComponent(workerId)}`, {
    method: "POST",
    body: JSON.stringify(input),
  });
}

// --- Support (Milestone 5) ---

export type TicketStatus = "OPEN" | "ASSIGNED" | "RESOLVED";
export type TicketCategory = "COMPLAINT" | "DISPUTE" | "SAFETY" | "OTHER";
export type TicketSource = "CHATBOT" | "REPORT" | "SOS";
export type KbTopic = "BOOKING" | "CANCELLATION" | "PAYMENT" | "REFUND" | "PRICING" | "ACCOUNT" | "SAFETY" | "WORKER";
export type ChatMessage = {
  id: number;
  role: "USER" | "BOT";
  content: string;
  createdAt: string;
  feedback: number | null;
};
export type AdminTicketSummary = {
  id: string;
  number: number;
  category: TicketCategory;
  source: TicketSource;
  status: TicketStatus;
  userName: string | null;
  userPhone: string;
  assigneeName: string | null;
  description: string;
  createdAt: string;
};
export type AdminTicket = Omit<AdminTicketSummary, "assigneeName"> & {
  userId: string;
  assigneeId: string | null;
  assigneeName: string | null;
  bookingId: string | null;
  resolution: string | null;
  resolvedAt: string | null;
  transcript: ChatMessage[];
};
export type KbArticle = {
  id: number;
  topic: KbTopic;
  question: string;
  answer: string;
  keywords: string;
  active: boolean;
  updatedAt: string;
};
export type KbArticleInput = Omit<KbArticle, "id" | "updatedAt">;
export type UnansweredQuestion = {
  id: number;
  conversationId: string;
  question: string;
  language: "en" | "ta";
  createdAt: string;
};
export type SupportMetrics = {
  days: number;
  conversations: number;
  botReplies: number;
  answered: number;
  escalations: number;
  helpful: number;
  notHelpful: number;
  cachedReplies: number;
  avgModelLatencyMs: number | null;
  modelTokens: number;
  openTickets: number;
};

export function listTickets(statuses: TicketStatus[], page = 0) {
  const q = new URLSearchParams({ page: String(page), size: "20" });
  statuses.forEach((s) => q.append("status", s));
  return adminFetch<Page<AdminTicketSummary>>(`/api/v1/admin/support/tickets?${q}`);
}

export function getTicket(id: string) {
  return adminFetch<AdminTicket>(`/api/v1/admin/support/tickets/${encodeURIComponent(id)}`);
}

export function assignTicket(id: string) {
  return adminFetch<AdminTicket>(`/api/v1/admin/support/tickets/${encodeURIComponent(id)}/assign`, { method: "POST" });
}

export function resolveTicket(id: string, resolution: string) {
  return adminFetch<AdminTicket>(`/api/v1/admin/support/tickets/${encodeURIComponent(id)}/resolve`, {
    method: "POST",
    body: JSON.stringify({ resolution }),
  });
}

export function getSupportMetrics(days = 30) {
  return adminFetch<SupportMetrics>(`/api/v1/admin/support/metrics?days=${days}`);
}

export function listKbArticles() {
  return adminFetch<KbArticle[]>("/api/v1/admin/support/kb");
}

export function saveKbArticle(id: number | null, input: KbArticleInput) {
  return adminFetch<KbArticle>(id == null ? "/api/v1/admin/support/kb" : `/api/v1/admin/support/kb/${id}`, {
    method: id == null ? "POST" : "PUT",
    body: JSON.stringify(input),
  });
}

export function listUnanswered(page = 0) {
  return adminFetch<Page<UnansweredQuestion>>(`/api/v1/admin/support/unanswered?page=${page}&size=20`);
}

export function markUnansweredHandled(id: number) {
  return adminFetch<void>(`/api/v1/admin/support/unanswered/${id}/handled`, { method: "POST" });
}

// --- Dashboard (Milestone 5) ---

export type Dashboard = {
  bookingsToday: number;
  openBookings: number;
  findingWorker: number;
  completedLast7Days: number;
  cancelledLast7Days: number;
  collectedLast30Days: number;
  commissionLast30Days: number;
  workersOnlineNow: number;
  approvedWorkers: number;
  workersAwaitingReview: number;
  customers: number;
  openSupportTickets: number;
  openSafetyTickets: number;
  last14Days: { date: string; booked: number; completed: number; collected: number }[];
};

export function getDashboard() {
  return adminFetch<Dashboard>("/api/v1/admin/dashboard");
}
