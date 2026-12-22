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
      className="btn btn-secondary">
      {pending ? "Refreshing…" : "Refresh"}
    </button>
  );
}
