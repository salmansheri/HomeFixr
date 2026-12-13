import type { Metadata } from "next";
import { Suspense } from "react";

import { listCategories } from "@/lib/api";

import { BackLink } from "../../back-link";
import { ServiceForm } from "../../service-form";

export const metadata: Metadata = { title: "Add service · HomeFixr Admin" };

export default function NewServicePage({ searchParams }: PageProps<"/catalog/services/new">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink />
      <h1 className="text-2xl font-semibold">Add service</h1>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ searchParams }: { searchParams: PageProps<"/catalog/services/new">["searchParams"] }) {
  const [{ categoryId }, categories] = await Promise.all([searchParams, listCategories()]);
  const preset = Number(categoryId);
  return <ServiceForm categories={categories} categoryId={categories.some((c) => c.id === preset) ? preset : undefined} />;
}
