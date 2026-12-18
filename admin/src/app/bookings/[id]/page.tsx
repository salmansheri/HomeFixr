import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ApiError, getBooking, getBookingCandidates, type AdminBooking } from "@/lib/api";
import { formatDateTime, formatInr, formatPhone } from "@/lib/format";

import { LiveRefresh } from "../../live-refresh";
import { actorLabel, BookingBadge, bookingStatusLabel, whenLabel } from "../status";
import { ManagePanel } from "./manage-panel";

export const metadata: Metadata = { title: "Booking · HomeFixr Admin" };

export default function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/bookings" className="inline-block text-sm text-ink-muted underline-offset-4 hover:underline">
        ← All bookings
      </Link>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <BookingDetail params={params} />
      </Suspense>
    </div>
  );
}

const OFFER_LABEL: Record<AdminBooking["offers"][number]["status"], string> = {
  OFFERED: "Waiting",
  DECLINED: "Declined",
  EXPIRED: "No answer",
  ACCEPTED: "Accepted",
  WITHDRAWN: "Withdrawn",
};

const CANCELLED_BY: Record<NonNullable<AdminBooking["cancelledBy"]>, string> = {
  CUSTOMER: "Cancelled by the customer",
  WORKER: "Cancelled by the worker",
  ADMIN: "Cancelled by HomeFixr",
  SYSTEM: "Cancelled automatically",
};

async function BookingDetail({ params }: { params: PageProps<"/bookings/[id]">["params"] }) {
  const { id } = await params;
  const booking = await getBooking(id).catch((err) => {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  });
  const open = booking.status !== "COMPLETED" && booking.status !== "CANCELLED";
  const canReassign = ["REQUESTED", "ACCEPTED", "ON_THE_WAY"].includes(booking.status);
  const candidates = canReassign ? await getBookingCandidates(id) : [];
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${booking.latitude},${booking.longitude}`;

  return (
    <div className="space-y-6">
      <LiveRefresh bookingId={booking.id} />
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{booking.serviceName}</h1>
          <BookingBadge status={booking.status} />
        </div>
        <p className="text-sm text-ink-muted">
          Booked {formatDateTime(booking.createdAt)} · {whenLabel(booking.scheduledFor)}
          {booking.status === "REQUESTED" ? ` · dispatch round ${booking.dispatchRound}` : ""}
        </p>
      </header>

      {booking.status === "CANCELLED" ? (
        <p className="rounded-lg border border-danger-soft-line bg-danger-soft p-3 text-sm text-danger-soft-ink">
          <span className="font-medium">{CANCELLED_BY[booking.cancelledBy ?? "SYSTEM"]}</span>
          {booking.cancelReason ? `: ${booking.cancelReason}` : "."}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="mb-3 font-semibold">Details</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Row label="Customer">
                {booking.customerName ?? "Unnamed"}
                <div className="text-ink-muted tabular-nums">{formatPhone(booking.customerPhone)}</div>
              </Row>
              <Row label="Worker">
                {booking.workerId ? (
                  <>
                    <Link href={`/workers/${booking.workerId}`} className="underline underline-offset-4">
                      {booking.workerName ?? "Unnamed"}
                    </Link>
                    {booking.workerPhone ? (
                      <div className="text-ink-muted tabular-nums">{formatPhone(booking.workerPhone)}</div>
                    ) : null}
                  </>
                ) : (
                  <span className="text-ink-subtle">Not assigned</span>
                )}
              </Row>
              <Row label="Price">
                {formatInr(booking.basePrice)} {booking.priceUnit === "HOUR" ? "per hour" : "per visit"}
              </Row>
              <Row label="When">{whenLabel(booking.scheduledFor)}</Row>
              <Row label={`Address (${booking.addressLabel.toLowerCase()})`}>
                <a href={mapUrl} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                  {booking.addressLine}
                </a>
              </Row>
              {booking.note ? <Row label="Customer’s note">{booking.note}</Row> : null}
            </dl>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Timeline</h2>
            <ol className="space-y-3 text-sm">
              {booking.timeline.map((e, i) => (
                <li key={i} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-3">
                  <span className="whitespace-nowrap text-ink-subtle tabular-nums">{formatDateTime(e.at)}</span>
                  <span>
                    <span className="font-medium">{bookingStatusLabel(e.status)}</span>
                    <span className="text-ink-muted"> · {actorLabel(e.actor)}</span>
                    {e.note ? <span className="block text-ink-muted">{e.note}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-5">
            <h2 className="font-semibold">Dispatch</h2>
            {booking.offers.length === 0 ? (
              <p className="text-sm text-ink-subtle">No worker has been offered this booking.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-ink-subtle">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Worker</th>
                      <th className="py-2 pr-4 font-medium">Distance</th>
                      <th className="py-2 pr-4 font-medium">Round</th>
                      <th className="py-2 pr-4 font-medium">Answer</th>
                      <th className="py-2 font-medium">Offered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle">
                    {booking.offers.map((o) => (
                      <tr key={o.workerId}>
                        <td className="py-2 pr-4">
                          <Link href={`/workers/${o.workerId}`} className="underline-offset-4 hover:underline">
                            {o.workerName ?? "Unnamed"}
                          </Link>
                        </td>
                        <td className="py-2 pr-4 tabular-nums">{o.distanceKm.toFixed(1)} km</td>
                        <td className="py-2 pr-4 tabular-nums">{o.round}</td>
                        <td className="py-2 pr-4">{OFFER_LABEL[o.status]}</td>
                        <td className="py-2 whitespace-nowrap tabular-nums">{formatDateTime(o.offeredAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <div>
          {open ? (
            <ManagePanel
              key={`${booking.status}-${booking.workerId}`}
              bookingId={booking.id}
              currentWorkerId={booking.workerId}
              candidates={candidates}
              canReassign={canReassign}
            />
          ) : (
            <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-muted">
              This booking is {bookingStatusLabel(booking.status).toLowerCase()}. Nothing more to manage.
            </p>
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
