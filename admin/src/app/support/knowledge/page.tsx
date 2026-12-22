import type { Metadata } from "next";
import { Suspense } from "react";

import { listKbArticles } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

import { BackLink, Loading } from "../../ui";
import { ArticleForm } from "../forms";
import { TOPIC_LABEL } from "../labels";

export const metadata: Metadata = { title: "Knowledge base · HomeFixr Admin" };

export default function KnowledgePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <BackLink href="/support">Support inbox</BackLink>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Knowledge base</h1>
        <p className="text-sm text-ink-muted">
          Users see the active articles as common questions on the Help page.
        </p>
      </header>
      <Suspense fallback={<Loading />}>
        <Articles />
      </Suspense>
    </div>
  );
}

async function Articles() {
  const articles = await listKbArticles();
  return (
    <div className="space-y-4">
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">New article</h2>
        <ArticleForm />
      </section>
      {articles.map((a) => (
        <details key={a.id} className="group card">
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
