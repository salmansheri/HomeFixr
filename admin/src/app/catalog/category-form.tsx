"use client";

import Link from "next/link";
import { useActionState } from "react";

import type { AdminCategory } from "@/lib/api";

import { type FormState, saveCategoryAction } from "./actions";
import { ActiveToggle, Field, inputClass } from "./fields";

export function CategoryForm({ category, nextSortOrder }: { category?: AdminCategory; nextSortOrder?: number }) {
  const [state, submit, pending] = useActionState<FormState, FormData>(
    saveCategoryAction.bind(null, category?.id ?? null),
    {},
  );
  const f = state.fields ?? {};
  const v = state.values;

  return (
    <form key={JSON.stringify(v ?? {})} action={submit} className="space-y-5 rounded-xl border border-line bg-surface p-5" noValidate>
      <Field id="name" label="Name" hint="Shown to customers, for example Plumber." error={f.name}>
        <input
          id="name"
          name="name"
          required
          maxLength={100}
          defaultValue={v?.name ?? category?.name}
          aria-invalid={!!f.name}
          className={inputClass}
        />
      </Field>
      <Field id="description" label="Description (optional)" error={f.description}>
        <textarea
          id="description"
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={v?.description ?? category?.description ?? ""}
          aria-invalid={!!f.description}
          className={inputClass}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="icon"
          label="App icon (optional)"
          hint="A Material Community Icons name, like pipe-wrench. Leave empty for the default."
          error={f.icon}>
          <input
            id="icon"
            name="icon"
            maxLength={100}
            defaultValue={v?.icon ?? category?.icon ?? ""}
            aria-invalid={!!f.icon}
            className={`${inputClass} font-mono`}
          />
        </Field>
        <Field id="sortOrder" label="Position" hint="Lower numbers come first in the app." error={f.sortOrder}>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            step={1}
            defaultValue={v?.sortOrder ?? category?.sortOrder ?? nextSortOrder ?? 0}
            aria-invalid={!!f.sortOrder}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
      </div>
      <ActiveToggle
        defaultChecked={v ? v.active === "on" : (category?.active ?? true)}
        label="Visible in the app"
        hint="Hidden categories and their services disappear from the customer app. Workers keep the skill."
      />
      <FormFooter pending={pending} error={state.error} label={category ? "Save changes" : "Add category"} />
    </form>
  );
}

export function FormFooter({ pending, error, label }: { pending: boolean; error?: string; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4 border-t border-line-subtle pt-5">
      <button
        disabled={pending}
        className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50">
        {pending ? "Saving…" : label}
      </button>
      <Link href="/catalog" className="text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink">
        Cancel
      </Link>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
