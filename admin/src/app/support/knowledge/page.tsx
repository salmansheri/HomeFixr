import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listKbArticles, listUnanswered } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

import { handledAction } from "../actions";
import { ArticleForm } from "../forms";
import { TOPIC_LABEL } from "../labels";

export const metadata: Metadata = { title: "Knowledge base · HomeFixr Admin" };

export default function KnowledgePage({ searchParams }: PageProps<"/support/knowledge">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/support" className="text-sm text-ink-muted underline-offset-4 hover:underline">
        ← Support inbox
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Knowledge base</h1>
        <p className="text-sm text-ink-muted">
          The assistant answers only from these articles and the user’s own bookings and payments. Users also see the
          active ones as common questions.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
          <Articles searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
          <Unanswered />
        </Suspense>
      </div>
    </div>
  );
}

async function Articles({ searchParams }: { searchParams: PageProps<"/support/knowledge">["searchParams"] }) {
  const [articles, params] = await Promise.all([listKbArticles(), searchParams]);
  const prefill = typeof params.question === "string" ? params.question : undefined;
  return (
    <div className="space-y-4">
      <section id="new" className="rounded-xl border border-line bg-surface p-5">
        <h2 className="mb-3 font-semibold">New article</h2>
        <ArticleForm key={prefill ?? "new"} prefillQuestion={prefill} />
      </section>
      {articles.map((a) => (
        <details key={a.id} className="group rounded-xl border border-line bg-surface">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4">
            <span>
              <span className="font-medium">{a.question}</span>
              <span className="block text-xs text-ink-subtle">
                {TOPIC_LABEL[a.topic]} · updated {formatDateTime(a.updatedAt)}
                {a.active ? "" : " · inactive"}
              </span>
            </span>
            <span className="text-sm text-ink-muted group-open:hidden">Edit</span>
          </summary>
          <div className="border-t border-line-subtle p-4">
            <ArticleForm key={a.updatedAt} article={a} />
          </div>
        </details>
      ))}
    </div>
  );
}

async function Unanswered() {
  const data = await listUnanswered(0);
  return (
    <section className="h-fit space-y-3 rounded-xl border border-line bg-surface p-5" aria-labelledby="unanswered-heading">
      <h2 id="unanswered-heading" className="font-semibold">
        Couldn’t answer <span className="font-normal text-ink-subtle tabular-nums">· {data.totalItems}</span>
      </h2>
      {data.items.length === 0 ? (
        <p className="text-sm text-ink-subtle">Every question so far had an answer.</p>
      ) : (
        <ul className="divide-y divide-line-subtle text-sm">
          {data.items.map((q) => (
            <li key={q.id} className="space-y-1 py-3">
              <p>{q.question}</p>
              <p className="text-xs text-ink-subtle">
                {q.language === "ta" ? "Tamil · " : ""}
                {formatDateTime(q.createdAt)}
              </p>
              <div className="flex gap-4 text-xs">
                <Link
                  href={`/support/knowledge?question=${encodeURIComponent(q.question.slice(0, 200))}#new`}
                  className="font-medium underline underline-offset-4">
                  Write an article
                </Link>
                <form action={handledAction.bind(null, q.id)}>
                  <button className="text-ink-muted underline underline-offset-4 hover:text-ink">Mark handled</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
