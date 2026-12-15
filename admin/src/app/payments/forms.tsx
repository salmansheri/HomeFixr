"use client";

import { useActionState } from "react";

import { commissionAction, type FormState, payoutAction, refundAction } from "./actions";

const input =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 aria-invalid:border-danger";

function Feedback({ state, done }: { state: FormState; done: string }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  }
  return state.done ? (
    <p role="status" className="text-sm text-success">
      {done}
    </p>
  ) : null;
}

export function RefundForm({ paymentId, refundable, online }: { paymentId: string; refundable: number; online: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(refundAction.bind(null, paymentId), {});
  return (
    <form action={action} className="space-y-3" aria-labelledby="refund-heading">
      <h2 id="refund-heading" className="font-semibold">
        Refund
      </h2>
      <p className="text-sm text-ink-muted">
        {online
          ? "Goes back to the customer’s UPI or card through Razorpay."
          : "Cash payment: record it here and give the money back yourself."}{" "}
        The worker’s ledger loses their share.
      </p>
      <div className="space-y-1">
        <label htmlFor="refund-amount" className="block text-sm font-medium">
          Amount (₹)
        </label>
        <input
          id="refund-amount"
          name="amount"
          inputMode="decimal"
          placeholder={`Up to ${refundable}`}
          aria-invalid={!!state.error}
          className={`${input} tabular-nums`}
        />
        <p className="text-xs text-ink-subtle tabular-nums">Up to ₹{refundable} can still be refunded.</p>
      </div>
      <div className="space-y-1">
        <label htmlFor="refund-reason" className="block text-sm font-medium">
          Reason
        </label>
        <textarea
          id="refund-reason"
          name="reason"
          rows={2}
          maxLength={300}
          placeholder="E.g. Worker arrived two hours late"
          className={input}
        />
      </div>
      <button
        disabled={pending}
        className="rounded-lg border border-danger px-4 py-2 font-medium text-danger hover:bg-danger-hover-bg disabled:opacity-50">
        {pending ? "Refunding…" : "Refund"}
      </button>
      <Feedback state={state} done="Refund recorded." />
    </form>
  );
}

export function CommissionForm({ percent }: { percent: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(commissionAction, {});
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="percent" className="block text-sm font-medium">
        Commission
      </label>
      <div className="flex items-center gap-2">
        <input
          id="percent"
          name="percent"
          inputMode="decimal"
          defaultValue={percent}
          aria-invalid={!!state.error}
          aria-describedby="percent-help"
          className={`${input} w-24 tabular-nums`}
        />
        <span className="text-sm text-ink-muted">%</span>
        <button
          disabled={pending}
          className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      <p id="percent-help" className="text-xs text-ink-subtle">
        Taken from each payment. A change applies to payments made after it; paid ones keep their rate.
      </p>
      <Feedback state={state} done="Saved." />
    </form>
  );
}

export function PayoutForm({ workerId, balance }: { workerId: string; balance: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(payoutAction.bind(null, workerId), {});
  const owing = balance < 0;
  return (
    <form action={action} className="space-y-3" aria-labelledby="payout-heading">
      <h2 id="payout-heading" className="font-semibold">
        Record money moved
      </h2>
      <p className="text-sm text-ink-muted">
        For transfers made outside the app, e.g. UPI. This only updates the ledger; it doesn’t send money.
      </p>
      <fieldset className="space-y-2">
        <legend className="sr-only">Direction</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="type" value="PAYOUT" defaultChecked={!owing} className="accent-[var(--accent)]" />
          HomeFixr paid the worker
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="type" value="SETTLEMENT" defaultChecked={owing} className="accent-[var(--accent)]" />
          The worker paid HomeFixr
        </label>
      </fieldset>
      <div className="space-y-1">
        <label htmlFor="payout-amount" className="block text-sm font-medium">
          Amount (₹)
        </label>
        <input
          id="payout-amount"
          name="amount"
          inputMode="decimal"
          defaultValue={balance !== 0 ? Math.abs(balance) : ""}
          aria-invalid={!!state.error}
          className={`${input} tabular-nums`}
        />
      </div>
      <div className="space-y-1">
        <label htmlFor="payout-reference" className="block text-sm font-medium">
          Transfer reference <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input id="payout-reference" name="reference" maxLength={100} placeholder="UPI transaction ID" className={input} />
      </div>
      <div className="space-y-1">
        <label htmlFor="payout-note" className="block text-sm font-medium">
          Note <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input id="payout-note" name="note" maxLength={300} placeholder="E.g. Weekly payout" className={input} />
      </div>
      <button
        disabled={pending}
        className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50">
        {pending ? "Saving…" : "Record"}
      </button>
      <Feedback state={state} done="Recorded." />
    </form>
  );
}
