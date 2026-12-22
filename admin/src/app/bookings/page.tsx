import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listBookings } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { EmptyState, FilterTabs, Loading, Pagination } from "../ui";
import { LiveRefresh } from "../live-refresh";
import { BookingBadge, FILTERS, whenLabel } from "./status";

export const metadata: Metadata = { title: "Bookings · HomeFixr Admin" };

export default function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LiveRefresh />
      <h1 className="text-2xl font-semibold tracking-tight">Bookings</h1>
      <Suspense fallback={<Loading />}>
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
      <FilterTabs tabs={FILTERS.map((f) => ({ ...f, href: `/bookings?filter=${f.value}` }))} current={filter.value} />

      {data.items.length === 0 ? (
        <EmptyState>
          {filter.value === "open" ? "No open bookings right now." : "No bookings here."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-muted text-xs text-ink-subtle">
              <tr>
                <th className="px-4 py-2.5 font-medium">Service</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Customer</th>
                <th className="px-4 py-2.5 font-medium">Worker</th>
                <th className="px-4 py-2.5 font-medium">When</th>
                <th className="px-4 py-2.5 font-medium">Booked</th>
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

      <Pagination data={data} noun="bookings" href={(p) => `/bookings?filter=${filter.value}&page=${p}`} />
    </div>
  );
}
