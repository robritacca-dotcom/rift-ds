/**
 * /demo/studio/invoices/[id]: one of Fernwork Studio's invoices, its document
 * and its history (StudioRecordPage in components/demos/studio/StudioDemo.tsx). An
 * id not shaped like one is a 404; one shaped like one may be an invoice a visit
 * drafted, which only the page's records hold, so the page says if it has none.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioRecordPage } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Invoice ${id}` };
}

export default async function StudioInvoicePage({ params }: Params) {
  const { id } = await params;
  if (!/^INV-\d{4}$/.test(id)) notFound();
  return <StudioRecordPage page="invoices" id={id} />;
}
