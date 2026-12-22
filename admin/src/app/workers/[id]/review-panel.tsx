"use client";

import { useActionState, useState } from "react";

import { approveAction, type ReviewState, rejectAction } from "./actions";

const REASONS = [
  "ID photo is blurry or cut off. Please upload a clear photo of the full document.",
  "Name on the ID doesn’t match the name you entered.",
  "This document isn’t an accepted ID. Please upload Aadhaar, voter ID or a driving licence.",
];

export function ReviewPanel({ workerId, canApprove, canReject }: { workerId: string; canApprove: boolean; canReject: boolean }) {
  const [approveState, approve, approving] = useActionState<ReviewState, FormData>(
    approveAction.bind(null, workerId),
    {},
  );
  const [rejectState, reject, rejecting] = useActionState<ReviewState, FormData>(rejectAction.bind(null, workerId), {});
  const [reason, setReason] = useState("");
  const busy = approving || rejecting;

  return (
    <section className="space-y-5 card p-5" aria-labelledby="review-heading">
      <h2 id="review-heading" className="font-semibold">
        Review
      </h2>

      {canApprove ? (
        <form action={approve} className="space-y-2">
          <p className="text-sm text-ink-muted">
            Approve once the ID is genuine, readable and the name matches. The worker can then receive jobs.
          </p>
          <button
            disabled={busy}
            className="btn bg-success-solid text-white hover:bg-success-solid-hover">
            {approving ? "Approving…" : "Approve worker"}
          </button>
          {approveState.error ? (
            <p role="alert" className="text-sm text-danger">
              {approveState.error}
            </p>
          ) : null}
        </form>
      ) : null}

      {canReject ? (
        <form action={reject} className="space-y-2 border-t border-line-subtle pt-5">
          <label htmlFor="reason" className="block text-sm font-medium">
            Reject with a reason
          </label>
          <p className="text-sm text-ink-muted">The worker sees this message in the app and can fix and resubmit.</p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className="rounded-full border border-line-strong px-3 py-1 text-xs text-ink hover:border-accent">
                {r.split(".")[0]}
              </button>
            ))}
          </div>
          <textarea
            id="reason"
            name="reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            aria-invalid={!!rejectState.error}
            className="field"
          />
          <button
            disabled={busy}
            className="btn btn-danger">
            {rejecting ? "Rejecting…" : "Reject"}
          </button>
          {rejectState.error ? (
            <p role="alert" className="text-sm text-danger">
              {rejectState.error}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
