import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getTicket } from "@/lib/api";
import { formatDateTime, formatPhone } from "@/lib/format";

import { BackLink, Loading, Row } from "../../ui";
import { TicketActions } from "../forms";
import { CategoryText, SOURCE_LABEL, TicketBadge } from "../labels";

export const metadata: Metadata = { title: "Ticket · HomeFixr Admin" };

export default function TicketPage({ params }: PageProps<"/support/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BackLink href="/support">Support inbox</BackLink>
      <Suspense fallback={<Loading />}>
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
          <h1 className="text-2xl font-semibold tracking-tight">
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
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Row label="From">
                {t.userName ?? "Unnamed"}
                <div className="text-ink-muted tabular-nums">{formatPhone(t.userPhone)}</div>
              </Row>
              <Row label="Assigned to">{t.assigneeName ?? <span className="text-ink-subtle">Nobody yet</span>}</Row>
              {t.bookingId ? (
                <Row label="Booking">
                  <Link href={`/bookings/${t.bookingId}`} className="text-link underline-offset-4 hover:underline">
                    Open the booking
                  </Link>
                </Row>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-xs text-ink-subtle">What they said</dt>
                <dd className="mt-1 whitespace-pre-wrap">{t.description}</dd>
              </div>
              {t.resolution ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-ink-subtle">Resolution{t.resolvedAt ? `, ${formatDateTime(t.resolvedAt)}` : ""}</dt>
                  <dd className="mt-1 whitespace-pre-wrap">{t.resolution}</dd>
                </div>
              ) : null}
            </dl>
          </section>

        </div>

        <div>
          {t.status === "RESOLVED" ? (
            <p className="card p-5 text-sm text-ink-muted">
              Resolved by {t.assigneeName ?? "an admin"}. Nothing more to do.
            </p>
          ) : (
            <section className="card p-5">
              <TicketActions key={t.status} ticketId={t.id} assignedToSomeone={t.assigneeId != null} />
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
