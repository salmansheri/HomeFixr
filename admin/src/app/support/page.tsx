import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listTickets } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { EmptyState, FilterTabs, Loading, Pagination } from "../ui";
import { CategoryText, SOURCE_LABEL, TICKET_FILTERS, TicketBadge } from "./labels";

export const metadata: Metadata = { title: "Support · HomeFixr Admin" };

export default function SupportPage({ searchParams }: PageProps<"/support">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
        <Link href="/support/knowledge" className="btn btn-secondary">
          Knowledge base
        </Link>
      </div>
      <Suspense fallback={<Loading />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Inbox({ searchParams }: { searchParams: PageProps<"/support">["searchParams"] }) {
  const params = await searchParams;
  const filter = TICKET_FILTERS.find((f) => f.value === params.filter) ?? TICKET_FILTERS[0];
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listTickets(filter.statuses, page);

  return (
    <div className="space-y-4">
      <FilterTabs tabs={TICKET_FILTERS.map((f) => ({ ...f, href: `/support?filter=${f.value}` }))} current={filter.value} />

      {data.items.length === 0 ? (
        <EmptyState>
          {filter.value === "open" ? "Nothing waiting. Every ticket is resolved." : "No tickets here."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-muted text-xs text-ink-subtle">
              <tr>
                <th className="px-4 py-2.5 font-medium">Ticket</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">From</th>
                <th className="px-4 py-2.5 font-medium">Assigned to</th>
                <th className="px-4 py-2.5 font-medium">Opened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {data.items.map((t) => (
                <tr key={t.id} className="hover:bg-surface-muted">
                  <td className="max-w-md px-4 py-3">
                    <Link href={`/support/${t.id}`} className="font-medium underline-offset-4 hover:underline">
                      #{t.number} · <CategoryText category={t.category} source={t.source} />
                    </Link>
                    <div className="truncate text-xs text-ink-subtle">{t.description}</div>
                  </td>
                  <td className="px-4 py-3">
                    <TicketBadge status={t.status} />
                    <div className="mt-1 text-xs text-ink-subtle">{SOURCE_LABEL[t.source]}</div>
                  </td>
                  <td className="px-4 py-3">
                    {t.userName ?? "Unnamed"}
                    <div className="text-xs whitespace-nowrap text-ink-subtle tabular-nums">{formatPhone(t.userPhone)}</div>
                  </td>
                  <td className="px-4 py-3">{t.assigneeName ?? <span className="text-ink-subtle">Nobody</span>}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination data={data} noun="tickets" href={(p) => `/support?filter=${filter.value}&page=${p}`} />
    </div>
  );
}
