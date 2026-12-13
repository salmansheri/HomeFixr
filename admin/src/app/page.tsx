import Link from "next/link";
import { Suspense } from "react";

import { API_URL, getSystemHealth, listWorkers } from "@/lib/api";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink-subtle">Workers waiting for review</h2>
          <Suspense fallback={<p className="mt-2 text-ink-subtle">Loading…</p>}>
            <PendingCount />
          </Suspense>
        </section>
        <section className="rounded-xl border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-ink-subtle">Backend</h2>
          <Suspense fallback={<p className="mt-2 text-ink-subtle">Checking…</p>}>
            <ServerStatus />
          </Suspense>
        </section>
      </div>
    </div>
  );
}

async function PendingCount() {
  const page = await listWorkers("PENDING").catch(() => null);
  if (!page) return <p className="mt-2 text-danger">Couldn’t load the queue.</p>;
  return (
    <div className="mt-2 flex items-baseline justify-between">
      <span className="text-3xl font-semibold tabular-nums">{page.totalItems}</span>
      <Link href="/workers" className="text-sm font-medium underline underline-offset-4">
        {page.totalItems > 0 ? "Review now" : "Open queue"}
      </Link>
    </div>
  );
}

async function ServerStatus() {
  const health = await getSystemHealth().catch(() => null);

  if (!health) {
    return <p className="mt-2 font-semibold text-danger">Unreachable ({API_URL})</p>;
  }
  return (
    <p className="mt-2">
      <span className={health.status === "UP" ? "font-semibold text-success" : "font-semibold text-danger"}>
        {health.status}
      </span>{" "}
      <span className="text-sm text-ink-subtle">
        v{health.version} · {API_URL}
      </span>
    </p>
  );
}
