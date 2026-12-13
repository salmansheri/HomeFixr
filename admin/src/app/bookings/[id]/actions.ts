"use server";

import { refresh } from "next/cache";

import { ApiError, cancelBooking, reassignBooking } from "@/lib/api";

export type ManageState = { error?: string; done?: boolean };

function message(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_FAILED") return err.errors[0]?.message ?? err.message;
    return err.message;
  }
  return "The HomeFixr server can’t be reached. Try again.";
}

export async function cancelAction(bookingId: string, _state: ManageState, form: FormData): Promise<ManageState> {
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 5) return { error: "Give a reason (at least 5 characters). The customer and worker see it." };
  try {
    await cancelBooking(bookingId, reason);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function reassignAction(bookingId: string, _state: ManageState, form: FormData): Promise<ManageState> {
  const workerId = String(form.get("workerId") ?? "");
  if (!workerId) return { error: "Choose a worker." };
  try {
    await reassignBooking(bookingId, workerId);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}
