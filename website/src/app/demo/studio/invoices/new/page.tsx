/** /demo/studio/invoices/new: a new invoice built from line items beside the document (StudioDocumentEditor in components/demos/studio/StudioDemo.tsx); `?client=CL-01` picks its client. */

import type { Metadata } from "next";
import { StudioDocumentEditor } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "New invoice" };

type Props = { searchParams: Promise<{ client?: string }> };

export default async function StudioNewInvoicePage({ searchParams }: Props) {
  const { client } = await searchParams;
  return <StudioDocumentEditor kind="invoice" client={typeof client === "string" ? client : undefined} />;
}
