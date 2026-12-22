"use client";

import { useActionState } from "react";

import type { BookingCandidate } from "@/lib/api";

import { cancelAction, type ManageState, reassignAction } from "./actions";

/** Assign/reassign a worker and cancel the booking. Server actions refresh the page on success. */
export function ManagePanel({
  bookingId,
  currentWorkerId,
  candidates,
  canReassign,
}: {
  bookingId: string;
  currentWorkerId: string | null;
  candidates: BookingCandidate[];
  canReassign: boolean;
}) {
  const [assignState, assign, assigning] = useActionState<ManageState, FormData>(
    reassignAction.bind(null, bookingId),
    {},
  );
  const [cancelState, cancel, cancelling] = useActionState<ManageState, FormData>(
    cancelAction.bind(null, bookingId),
    {},
  );
  const busy = assigning || cancelling;
  const others = candidates.filter((c) => c.workerId !== currentWorkerId);

  return (
    <section className="space-y-5 card p-5" aria-labelledby="manage-heading">
      <h2 id="manage-heading" className="font-semibold">
        Manage
      </h2>

      {canReassign ? (
        <form action={assign} className="space-y-2">
          <label htmlFor="workerId" className="block text-sm font-medium">
            {currentWorkerId ? "Reassign to another worker" : "Assign a worker"}
          </label>
          <p className="text-sm text-ink-muted">
            Approved workers with this skill whose area covers the address, nearest first.
            {currentWorkerId ? " The current worker is told the job moved." : ""}
          </p>
          {others.length === 0 ? (
            <p className="text-sm text-ink-subtle">No other worker covers this address.</p>
          ) : (
            <>
              <select
                id="workerId"
                name="workerId"
                defaultValue=""
                className="field">
                <option value="" disabled>
                  Choose a worker…
                </option>
                {others.map((c) => (
                  <option key={c.workerId} value={c.workerId}>
                    {c.fullName ?? "Unnamed"} · {c.distanceKm.toFixed(1)} km · {c.available ? "online" : "offline"}
                    {c.busy ? " · busy at this time" : ""}
                  </option>
                ))}
              </select>
              <button
                disabled={busy}
                className="btn btn-primary">
                {assigning ? "Saving…" : currentWorkerId ? "Reassign" : "Assign"}
              </button>
            </>
          )}
          {assignState.error ? (
            <p role="alert" className="text-sm text-danger">
              {assignState.error}
            </p>
          ) : null}
        </form>
      ) : null}

      <form action={cancel} className={`space-y-2 ${canReassign ? "border-t border-line-subtle pt-5" : ""}`}>
        <label htmlFor="cancel-reason" className="block text-sm font-medium">
          Cancel booking
        </label>
        <p className="text-sm text-ink-muted">The customer and any assigned worker are notified with this reason.</p>
        <textarea
          id="cancel-reason"
          name="reason"
          rows={2}
          maxLength={300}
          aria-invalid={!!cancelState.error}
          placeholder="E.g. Customer called to cancel"
          className="field"
        />
        <button
          disabled={busy}
          className="btn btn-danger">
          {cancelling ? "Cancelling…" : "Cancel booking"}
        </button>
        {cancelState.error ? (
          <p role="alert" className="text-sm text-danger">
            {cancelState.error}
          </p>
        ) : null}
      </form>
    </section>
  );
}
