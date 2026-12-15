import Link from "next/link";
import { Suspense } from "react";

import { API_URL, getDashboard, getSystemHealth } from "@/lib/api";
import { formatInr } from "@/lib/format";

import { LiveRefresh } from "./live-refresh";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LiveRefresh />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Suspense fallback={<span className="text-sm text-ink-subtle">Checking the backend…</span>}>
          <ServerStatus />
        </Suspense>
      </div>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Overview />
      </Suspense>
    </div>
  );
}

type Figure = { label: string; value: string; hint?: string; href?: string; urgent?: boolean };

async function Overview() {
  const d = await getDashboard();
  const groups: { title: string; figures: Figure[] }[] = [
    {
      title: "Bookings",
      figures: [
        { label: "Booked today", value: String(d.bookingsToday) },
        { label: "Open now", value: String(d.openBookings), href: "/bookings?filter=open" },
        {
          label: "Finding a worker",
          value: String(d.findingWorker),
          href: "/bookings?filter=requested",
          urgent: d.findingWorker > 0,
        },
        {
          label: "Last 7 days",
          value: `${d.completedLast7Days} done`,
          hint: `${d.cancelledLast7Days} cancelled`,
        },
      ],
    },
    {
      title: "Money, last 30 days",
      figures: [
        { label: "Collected", value: formatInr(d.collectedLast30Days), hint: "After refunds", href: "/payments" },
        { label: "Commission", value: formatInr(d.commissionLast30Days) },
      ],
    },
    {
      title: "People",
      figures: [
        { label: "Workers online", value: String(d.workersOnlineNow), hint: `of ${d.approvedWorkers} approved` },
        {
          label: "Waiting for review",
          value: String(d.workersAwaitingReview),
          href: "/workers",
          urgent: d.workersAwaitingReview > 0,
        },
        { label: "Customers", value: String(d.customers) },
      ],
    },
    {
      title: "Support",
      figures: [
        { label: "Open tickets", value: String(d.openSupportTickets), href: "/support" },
        {
          label: "Safety, open",
          value: String(d.openSafetyTickets),
          href: "/support",
          urgent: d.openSafetyTickets > 0,
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {d.openSafetyTickets > 0 ? (
        <p className="rounded-lg border border-danger-soft-line bg-danger-soft p-3 text-sm text-danger-soft-ink">
          <span className="font-medium">
            {d.openSafetyTickets} open safety {d.openSafetyTickets === 1 ? "report" : "reports"}.
          </span>{" "}
          <Link href="/support" className="underline underline-offset-4">
            Open the support inbox
          </Link>
        </p>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g.title} className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-4 font-semibold">{g.title}</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
              {g.figures.map((f) => (
                <div key={f.label}>
                  <dt className="text-ink-subtle">{f.label}</dt>
                  <dd className={`mt-0.5 text-2xl font-semibold tabular-nums ${f.urgent ? "text-danger" : ""}`}>
                    {f.href ? (
                      <Link href={f.href} className="underline-offset-4 hover:underline">
                        {f.value}
                      </Link>
                    ) : (
                      f.value
                    )}
                  </dd>
                  {f.hint ? <dd className="text-xs text-ink-subtle tabular-nums">{f.hint}</dd> : null}
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <section className="rounded-xl border border-line bg-surface p-5" aria-labelledby="days-heading">
        <h2 id="days-heading" className="mb-3 font-semibold">
          Last 14 days
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-ink-subtle">
              <tr>
                <th className="py-2 pr-4 font-medium">Day</th>
                <th className="py-2 pr-4 text-right font-medium">Booked</th>
                <th className="py-2 pr-4 text-right font-medium">Completed</th>
                <th className="py-2 text-right font-medium">Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {d.last14Days.toReversed().map((day) => (
                <tr key={day.date}>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums">{day.booked}</td>
                  <td className="py-2 pr-4 text-right tabular-nums">{day.completed}</td>
                  <td className="py-2 text-right tabular-nums">{formatInr(day.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

async function ServerStatus() {
  const health = await getSystemHealth().catch(() => null);
  if (!health) {
    return <span className="text-sm font-semibold text-danger">Backend unreachable ({API_URL})</span>;
  }
  return (
    <span className="text-sm text-ink-subtle">
      Backend{" "}
      <span className={health.status === "UP" ? "font-semibold text-success" : "font-semibold text-danger"}>
        {health.status}
      </span>{" "}
      · v{health.version}
    </span>
  );
}
