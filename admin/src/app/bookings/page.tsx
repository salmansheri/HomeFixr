import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listBookings } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { LiveRefresh } from "../live-refresh";
import { BookingBadge, FILTERS, whenLabel } from "./status";

export const metadata: Metadata = { title: "Bookings · HomeFixr Admin" };

export default function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LiveRefresh />
      <h1 className="text-2xl font-semibold">Bookings</h1>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <BookingList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function BookingList({ searchParams }: { searchParams: PageProps<"/bookings">["searchParams"] }) {
  const params = await searchParams;
  const filter = FILTERS.find((f) => f.value === params.filter) ?? FILTERS[0];
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listBookings(filter.statuses, page);

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-1 border-b border-line" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/bookings?filter=${f.value}`}
            aria-current={f.value === filter.value ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ink-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink">
            {f.label}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-ink-subtle">
          {filter.value === "open" ? "No open bookings right now." : "No bookings here."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Worker</th>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Booked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {data.items.map((b) => (
                <tr key={b.id} className="hover:bg-surface-muted">
                  <td className="px-4 py-3">
                    <Link href={`/bookings/${b.id}`} className="font-medium underline-offset-4 hover:underline">
                      {b.serviceName}
                    </Link>
                    <div className="text-xs text-ink-subtle">{b.addressArea}</div>
                  </td>
                  <td className="px-4 py-3">
                    <BookingBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3">
                    {b.customerName ?? "Unnamed"}
                    <div className="text-xs whitespace-nowrap text-ink-subtle tabular-nums">
                      {formatPhone(b.customerPhone)}
                    </div>
                  </td>
                  <td className="px-4 py-3">{b.workerName ?? <span className="text-ink-subtle">Not assigned</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{whenLabel(b.scheduledFor)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-subtle">
            Page {data.page + 1} of {data.totalPages} · {data.totalItems} bookings
          </span>
          <div className="flex gap-3">
            {data.page > 0 ? (
              <Link href={`/bookings?filter=${filter.value}&page=${data.page - 1}`} className="font-medium underline">
                Previous
              </Link>
            ) : null}
            {data.page + 1 < data.totalPages ? (
              <Link href={`/bookings?filter=${filter.value}&page=${data.page + 1}`} className="font-medium underline">
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
