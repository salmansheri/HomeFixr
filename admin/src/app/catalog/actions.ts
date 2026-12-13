"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import {
  ApiError,
  deleteCategory,
  deleteService,
  saveCategory,
  saveService,
  type CategoryInput,
  type PriceUnit,
  type ServiceInput,
} from "@/lib/api";

/** `values` echoes what was submitted, so a failed save doesn't wipe the admin's input. */
export type FormState = { error?: string; fields?: Record<string, string>; values?: Record<string, string> };

function echo(form: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  form.forEach((v, k) => {
    if (typeof v === "string") values[k] = v;
  });
  values.active = form.get("active") === "on" ? "on" : "off";
  return values;
}

function toState(err: unknown): FormState {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_FAILED" && err.errors.length > 0) {
      return {
        error: "Check the highlighted fields.",
        fields: Object.fromEntries(err.errors.map((e) => [e.field, e.message])),
      };
    }
    if (err.code === "NOT_FOUND") return { error: "This item no longer exists. Go back to the catalog." };
    return { error: err.message };
  }
  return { error: "The HomeFixr server can’t be reached. Try again." };
}

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

function sortOrder(form: FormData): number {
  const n = Number(text(form, "sortOrder") || "0");
  return Number.isInteger(n) ? n : NaN;
}

export async function saveCategoryAction(id: number | null, _state: FormState, form: FormData): Promise<FormState> {
  const input: CategoryInput = {
    name: text(form, "name"),
    description: text(form, "description") || null,
    icon: text(form, "icon") || null,
    sortOrder: sortOrder(form),
    active: form.get("active") === "on",
  };
  const fields: Record<string, string> = {};
  if (!input.name) fields.name = "Enter a name.";
  if (Number.isNaN(input.sortOrder) || input.sortOrder < 0) fields.sortOrder = "Use a whole number, 0 or more.";
  if (Object.keys(fields).length > 0) return { error: "Check the highlighted fields.", fields, values: echo(form) };

  try {
    await saveCategory(id, input);
  } catch (err) {
    return { ...toState(err), values: echo(form) };
  }
  refresh();
  redirect("/catalog");
}

export async function saveServiceAction(id: number | null, _state: FormState, form: FormData): Promise<FormState> {
  const priceText = text(form, "basePrice");
  const input: ServiceInput = {
    categoryId: Number(text(form, "categoryId")),
    name: text(form, "name"),
    description: text(form, "description") || null,
    basePrice: Number(priceText),
    priceUnit: (text(form, "priceUnit") === "HOUR" ? "HOUR" : "VISIT") as PriceUnit,
    sortOrder: sortOrder(form),
    active: form.get("active") === "on",
  };
  const fields: Record<string, string> = {};
  if (!input.categoryId) fields.categoryId = "Choose a category.";
  if (!input.name) fields.name = "Enter a name.";
  if (!priceText || !/^\d+(\.\d{1,2})?$/.test(priceText) || input.basePrice > 100000) {
    fields.basePrice = "Enter rupees, like 199 or 249.50.";
  }
  if (Number.isNaN(input.sortOrder) || input.sortOrder < 0) fields.sortOrder = "Use a whole number, 0 or more.";
  if (Object.keys(fields).length > 0) return { error: "Check the highlighted fields.", fields, values: echo(form) };

  try {
    await saveService(id, input);
  } catch (err) {
    return { ...toState(err), values: echo(form) };
  }
  refresh();
  redirect("/catalog");
}

export async function deleteCategoryAction(id: number): Promise<FormState> {
  try {
    await deleteCategory(id);
  } catch (err) {
    return toState(err);
  }
  refresh();
  redirect("/catalog");
}

export async function deleteServiceAction(id: number): Promise<FormState> {
  try {
    await deleteService(id);
  } catch (err) {
    return toState(err);
  }
  refresh();
  redirect("/catalog");
}
