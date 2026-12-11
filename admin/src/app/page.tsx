import { Suspense } from "react";

import { API_URL, getSystemHealth } from "@/lib/api";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-zinc-500">Backend</h2>
        <Suspense fallback={<p className="mt-2 text-zinc-500">Checking…</p>}>
          <ServerStatus />
        </Suspense>
      </section>
    </div>
  );
}

async function ServerStatus() {
  const health = await getSystemHealth().catch(() => null);

  if (!health) {
    return <p className="mt-2 font-semibold text-red-700">Unreachable ({API_URL})</p>;
  }
  return (
    <p className="mt-2">
      <span className={health.status === "UP" ? "font-semibold text-green-700" : "font-semibold text-red-700"}>
        {health.status}
      </span>{" "}
      <span className="text-sm text-zinc-500">
        v{health.version} · {API_URL}
      </span>
    </p>
  );
}
