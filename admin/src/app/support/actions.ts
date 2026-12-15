"use server";

import { refresh } from "next/cache";

import { ApiError, assignTicket, type KbTopic, markUnansweredHandled, resolveTicket, saveKbArticle } from "@/lib/api";

export type FormState = { error?: string; done?: boolean };

function message(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.code === "VALIDATION_FAILED") return err.errors[0]?.message ?? err.message;
    return err.message;
  }
  return "The HomeFixr server can’t be reached. Try again.";
}

export async function assignAction(ticketId: string): Promise<FormState> {
  try {
    await assignTicket(ticketId);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function resolveAction(ticketId: string, _s: FormState, form: FormData): Promise<FormState> {
  const resolution = String(form.get("resolution") ?? "").trim();
  if (resolution.length < 5) return { error: "Write what was done (at least 5 characters). The user sees it." };
  try {
    await resolveTicket(ticketId, resolution);
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function saveArticleAction(id: number | null, _s: FormState, form: FormData): Promise<FormState> {
  const question = String(form.get("question") ?? "").trim();
  const answer = String(form.get("answer") ?? "").trim();
  if (!question || !answer) return { error: "Fill in the question and the answer." };
  try {
    await saveKbArticle(id, {
      topic: String(form.get("topic")) as KbTopic,
      question,
      answer,
      keywords: String(form.get("keywords") ?? "").trim(),
      active: form.get("active") === "on",
    });
  } catch (err) {
    return { error: message(err) };
  }
  refresh();
  return { done: true };
}

export async function handledAction(id: number) {
  await markUnansweredHandled(id);
  refresh();
}
