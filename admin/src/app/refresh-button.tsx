"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Re-renders the current page with fresh server data. */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={pending}
      className="rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50">
      {pending ? "Refreshing…" : "Refresh"}
    </button>
  );
}
