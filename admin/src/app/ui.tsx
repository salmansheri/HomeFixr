import Link from "next/link";
import type { ReactNode } from "react";

const TONES = {
  neutral: "bg-surface-muted text-ink-muted before:bg-ink-subtle",
  info: "bg-info-soft text-info-soft-ink before:bg-accent",
  success: "bg-success-soft text-success-soft-ink before:bg-success",
  warning: "bg-warning-soft text-warning-soft-ink before:bg-warning",
  danger: "bg-danger-soft text-danger-soft-ink before:bg-danger",
};

export type Tone = keyof typeof TONES;

/** Status pill: a coloured dot plus the label, so state never rests on colour alone. */
export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap before:size-1.5 before:rounded-full ${TONES[tone]}`}>
      {children}
    </span>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group -ml-1 inline-flex items-center gap-1 rounded text-sm font-medium text-ink-muted transition-colors hover:text-ink">
      <svg
        viewBox="0 0 20 20"
        className="size-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true">
        <path d="m12 5-5 5 5 5" />
      </svg>
      {children}
    </Link>
  );
}

export function FilterTabs({ tabs, current }: { tabs: { value: string; label: string; href: string }[]; current: string }) {
  return (
    <nav className="flex gap-1 overflow-x-auto [scrollbar-width:none] border-b border-line" aria-label="Filter by status">
      {tabs.map((t) => (
        <Link
          key={t.value}
          href={t.href}
          aria-current={t.value === current ? "page" : undefined}
          className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm text-ink-muted transition-colors -outline-offset-2 hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-link">
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center text-sm text-ink-muted">
      <svg
        viewBox="0 0 24 24"
        className="size-8 text-ink-subtle"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true">
        <path d="M3.5 13.5 6 5.5h12l2.5 8v5h-17v-5Z" />
        <path d="M3.5 13.5H8a4 4 0 0 0 8 0h4.5" />
      </svg>
      <p>{children}</p>
    </div>
  );
}

export function Pagination({
  data,
  noun,
  href,
}: {
  data: { page: number; totalPages: number; totalItems: number };
  noun: string;
  href: (page: number) => string;
}) {
  if (data.totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-ink-subtle tabular-nums">
        Page {data.page + 1} of {data.totalPages} · {data.totalItems} {noun}
      </span>
      <div className="flex gap-2">
        {data.page > 0 ? (
          <Link href={href(data.page - 1)} className="btn btn-secondary">
            Previous
          </Link>
        ) : null}
        {data.page + 1 < data.totalPages ? (
          <Link href={href(data.page + 1)} className="btn btn-secondary">
            Next
          </Link>
        ) : null}
      </div>
    </div>
  );
}

/** Placeholder while a page's data loads. */
export function Loading() {
  return (
    <div role="status" className="card space-y-4 p-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading…</span>
      {["w-1/3", "w-full", "w-11/12", "w-full", "w-4/5"].map((w, i) => (
        <div key={i} className={`h-4 rounded bg-surface-muted ${w}`} />
      ))}
    </div>
  );
}

/** One label and value in a details list. */
export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-ink-subtle">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}
