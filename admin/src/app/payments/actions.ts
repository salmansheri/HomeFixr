"use server";

import { refresh } from "next/cache";

import { ApiError, recordPayout, refundPayment, setCommission } from "@/lib/api";

export type FormState = { error?: string; done?: boolean };

function message(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_FAILED") return err.errors[0]?.message ?? err.message;
    if (err.code === "PAYMENT_GATEWAY_ERROR") return "Razorpay didn’t respond. Nothing was refunded; try again.";
    return err.message;
  }
  return "The HomeFixr server can’t be reached. Try again.";
}

/** "1,234.5" or "₹199" → 1234.5; NaN when it isn't a positive amount with at most 2 decimals. */
function parseAmount(raw: FormDataEntryValue | null): number {
  const s = String(raw ?? "").replace(/[₹,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(s) && Number(s) > 0 ? Number(s) : NaN;
}

export async function refundAction(paymentId: string, _s: FormState, form: FormData): Promise<FormState> {
  const amount = parseAmount(form.get("amount"));
  const reason = String(form.get("reason") ?? "").trim();
  if (Number.isNaN(amount)) return { error: "Enter an amount in rupees, e.g. 150 or 99.50." };
  if (reason.length < 5) return { error: "Give a reason (at least 5 characters). It goes on the worker’s ledger." };
  try {
    await refundPayment(paymentId, amount, reason);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function commissionAction(_s: FormState, form: FormData): Promise<FormState> {
  const s = String(form.get("percent") ?? "").trim();
  const percent = Number(s);
  if (s === "" || !/^\d+(\.\d{1,2})?$/.test(s) || percent > 50) {
    return { error: "Enter a percentage from 0 to 50, e.g. 15 or 12.5." };
  }
  try {
    await setCommission(percent);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function payoutAction(workerId: string, _s: FormState, form: FormData): Promise<FormState> {
  const type = form.get("type") === "SETTLEMENT" ? "SETTLEMENT" : "PAYOUT";
  const amount = parseAmount(form.get("amount"));
  if (Number.isNaN(amount)) return { error: "Enter an amount in rupees, e.g. 500." };
  const reference = String(form.get("reference") ?? "").trim() || undefined;
  const note = String(form.get("note") ?? "").trim() || undefined;
  try {
    await recordPayout(workerId, { type, amount, reference, note });
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}
