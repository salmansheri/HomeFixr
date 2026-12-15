"use client";

import { useActionState } from "react";

import type { KbArticle } from "@/lib/api";

import { assignAction, type FormState, resolveAction, saveArticleAction } from "./actions";
import { TOPIC_LABEL } from "./labels";

const input =
  "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 aria-invalid:border-danger";

function Feedback({ state, done }: { state: FormState; done?: string }) {
  if (state.error) {
    return (
      <p role="alert" className="text-sm text-danger">
        {state.error}
      </p>
    );
  }
  return state.done && done ? (
    <p role="status" className="text-sm text-success">
      {done}
    </p>
  ) : null;
}

export function TicketActions({ ticketId, assignedToSomeone }: { ticketId: string; assignedToSomeone: boolean }) {
  const [assignState, assign, assigning] = useActionState<FormState, FormData>(assignAction.bind(null, ticketId), {});
  const [resolveState, resolve, resolving] = useActionState<FormState, FormData>(resolveAction.bind(null, ticketId), {});
  return (
    <div className="space-y-5">
      <form action={assign} className="space-y-2">
        <button
          disabled={assigning || resolving}
          className="rounded-lg border border-line-strong px-4 py-2 text-sm font-medium hover:bg-surface-muted disabled:opacity-50">
          {assigning ? "Assigning…" : assignedToSomeone ? "Take over" : "Assign to me"}
        </button>
        <Feedback state={assignState} />
      </form>
      <form action={resolve} className="space-y-2 border-t border-line-subtle pt-5">
        <label htmlFor="resolution" className="block text-sm font-medium">
          Resolve
        </label>
        <p className="text-sm text-ink-muted">The user sees this on their Help page.</p>
        <textarea
          id="resolution"
          name="resolution"
          rows={3}
          maxLength={2000}
          aria-invalid={!!resolveState.error}
          placeholder="E.g. We refunded ₹150 to your UPI account."
          className={input}
        />
        <button
          disabled={assigning || resolving}
          className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50">
          {resolving ? "Saving…" : "Mark resolved"}
        </button>
        <Feedback state={resolveState} />
      </form>
    </div>
  );
}

export function ArticleForm({ article, prefillQuestion }: { article?: KbArticle; prefillQuestion?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveArticleAction.bind(null, article?.id ?? null),
    {},
  );
  const key = article ? `a${article.id}` : "new";
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <div className="space-y-1">
          <label htmlFor={`${key}-topic`} className="block text-sm font-medium">
            Topic
          </label>
          <select id={`${key}-topic`} name="topic" defaultValue={article?.topic ?? "BOOKING"} className={input}>
            {Object.entries(TOPIC_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={`${key}-question`} className="block text-sm font-medium">
            Question
          </label>
          <input
            id={`${key}-question`}
            name="question"
            maxLength={200}
            defaultValue={article?.question ?? prefillQuestion ?? ""}
            className={input}
          />
        </div>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${key}-answer`} className="block text-sm font-medium">
          Answer
        </label>
        <textarea
          id={`${key}-answer`}
          name="answer"
          rows={4}
          maxLength={2000}
          defaultValue={article?.answer ?? ""}
          className={input}
        />
        <p className="text-xs text-ink-subtle">The assistant may only say what is written here, so state prices and rules exactly.</p>
      </div>
      <div className="space-y-1">
        <label htmlFor={`${key}-keywords`} className="block text-sm font-medium">
          Extra words to match <span className="font-normal text-ink-subtle">(optional)</span>
        </label>
        <input
          id={`${key}-keywords`}
          name="keywords"
          maxLength={500}
          defaultValue={article?.keywords ?? ""}
          placeholder="Synonyms, Tamil words, common misspellings"
          className={input}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" defaultChecked={article?.active ?? true} className="accent-[var(--accent)]" />
          Active (the assistant uses it)
        </label>
        <button
          disabled={pending}
          className="ml-auto rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:bg-accent-hover disabled:opacity-50">
          {pending ? "Saving…" : article ? "Save" : "Add article"}
        </button>
      </div>
      <Feedback state={state} done="Saved." />
    </form>
  );
}
