import type { Metadata } from "next";
import { Suspense } from "react";

import { listCategories } from "@/lib/api";

import { Loading } from "../../../ui";
import { BackLink } from "../../back-link";
import { CategoryForm } from "../../category-form";

export const metadata: Metadata = { title: "Add category · HomeFixr Admin" };

export default function NewCategoryPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink />
      <h1 className="text-2xl font-semibold tracking-tight">Add category</h1>
      <Suspense fallback={<Loading />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const categories = await listCategories();
  const next = categories.reduce((max, c) => Math.max(max, c.sortOrder), 0) + 1;
  return <CategoryForm nextSortOrder={next} />;
}
