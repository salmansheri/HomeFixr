import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { listCategories, listServices, type AdminCategory, type AdminService } from "@/lib/api";
import { formatInr } from "@/lib/format";

export const metadata: Metadata = { title: "Catalog · HomeFixr Admin" };

export default function CatalogPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Catalog</h1>
          <p className="text-sm text-ink-muted">
            Categories and services customers can book, with their base prices.
          </p>
        </div>
        <Link
          href="/catalog/categories/new"
          className="rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium hover:border-accent">
          Add category
        </Link>
      </div>
      <Suspense fallback={<p className="text-ink-subtle">Loading…</p>}>
        <Catalog />
      </Suspense>
    </div>
  );
}

async function Catalog() {
  const [categories, services] = await Promise.all([listCategories(), listServices()]);
  if (categories.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center text-ink-subtle">
        No categories yet. Add one to start building the catalog.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      {categories.map((c) => (
        <CategorySection key={c.id} category={c} services={services.filter((s) => s.categoryId === c.id)} />
      ))}
    </div>
  );
}

function CategorySection({ category, services }: { category: AdminCategory; services: AdminService[] }) {
  const headingId = `category-${category.id}`;
  return (
    <section aria-labelledby={headingId} className="overflow-hidden rounded-xl border border-line bg-surface">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-4">
        <h2 id={headingId} className="text-lg font-semibold">
          {category.name}
        </h2>
        <Visibility active={category.active} />
        <span className="text-sm text-ink-subtle tabular-nums">
          {services.length} {services.length === 1 ? "service" : "services"}
        </span>
        <div className="ml-auto flex items-center gap-4 text-sm">
          <Link
            href={`/catalog/categories/${category.id}`}
            className="font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline">
            Edit category
          </Link>
          <Link
            href={`/catalog/services/new?categoryId=${category.id}`}
            className="rounded-lg bg-accent px-3 py-1.5 font-medium text-accent-ink hover:bg-accent-hover">
            Add service
          </Link>
        </div>
      </header>

      {services.length === 0 ? (
        <p className="px-5 py-6 text-sm text-ink-subtle">
          No services yet. Customers see “No services listed yet” for {category.name}.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl table-fixed text-left text-sm">
            <colgroup>
              <col />
              <col className="w-32" />
              <col className="w-32" />
              <col className="w-28" />
              <col className="w-24" />
            </colgroup>
            <thead className="text-ink-subtle">
              <tr className="border-b border-line-subtle">
                <th className="px-5 py-2.5 font-medium">Service</th>
                <th className="px-5 py-2.5 text-right font-medium">Base price</th>
                <th className="px-5 py-2.5 font-medium">Charged</th>
                <th className="px-5 py-2.5 font-medium">In app</th>
                <th className="px-5 py-2.5 text-right font-medium">Position</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-subtle">
              {services.map((s) => (
                <tr key={s.id} className="hover:bg-surface-muted">
                  <td className="px-5 py-3">
                    <Link href={`/catalog/services/${s.id}`} className="font-medium underline-offset-4 hover:underline">
                      {s.name}
                    </Link>
                    {s.description ? <p className="mt-0.5 line-clamp-1 text-ink-subtle">{s.description}</p> : null}
                  </td>
                  <td className="px-5 py-3 text-right font-medium tabular-nums">{formatInr(s.basePrice)}</td>
                  <td className="px-5 py-3 text-ink-muted">{s.priceUnit === "HOUR" ? "Per hour" : "Per visit"}</td>
                  <td className="px-5 py-3">
                    <Visibility active={s.active} />
                  </td>
                  <td className="px-5 py-3 text-right text-ink-muted tabular-nums">{s.sortOrder}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Visibility({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success-soft-ink ring-1 ring-success-soft-line ring-inset">
      Visible
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-ink-muted ring-1 ring-line-strong ring-inset">
      Hidden
    </span>
  );
}
