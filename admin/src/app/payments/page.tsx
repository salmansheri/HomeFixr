import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCommission, getPaymentsOverview, listPayments } from "@/lib/api";
import { formatDateTime, formatInr } from "@/lib/format";

import { LiveRefresh } from "../live-refresh";
import { CommissionForm } from "./forms";
import { methodLabel, PAYMENT_FILTERS, PaymentBadge } from "./status";

export const metadata: Metadata = { title: "Payments · HomeFixr Admin" };

export default function PaymentsPage({ searchParams }: PageProps<"/payments">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LiveRefresh />
      <h1 className="text-2xl font-semibold">Payments</h1>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Overview />
      </Suspense>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <PaymentList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const [o, commission] = await Promise.all([getPaymentsOverview(), getCommission()]);
  const figures: [string, number, string?][] = [
    ["Collected online", o.collectedOnline],
    ["Collected in cash", o.collectedCash, "Held by workers"],
    ["Commission earned", o.commission],
    ["Refunded", o.refunded],
    ["Owed to workers", o.owedToWorkers, "To pay out"],
    ["Owed by workers", o.owedByWorkers, "Commission on cash jobs"],
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="totals-heading">
        <h2 id="totals-heading" className="mb-4 font-semibold">
          All time <span className="font-normal text-ink-subtle">· {o.paidCount} paid jobs</span>
        </h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3">
          {figures.map(([label, value, hint]) => (
            <div key={label}>
              <dt className="text-ink-subtle">{label}</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{formatInr(value)}</dd>
              {hint ? <dd className="text-xs text-ink-subtle">{hint}</dd> : null}
            </div>
          ))}
        </dl>
      </section>
      <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
        <CommissionForm key={commission.percent} percent={commission.percent} />
        <p className="text-xs text-ink-subtle">
          Last changed {formatDateTime(commission.updatedAt)}
          {commission.updatedByName ? ` by ${commission.updatedByName}` : ""}.
        </p>
      </section>
    </div>
  );
}

async function PaymentList({ searchParams }: { searchParams: PageProps<"/payments">["searchParams"] }) {
  const params = await searchParams;
  const filter = PAYMENT_FILTERS.find((f) => f.value === params.filter) ?? PAYMENT_FILTERS[0];
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listPayments(filter.statuses, page);

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-1 border-b border-line" aria-label="Filter by status">
        {PAYMENT_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/payments?filter=${f.value}`}
            aria-current={f.value === filter.value ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ink-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink">
            {f.label}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-ink-subtle">
          No payments here.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Receipt</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Worker</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 text-right font-medium">Commission</th>
                <th className="px-4 py-3 font-medium">Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {data.items.map((p) => (
                <tr key={p.id} className="hover:bg-surface-muted">
                  <td className="px-4 py-3">
                    <Link href={`/payments/${p.id}`} className="font-medium tabular-nums underline-offset-4 hover:underline">
                      {p.receiptNumber}
                    </Link>
                    <div className="text-xs text-ink-subtle">{p.serviceName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <PaymentBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3">{p.customerName ?? "Unnamed"}</td>
                  <td className="px-4 py-3">{p.workerName ?? "Unnamed"}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {formatInr(p.amount)}
                    <div className="text-xs text-ink-subtle">
                      {p.status === "DUE" ? "Not paid" : methodLabel(p.method)}
                      {p.refundedAmount > 0 ? ` · −${formatInr(p.refundedAmount)}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {p.commissionAmount != null ? formatInr(p.commissionAmount) : <span className="text-ink-subtle">–</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {p.paidAt ? formatDateTime(p.paidAt) : <span className="text-ink-subtle">–</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-subtle">
            Page {data.page + 1} of {data.totalPages} · {data.totalItems} payments
          </span>
          <div className="flex gap-3">
            {data.page > 0 ? (
              <Link href={`/payments?filter=${filter.value}&page=${data.page - 1}`} className="font-medium underline">
                Previous
              </Link>
            ) : null}
            {data.page + 1 < data.totalPages ? (
              <Link href={`/payments?filter=${filter.value}&page=${data.page + 1}`} className="font-medium underline">
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
