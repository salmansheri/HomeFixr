import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { listCategories, listServices } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

import { Loading } from "../../../ui";
import { deleteServiceAction } from "../../actions";
import { BackLink } from "../../back-link";
import { DeleteButton } from "../../delete-button";
import { ServiceForm } from "../../service-form";

export const metadata: Metadata = { title: "Edit service · HomeFixr Admin" };

export default function EditServicePage({ params }: PageProps<"/catalog/services/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink />
      <Suspense fallback={<Loading />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}

async function Editor({ params }: { params: PageProps<"/catalog/services/[id]">["params"] }) {
  const id = Number((await params).id);
  const [services, categories] = await Promise.all([listServices(), listCategories()]);
  const service = services.find((s) => s.id === id);
  if (!service) notFound();
  return (
    <>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{service.name}</h1>
        <p className="text-sm text-ink-subtle">
          <span className="font-mono">{service.slug}</span> · Last changed {formatDateTime(service.updatedAt)}
        </p>
      </div>
      <ServiceForm service={service} categories={categories} />
      <DeleteButton
        action={deleteServiceAction.bind(null, service.id)}
        what="service"
        consequence="This can’t be undone. Once customers have booked it, hide the service instead."
      />
    </>
  );
}
