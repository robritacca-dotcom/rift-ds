/**
 * /demo/studio/estimates/[id]: one of Fernwork Studio's estimates, its document,
 * its history and the actions it can take (StudioRecordPage in
 * components/demos/studio/StudioDemo.tsx). An id not shaped like one is a 404.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioRecordPage } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Estimate ${id}` };
}

export default async function StudioEstimatePage({ params }: Params) {
  const { id } = await params;
  if (!/^EST-\d{4}$/.test(id)) notFound();
  return <StudioRecordPage page="estimates" id={id} />;
}
