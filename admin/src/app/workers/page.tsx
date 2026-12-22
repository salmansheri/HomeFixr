import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listWorkers, type VerificationStatus } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { EmptyState, FilterTabs, Loading, Pagination } from "../ui";
import { RefreshButton } from "../refresh-button";
import { STATUSES, StatusBadge } from "./status";

export const metadata: Metadata = { title: "Workers · HomeFixr Admin" };

export default function WorkersPage({ searchParams }: PageProps<"/workers">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Workers</h1>
        <RefreshButton />
      </div>
      <Suspense fallback={<Loading />}>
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
      <FilterTabs tabs={STATUSES.map((s) => ({ ...s, href: `/workers?status=${s.value}` }))} current={status} />

      {data.items.length === 0 ? (
        <EmptyState>
          {status === "PENDING" ? "No one is waiting for review." : "No workers here yet."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-surface-muted text-xs text-ink-subtle">
              <tr>
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Phone</th>
                <th className="px-4 py-2.5 font-medium">Skills</th>
                <th className="px-4 py-2.5 font-medium">Experience</th>
                <th className="px-4 py-2.5 font-medium">Submitted</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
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

      <Pagination data={data} noun="workers" href={(p) => `/workers?status=${status}&page=${p}`} />
    </div>
  );
}
