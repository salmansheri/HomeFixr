import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getPayment } from "@/lib/api";
import { formatDateTime, formatInr, formatPhone } from "@/lib/format";

import { LiveRefresh } from "../../live-refresh";
import { RefundForm } from "../forms";
import { methodLabel, PaymentBadge } from "../status";

export const metadata: Metadata = { title: "Payment · HomeFixr Admin" };

export default function PaymentPage({ params }: PageProps<"/payments/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/payments" className="inline-block text-sm text-ink-muted underline-offset-4 hover:underline">
        ← All payments
      </Link>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <PaymentDetail params={params} />
      </Suspense>
    </div>
  );
}

async function PaymentDetail({ params }: { params: PageProps<"/payments/[id]">["params"] }) {
  const { id } = await params;
  const p = await getPayment(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });
  const paid = p.status !== "DUE";
  // Matches the worker's ledger: their share shrinks by the refund minus HomeFixr's commission on it.
  const workerShare =
    paid && p.commissionAmount != null && p.commissionPercent != null
      ? p.amount - p.commissionAmount - p.refundedAmount * (1 - p.commissionPercent / 100)
      : null;

  return (
    <div className="space-y-6">
      <LiveRefresh bookingId={p.bookingId} />
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tabular-nums">{p.receiptNumber}</h1>
          <PaymentBadge status={p.status} />
        </div>
        <p className="text-sm text-ink-muted">
          <Link href={`/bookings/${p.bookingId}`} className="underline underline-offset-4">
            {p.serviceName}
          </Link>
          {p.paidAt ? ` · paid ${formatDateTime(p.paidAt)}` : " · not paid yet"}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">Money</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Row label="Amount">
                <span className="tabular-nums">{formatInr(p.amount)}</span>
                <div className="text-ink-muted">{paid ? methodLabel(p.method) : "Not paid yet"}</div>
              </Row>
              <Row label="Commission">
                {p.commissionAmount != null ? (
                  <>
                    <span className="tabular-nums">{formatInr(p.commissionAmount)}</span>
                    <div className="text-ink-muted tabular-nums">{p.commissionPercent}% at the time of payment</div>
                  </>
                ) : (
                  <span className="text-ink-subtle">Set when paid</span>
                )}
              </Row>
              <Row label={p.refundedAmount > 0 ? "Worker’s share after refunds" : "Worker’s share"}>
                {workerShare != null ? (
                  <span className="tabular-nums">{formatInr(Math.round(workerShare * 100) / 100)}</span>
                ) : (
                  <span className="text-ink-subtle">–</span>
                )}
              </Row>
              <Row label="Refunded">
                <span className="tabular-nums">{formatInr(p.refundedAmount)}</span>
              </Row>
              <Row label="Customer">
                {p.customerName ?? "Unnamed"}
                <div className="text-ink-muted tabular-nums">{formatPhone(p.customerPhone)}</div>
              </Row>
              <Row label="Worker">
                <Link href={`/payouts/${p.workerId}`} className="underline underline-offset-4">
                  {p.workerName ?? "Unnamed"}
                </Link>
                <div className="text-ink-muted tabular-nums">{formatPhone(p.workerPhone)}</div>
              </Row>
              {p.gatewayPaymentId || p.gatewayLinkId ? (
                <Row label="Razorpay">
                  <span className="font-mono text-xs">{p.gatewayPaymentId ?? p.gatewayLinkId}</span>
                </Row>
              ) : null}
            </dl>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Refunds</h2>
            {p.refunds.length === 0 ? (
              <p className="text-sm text-ink-subtle">No refunds.</p>
            ) : (
              <ol className="space-y-3 text-sm">
                {p.refunds.map((r) => (
                  <li key={r.id} className="grid gap-1 sm:grid-cols-[11rem_1fr_auto] sm:gap-3">
                    <span className="whitespace-nowrap text-ink-subtle tabular-nums">{formatDateTime(r.createdAt)}</span>
                    <span>
                      {r.reason}
                      <span className="block text-ink-muted">
                        {r.createdByName ? `By ${r.createdByName}` : "By an admin"}
                        {r.gatewayRefundId ? ` · ${r.gatewayRefundId}` : " · cash, outside the app"}
                      </span>
                    </span>
                    <span className="font-medium tabular-nums">{formatInr(r.amount)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div>
          {p.refundable > 0 ? (
            <section className="rounded-xl border border-line bg-surface p-5">
              <RefundForm key={p.refundable} paymentId={p.id} refundable={p.refundable} online={p.method === "ONLINE"} />
            </section>
          ) : (
            <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-muted">
              {paid ? "Fully refunded. Nothing more to refund." : "Refunds open once the customer has paid."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-ink-subtle">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
