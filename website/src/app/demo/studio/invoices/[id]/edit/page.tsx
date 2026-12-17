/** /demo/studio/invoices/[id]/edit: a draft invoice's lines in the editor (StudioDocumentEditor in components/demos/studio/StudioDemo.tsx). An id not shaped like an invoice's is a 404; one that is not a draft says so there. */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioDocumentEditor } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Edit lines on ${id}` };
}

export default async function StudioEditInvoicePage({ params }: Params) {
  const { id } = await params;
  if (!/^INV-\d{4}$/.test(id)) notFound();
  return <StudioDocumentEditor kind="invoice" invoice={id} />;
}
