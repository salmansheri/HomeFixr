import Link from "next/link";
import { Suspense } from "react";

import { API_URL, getDashboard, getSystemHealth } from "@/lib/api";
import { formatInr } from "@/lib/format";

import { Loading } from "./ui";
import { DayChart, DayTable } from "./day-chart";
import { LiveRefresh } from "./live-refresh";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <LiveRefresh />
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <Suspense fallback={<span className="text-sm text-ink-subtle">Checking the backend…</span>}>
          <ServerStatus />
        </Suspense>
      </div>
      <Suspense fallback={<Loading />}>
        <Overview />
      </Suspense>
    </div>
  );
}

type Figure = { label: string; value: string; hint?: string; href?: string; tone?: "warning" | "danger" };

async function Overview() {
  const d = await getDashboard();
  const bookings: Figure[] = [
    { label: "Booked today", value: String(d.bookingsToday) },
    { label: "Open now", value: String(d.openBookings), href: "/bookings?filter=open" },
    {
      label: "Finding a worker",
      value: String(d.findingWorker),
      href: "/bookings?filter=requested",
      tone: d.findingWorker > 0 ? "warning" : undefined,
    },
    { label: "Last 7 days", value: `${d.completedLast7Days} done`, hint: `${d.cancelledLast7Days} cancelled` },
  ];
  const groups: { title: string; figures: Figure[] }[] = [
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
          tone: d.workersAwaitingReview > 0 ? "warning" : undefined,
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
          tone: d.openSafetyTickets > 0 ? "danger" : undefined,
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

      <section aria-label="Bookings" className="card overflow-hidden">
        {/* The 1px gaps show the line colour, so the dividers hold at two and four columns. */}
        <dl className="grid grid-cols-2 gap-px bg-line lg:grid-cols-4">
          {bookings.map((f) => (
            <div key={f.label} className="bg-surface p-5">
              <dt className="text-sm text-ink-muted">{f.label}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
                <Value figure={f} />
              </dd>
              {f.hint ? <dd className="mt-0.5 text-xs text-ink-subtle tabular-nums">{f.hint}</dd> : null}
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="card p-5" aria-labelledby="days-heading">
          <h2 id="days-heading" className="mb-3 font-semibold">
            Last 14 days
          </h2>
          <DayChart days={d.last14Days} />
          <DayTable days={d.last14Days} />
        </section>

        <div className="card divide-y divide-line">
          {groups.map((g) => (
            <section key={g.title} className="p-5">
              <h2 className="mb-3 font-semibold">{g.title}</h2>
              <dl className="space-y-2.5 text-sm">
                {g.figures.map((f) => (
                  <div key={f.label} className="flex items-baseline justify-between gap-4">
                    <dt className="text-ink-muted">
                      {f.label}
                      {f.hint ? <span className="block text-xs text-ink-subtle tabular-nums">{f.hint}</span> : null}
                    </dt>
                    <dd className="text-base font-semibold tabular-nums">
                      <Value figure={f} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

function Value({ figure: f }: { figure: Figure }) {
  const tone = f.tone === "danger" ? "text-danger" : f.tone === "warning" ? "text-warning-soft-ink" : f.href ? "text-link" : "";
  return f.href ? (
    <Link href={f.href} className={`rounded underline-offset-4 hover:underline ${tone}`}>
      {f.value}
    </Link>
  ) : (
    f.value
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
