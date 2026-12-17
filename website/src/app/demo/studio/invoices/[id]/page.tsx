/**
 * /demo/studio/invoices/[id]: one of Fernwork Studio's invoices, its document
 * and its history (StudioInvoice in components/demos/studio/StudioDemo.tsx). An
 * id the ledger lacks is a 404.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { StudioInvoice } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Invoice ${id}` };
}

export default async function StudioInvoicePage({ params }: Params) {
  const { id } = await params;
  if (!studioLedger(utcToday()).invoices.some((invoice) => invoice.id === id)) notFound();
  return <StudioInvoice id={id} />;
}
