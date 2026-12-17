/** /demo/studio/estimates/new: a new estimate built from line items beside the document (StudioDocumentEditor in components/demos/studio/StudioDemo.tsx); `?client=CL-01` picks its client. */

import type { Metadata } from "next";
import { StudioDocumentEditor } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "New estimate" };

type Props = { searchParams: Promise<{ client?: string }> };

export default async function StudioNewEstimatePage({ searchParams }: Props) {
  const { client } = await searchParams;
  return <StudioDocumentEditor kind="estimate" client={typeof client === "string" ? client : undefined} />;
}
