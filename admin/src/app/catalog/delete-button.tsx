"use client";

import { useActionState, useState } from "react";

import type { FormState } from "./actions";

/** Two-step delete: the first click asks, the second deletes. Shows the server's reason if it refuses. */
export function DeleteButton({
  action,
  what,
  consequence,
}: {
  action: () => Promise<FormState>;
  what: string;
  consequence: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [state, submit, pending] = useActionState<FormState, FormData>(() => action(), {});

  return (
    <section className="space-y-3 rounded-xl border border-line bg-surface p-5" aria-labelledby="delete-heading">
      <h2 id="delete-heading" className="font-semibold">
        Delete {what}
      </h2>
      <p className="text-sm text-ink-muted">{consequence}</p>
      {confirming ? (
        <form action={submit} className="flex flex-wrap items-center gap-3">
          <button
            disabled={pending}
            className="rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50">
            {pending ? "Deleting…" : `Yes, delete ${what}`}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink">
            Keep it
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="rounded-lg border border-danger px-4 py-2 text-sm font-medium text-danger hover:bg-danger-hover-bg">
          Delete {what}…
        </button>
      )}
      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
    </section>
  );
}
