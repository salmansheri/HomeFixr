import type { ReactNode } from "react";

/** Labelled form field with an optional hint and error, shared by the catalog forms. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "field";

export function ActiveToggle({ defaultChecked, label, hint }: { defaultChecked: boolean; label: string; hint: string }) {
  return (
    <label className="flex items-start gap-3 rounded-lg border border-line p-3">
      <input type="checkbox" name="active" defaultChecked={defaultChecked} className="mt-0.5 size-4 accent-accent" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-sm text-ink-subtle">{hint}</span>
      </span>
    </label>
  );
}
