import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { listCategories } from "@/lib/api";

import { Loading } from "../../../ui";
import { deleteCategoryAction } from "../../actions";
import { BackLink } from "../../back-link";
import { CategoryForm } from "../../category-form";
import { DeleteButton } from "../../delete-button";

export const metadata: Metadata = { title: "Edit category · HomeFixr Admin" };

export default function EditCategoryPage({ params }: PageProps<"/catalog/categories/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink />
      <Suspense fallback={<Loading />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}

async function Editor({ params }: { params: PageProps<"/catalog/categories/[id]">["params"] }) {
  const id = Number((await params).id);
  const category = (await listCategories()).find((c) => c.id === id);
  if (!category) notFound();
  return (
    <>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{category.name}</h1>
        <p className="font-mono text-sm text-ink-subtle">{category.slug}</p>
      </div>
      <CategoryForm category={category} />
      <DeleteButton
        action={deleteCategoryAction.bind(null, category.id)}
        what="category"
        consequence={
          category.serviceCount > 0
            ? `It still has ${category.serviceCount} ${category.serviceCount === 1 ? "service" : "services"}, so it can’t be deleted. Hide it instead, or delete its services first.`
            : "This can’t be undone. Categories that workers list as a skill can’t be deleted; hide them instead."
        }
      />
    </>
  );
}
