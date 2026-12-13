"use server";

import { refresh } from "next/cache";

import { ApiError, approveWorker, rejectWorker } from "@/lib/api";

export type ReviewState = { error?: string; done?: "approved" | "rejected" };

function message(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "INVALID_STATE") return "This worker was already reviewed. Reload to see the current status.";
    if (err.code === "VALIDATION_FAILED") return err.errors[0]?.message ?? err.message;
    return err.message;
  }
  return "The HomeFixr server can’t be reached. Try again.";
}

export async function approveAction(workerId: string): Promise<ReviewState> {
  try {
    await approveWorker(workerId);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: "approved" };
}

export async function rejectAction(workerId: string, _state: ReviewState, form: FormData): Promise<ReviewState> {
  const reason = String(form.get("reason") ?? "").trim();
  if (reason.length < 5) return { error: "Tell the worker what to fix (at least 5 characters)." };
  try {
    await rejectWorker(workerId, reason);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: "rejected" };
}
