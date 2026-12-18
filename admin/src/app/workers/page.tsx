import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listWorkers, type VerificationStatus } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { RefreshButton } from "../refresh-button";
import { STATUSES, StatusBadge } from "./status";

export const metadata: Metadata = { title: "Workers · HomeFixr Admin" };

export default function WorkersPage({ searchParams }: PageProps<"/workers">) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Workers</h1>
        <RefreshButton />
      </div>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <WorkerList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function parseStatus(v: string | string[] | undefined): VerificationStatus {
  return STATUSES.some((s) => s.value === v) ? (v as VerificationStatus) : "PENDING";
}

async function WorkerList({ searchParams }: { searchParams: PageProps<"/workers">["searchParams"] }) {
  const params = await searchParams;
  const status = parseStatus(params.status);
  const page = Math.max(0, Number(params.page) || 0);
  const data = await listWorkers(status, page);

  return (
    <div className="space-y-4">
      <nav className="flex gap-1 border-b border-line" aria-label="Filter by status">
        {STATUSES.map((s) => (
          <Link
            key={s.value}
            href={`/workers?status=${s.value}`}
            aria-current={s.value === status ? "page" : undefined}
            className="-mb-px border-b-2 border-transparent px-3 py-2 text-sm text-ink-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink">
            {s.label}
          </Link>
        ))}
      </nav>

      {data.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-ink-subtle">
          {status === "PENDING" ? "No one is waiting for review." : "No workers here yet."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-ink-subtle">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Skills</th>
                <th className="px-4 py-3 font-medium">Experience</th>
                <th className="px-4 py-3 font-medium">Submitted</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {data.items.map((w) => (
                <tr key={w.userId} className="hover:bg-surface-muted">
                  <td className="px-4 py-3">
                    <Link href={`/workers/${w.userId}`} className="font-medium underline-offset-4 hover:underline">
                      {w.fullName ?? "Unnamed"}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatPhone(w.phone)}</td>
                  <td className="px-4 py-3">{w.skills.map((s) => s.name).join(", ")}</td>
                  <td className="px-4 py-3 tabular-nums">
                    {w.experienceYears} {w.experienceYears === 1 ? "year" : "years"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(w.submittedAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={w.verificationStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-subtle">
            Page {data.page + 1} of {data.totalPages} · {data.totalItems} workers
          </span>
          <div className="flex gap-3">
            {data.page > 0 ? (
              <Link href={`/workers?status=${status}&page=${data.page - 1}`} className="font-medium underline">
                Previous
              </Link>
            ) : null}
            {data.page + 1 < data.totalPages ? (
              <Link href={`/workers?status=${status}&page=${data.page + 1}`} className="font-medium underline">
                Next
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
