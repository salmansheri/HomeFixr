import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getSupportMetrics, listTickets } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { CategoryText, SOURCE_LABEL, TICKET_FILTERS, TicketBadge } from "./labels";

export const metadata: Metadata = { title: "Support · HomeFixr Admin" };

export default function SupportPage({ searchParams }: PageProps<"/support">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold">Support</h1>
        <Link href="/support/knowledge" className="text-sm font-medium underline underline-offset-4">
          Knowledge base and unanswered questions
        </Link>
      </div>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Metrics />
      </Suspense>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function pct(part: number, whole: number) {
  return whole === 0 ? "–" : `${Math.round((part / whole) * 100)}%`;
}

async function Metrics() {
  const m = await getSupportMetrics(30);
  const figures: [string, string, string?][] = [
    ["Open tickets", String(m.openTickets)],
    ["Conversations", String(m.conversations)],
    ["Answered by the assistant", pct(m.answered, m.botReplies), `${m.answered} of ${m.botReplies} replies`],
    ["Handed to the team", String(m.escalations)],
    ["Rated helpful", pct(m.helpful, m.helpful + m.notHelpful), `${m.helpful + m.notHelpful} ratings`],
    [
      "Model",
      m.avgModelLatencyMs == null ? "–" : `${(m.avgModelLatencyMs / 1000).toFixed(1)} s`,
      `${m.modelTokens.toLocaleString("en-IN")} tokens · ${m.cachedReplies} from cache`,
    ],
  ];
  return (
    <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="metrics-heading">
      <h2 id="metrics-heading" className="mb-4 font-semibold">
        Last 30 days
      </h2>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {figures.map(([label, value, hint]) => (
          <div key={label}>
            <dt className="text-ink-subtle">{label}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
            {hint ? <dd className="text-xs text-ink-subtle tabular-nums">{hint}</dd> : null}
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-ink-subtle">
        The assistant runs on a local model, so it costs nothing per message; tokens show how hard it’s working.
      </p>
    </section>
  );
}

async function Inbox({ searchParams }: { searchParams: PageProps<"/support">["searchParams"] }) {
  const params = await searchParams;
  const filter = TICKET_FILTERS.find((f) => f.value === params.filter) ?? TICKET_FILTERS[0];
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listTickets(filter.statuses, page);

  return (
    <div className="space-y-4">
      <nav className="flex flex-wrap gap-1 border-b border-line" aria-label="Filter by status">
        {TICKET_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={`/support?filter=${f.value}`}
            aria-current={f.value === filter.value ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ink-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink">
            {f.label}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-ink-subtle">
          {filter.value === "open" ? "Nothing waiting. Every ticket is resolved." : "No tickets here."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Ticket</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">From</th>
                <th className="px-4 py-3 font-medium">Assigned to</th>
                <th className="px-4 py-3 font-medium">Opened</th>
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

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-subtle">
            Page {data.page + 1} of {data.totalPages} · {data.totalItems} tickets
          </span>
          <div className="flex gap-3">
            {data.page > 0 ? (
              <Link href={`/support?filter=${filter.value}&page=${data.page - 1}`} className="font-medium underline">
                Previous
              </Link>
            ) : null}
            {data.page + 1 < data.totalPages ? (
              <Link href={`/support?filter=${filter.value}&page=${data.page + 1}`} className="font-medium underline">
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
