import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listWorkerBalances } from "@/lib/api";
import { formatDateTime, formatInr, formatPhone } from "@/lib/format";

import { EmptyState, Loading, Pagination } from "../ui";

export const metadata: Metadata = { title: "Payouts · HomeFixr Admin" };

export default function PayoutsPage({ searchParams }: PageProps<"/payouts">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Payouts</h1>
        <p className="text-sm text-ink-muted">
          What HomeFixr owes each worker from online payments, less commission they owe on cash jobs. Pay workers
          outside the app, then record it on their page.
        </p>
      </header>
      <Suspense fallback={<Loading />}>
        <Balances searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Balances({ searchParams }: { searchParams: PageProps<"/payouts">["searchParams"] }) {
  const params = await searchParams;
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listWorkerBalances(page);

  if (data.items.length === 0) {
    return (
      <EmptyState>
        No worker has been paid for a job yet.
      </EmptyState>
    );
  }
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-surface-muted text-xs text-ink-subtle">
            <tr>
              <th className="px-4 py-2.5 font-medium">Worker</th>
              <th className="px-4 py-2.5 text-right font-medium">Balance</th>
              <th className="px-4 py-2.5 font-medium">Last payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {data.items.map((w) => (
              <tr key={w.workerId} className="hover:bg-surface-muted">
                <td className="px-4 py-3">
                  <Link href={`/payouts/${w.workerId}`} className="font-medium underline-offset-4 hover:underline">
                    {w.fullName ?? "Unnamed"}
                  </Link>
                  <div className="text-xs whitespace-nowrap text-ink-subtle tabular-nums">{formatPhone(w.phone)}</div>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                  <BalanceText balance={w.balance} />
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {w.lastPayoutAt ? formatDateTime(w.lastPayoutAt) : <span className="text-ink-subtle">Never</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination data={data} noun="workers" href={(p) => `/payouts?page=${p}`} />
    </div>
  );
}

/** Who owes whom, in words as well as sign. */
function BalanceText({ balance }: { balance: number }) {
  if (balance === 0) return <span className="text-ink-subtle">Settled</span>;
  return (
    <>
      <span className="font-medium">{formatInr(Math.abs(balance))}</span>
      <div className="text-xs text-ink-subtle">{balance > 0 ? "HomeFixr owes" : "Worker owes"}</div>
    </>
  );
}
