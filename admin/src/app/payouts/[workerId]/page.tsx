import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getWorker, getWorkerLedger } from "@/lib/api";
import { formatDateTime, formatInr, formatPhone } from "@/lib/format";

import { PayoutForm } from "../../payments/forms";
import { LEDGER_LABEL } from "../../payments/status";

export const metadata: Metadata = { title: "Worker payouts · HomeFixr Admin" };

export default function WorkerPayoutsPage({ params }: PageProps<"/payouts/[workerId]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/payouts" className="inline-block text-sm text-ink-muted underline-offset-4 hover:underline">
        ← All payouts
      </Link>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Ledger params={params} />
      </Suspense>
    </div>
  );
}

async function Ledger({ params }: { params: PageProps<"/payouts/[workerId]">["params"] }) {
  const { workerId } = await params;
  const notFoundOn = (err: unknown) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  };
  const [ledger, worker] = await Promise.all([getWorkerLedger(workerId).catch(notFoundOn), getWorker(workerId).catch(notFoundOn)]);
  const b = ledger.balance;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">{worker.fullName ?? "Unnamed worker"}</h1>
        <p className="text-sm text-ink-muted tabular-nums">
          {formatPhone(worker.phone)} ·{" "}
          <Link href={`/workers/${workerId}`} className="underline underline-offset-4">
            Worker profile
          </Link>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <p className="text-sm text-ink-subtle">{b > 0 ? "HomeFixr owes this worker" : b < 0 ? "This worker owes HomeFixr" : "Balance"}</p>
            <p className="mt-0.5 text-3xl font-semibold tabular-nums">{b === 0 ? "Settled" : formatInr(Math.abs(b))}</p>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Ledger</h2>
            {ledger.entries.length === 0 ? (
              <p className="text-sm text-ink-subtle">No entries yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-ink-subtle">
                    <tr>
                      <th className="py-2 pr-4 font-medium">When</th>
                      <th className="py-2 pr-4 font-medium">Entry</th>
                      <th className="py-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle">
                    {ledger.entries.map((e) => (
                      <tr key={e.id}>
                        <td className="py-2 pr-4 align-top whitespace-nowrap text-ink-subtle tabular-nums">
                          {formatDateTime(e.createdAt)}
                        </td>
                        <td className="py-2 pr-4">
                          <span className="font-medium">{LEDGER_LABEL[e.type]}</span>
                          {e.note || e.reference ? (
                            <span className="block text-ink-muted">
                              {[e.note, e.reference ? `Ref ${e.reference}` : null].filter(Boolean).join(" · ")}
                            </span>
                          ) : null}
                          {e.bookingId ? (
                            <Link href={`/bookings/${e.bookingId}`} className="text-xs text-ink-subtle underline underline-offset-4">
                              Booking
                            </Link>
                          ) : null}
                        </td>
                        <td
                          className={`py-2 text-right align-top whitespace-nowrap tabular-nums ${e.amount > 0 ? "text-success" : ""}`}>
                          {e.amount > 0 ? "+" : "−"}
                          {formatInr(Math.abs(e.amount))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-ink-subtle">The latest 100 entries. Positive amounts add to what HomeFixr owes.</p>
          </section>
        </div>

        <section className="h-fit rounded-xl border border-line bg-surface p-5">
          <PayoutForm key={b} workerId={workerId} balance={b} />
        </section>
      </div>
    </div>
  );
}
