"use client";

import { useActionState } from "react";

import type { AdminCategory, AdminService } from "@/lib/api";

import { type FormState, saveServiceAction } from "./actions";
import { FormFooter } from "./category-form";
import { ActiveToggle, Field, inputClass } from "./fields";

export function ServiceForm({
  service,
  categories,
  categoryId,
}: {
  service?: AdminService;
  categories: AdminCategory[];
  categoryId?: number;
}) {
  const [state, submit, pending] = useActionState<FormState, FormData>(
    saveServiceAction.bind(null, service?.id ?? null),
    {},
  );
  const f = state.fields ?? {};
  const v = state.values;

  return (
    <form key={JSON.stringify(v ?? {})} action={submit} className="space-y-5 rounded-xl border border-line bg-surface p-5" noValidate>
      <Field id="categoryId" label="Category" error={f.categoryId}>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={v?.categoryId ?? service?.categoryId ?? categoryId ?? ""}
          aria-invalid={!!f.categoryId}
          className={inputClass}>
          <option value="" disabled>
            Choose a category
          </option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.active ? "" : " (hidden)"}
            </option>
          ))}
        </select>
      </Field>
      <Field id="name" label="Name" hint="What the customer needs done, for example Tap repair." error={f.name}>
        <input
          id="name"
          name="name"
          required
          maxLength={120}
          defaultValue={v?.name ?? service?.name}
          aria-invalid={!!f.name}
          className={inputClass}
        />
      </Field>
      <Field id="description" label="Description (optional)" hint="One line on what's included." error={f.description}>
        <textarea
          id="description"
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={v?.description ?? service?.description ?? ""}
          aria-invalid={!!f.description}
          className={inputClass}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field id="basePrice" label="Base price (₹)" error={f.basePrice}>
          <input
            id="basePrice"
            name="basePrice"
            inputMode="decimal"
            required
            defaultValue={v?.basePrice ?? service?.basePrice}
            placeholder="199"
            aria-invalid={!!f.basePrice}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
        <Field id="priceUnit" label="Charged" error={f.priceUnit}>
          <select id="priceUnit" name="priceUnit" defaultValue={v?.priceUnit ?? service?.priceUnit ?? "VISIT"} className={inputClass}>
            <option value="VISIT">Per visit</option>
            <option value="HOUR">Per hour</option>
          </select>
        </Field>
        <Field id="sortOrder" label="Position" hint="Lower comes first." error={f.sortOrder}>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            min={0}
            step={1}
            defaultValue={v?.sortOrder ?? service?.sortOrder ?? 0}
            aria-invalid={!!f.sortOrder}
            className={`${inputClass} tabular-nums`}
          />
        </Field>
      </div>
      <ActiveToggle
        defaultChecked={v ? v.active === "on" : (service?.active ?? true)}
        label="Bookable in the app"
        hint="Hidden services disappear from the customer app and search."
      />
      <FormFooter pending={pending} error={state.error} label={service ? "Save changes" : "Add service"} />
    </form>
  );
}
