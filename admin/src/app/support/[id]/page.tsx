import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getTicket } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { TicketActions } from "../forms";
import { CategoryText, SOURCE_LABEL, TicketBadge } from "../labels";

export const metadata: Metadata = { title: "Ticket · HomeFixr Admin" };

export default function TicketPage({ params }: PageProps<"/support/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/support" className="text-sm text-ink-muted underline-offset-4 hover:underline">
        ← Support inbox
      </Link>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <TicketDetail params={params} />
      </Suspense>
    </div>
  );
}

async function TicketDetail({ params }: { params: PageProps<"/support/[id]">["params"] }) {
  const { id } = await params;
  const t = await getTicket(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });
  const urgent = t.source === "SOS" || t.category === "SAFETY";

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">
            #{t.number} · <CategoryText category={t.category} source={t.source} />
          </h1>
          <TicketBadge status={t.status} />
        </div>
        <p className="text-sm text-ink-muted">
          {SOURCE_LABEL[t.source]} · opened {formatDateTime(t.createdAt)}
        </p>
      </header>

      {urgent && t.status !== "RESOLVED" ? (
        <p className="rounded-lg border border-danger-soft-line bg-danger-soft p-3 text-sm text-danger-soft-ink">
          <span className="font-medium">Safety report.</span> Call the user now on{" "}
          <a href={`tel:${t.userPhone}`} className="font-medium underline tabular-nums">
            {formatPhone(t.userPhone)}
          </a>
          .
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Row label="From">
                {t.userName ?? "Unnamed"}
                <div className="text-ink-muted tabular-nums">{formatPhone(t.userPhone)}</div>
              </Row>
              <Row label="Assigned to">{t.assigneeName ?? <span className="text-ink-subtle">Nobody yet</span>}</Row>
              {t.bookingId ? (
                <Row label="Booking">
                  <Link href={`/bookings/${t.bookingId}`} className="underline underline-offset-4">
                    Open the booking
                  </Link>
                </Row>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-ink-subtle">What they said</dt>
                <dd className="mt-0.5 whitespace-pre-wrap">{t.description}</dd>
              </div>
              {t.resolution ? (
                <div className="sm:col-span-2">
                  <dt className="text-ink-subtle">Resolution{t.resolvedAt ? `, ${formatDateTime(t.resolvedAt)}` : ""}</dt>
                  <dd className="mt-0.5 whitespace-pre-wrap">{t.resolution}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          {t.transcript.length > 0 ? (
            <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
              <h2 className="font-semibold">Chat with the assistant</h2>
              <ol className="space-y-3 text-sm">
                {t.transcript.map((m) => (
                  <li key={m.id} className="grid gap-1 sm:grid-cols-[7rem_1fr] sm:gap-3">
                    <span className="text-ink-subtle">
                      {m.role === "USER" ? "User" : "Assistant"}
                      <span className="block text-xs tabular-nums">{formatDateTime(m.createdAt)}</span>
                    </span>
                    <span className={m.role === "USER" ? "font-medium" : "text-ink-muted"}>
                      {m.content}
                      {m.feedback != null ? (
                        <span className="ml-2 text-xs text-ink-subtle">
                          ({m.feedback > 0 ? "rated helpful" : "rated not helpful"})
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>

        <div>
          {t.status === "RESOLVED" ? (
            <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-muted">
              Resolved by {t.assigneeName ?? "an admin"}. Nothing more to do.
            </p>
          ) : (
            <section className="rounded-xl border border-line bg-surface p-5">
              <TicketActions key={t.status} ticketId={t.id} assignedToSomeone={t.assigneeId != null} />
            </section>
          )}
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
