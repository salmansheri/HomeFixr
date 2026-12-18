import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getWorker } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { StatusBadge } from "../status";
import { ReviewPanel } from "./review-panel";

export const metadata: Metadata = { title: "Worker · HomeFixr Admin" };

export default function WorkerPage({ params }: PageProps<"/workers/[id]">) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/workers" className="inline-block text-sm text-ink-muted underline-offset-4 hover:underline">
        ← All workers
      </Link>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <WorkerDetail params={params} />
      </Suspense>
    </div>
  );
}

async function WorkerDetail({ params }: { params: PageProps<"/workers/[id]">["params"] }) {
  const { id } = await params;
  const worker = await getWorker(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${worker.baseLatitude},${worker.baseLongitude}`;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center gap-4">
        {worker.profilePhotoId ? (
          // eslint-disable-next-line @next/next/no-img-element -- private file served through /files, not optimisable
          <img
            src={`/files/${worker.profilePhotoId}`}
            alt=""
            className="size-16 rounded-full border border-line object-cover"
          />
        ) : null}
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{worker.fullName ?? "Unnamed worker"}</h1>
            <StatusBadge status={worker.verificationStatus} />
          </div>
          <p className="text-sm text-ink-muted">
            {formatPhone(worker.phone)} · submitted {formatDateTime(worker.submittedAt)}
            {worker.reviewedAt ? ` · reviewed ${formatDateTime(worker.reviewedAt)}` : ""}
          </p>
        </div>
      </header>

      {worker.verificationStatus === "REJECTED" && worker.rejectionReason ? (
        <p className="rounded-lg border border-danger-soft-line bg-danger-soft p-3 text-sm text-danger-soft-ink">
          <span className="font-medium">Rejected:</span> {worker.rejectionReason}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="space-y-2 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">ID document</h2>
            <p className="text-sm text-ink-muted">Check that the name matches and the document is readable.</p>
            <a href={`/files/${worker.idDocumentId}`} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element -- private file served through /files */}
              <img
                src={`/files/${worker.idDocumentId}`}
                alt={`ID document of ${worker.fullName ?? "worker"}`}
                className="max-h-[28rem] w-full rounded-lg border border-line bg-surface-muted object-contain"
              />
            </a>
            <p className="text-xs text-ink-subtle">
              PDF documents don’t preview here.{" "}
              <a href={`/files/${worker.idDocumentId}`} target="_blank" rel="noreferrer" className="underline">
                Open the file
              </a>
              .
            </p>
          </section>

          {worker.photoIds.length > 0 ? (
            <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Work photos</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {worker.photoIds.map((pid) => (
                  <a key={pid} href={`/files/${pid}`} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element -- private file served through /files */}
                    <img
                      src={`/files/${pid}`}
                      alt="Work photo"
                      className="aspect-square w-full rounded-lg border border-line object-cover"
                    />
                  </a>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="space-y-3 text-sm">
              <Row label="Skills">{worker.skills.map((s) => s.name).join(", ")}</Row>
              <Row label="Experience">
                {worker.experienceYears} {worker.experienceYears === 1 ? "year" : "years"}
              </Row>
              <Row label="Works within">{worker.serviceRadiusKm} km</Row>
              <Row label="Starts from">
                <a href={mapUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  {worker.baseLatitude.toFixed(5)}, {worker.baseLongitude.toFixed(5)}
                </a>
              </Row>
              {worker.bio ? <Row label="About">{worker.bio}</Row> : null}
            </dl>
          </section>

          <ReviewPanel
            key={worker.verificationStatus}
            workerId={worker.userId}
            canApprove={worker.verificationStatus === "PENDING"}
            canReject={worker.verificationStatus !== "REJECTED"}
          />
        </div>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-ink-subtle">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
