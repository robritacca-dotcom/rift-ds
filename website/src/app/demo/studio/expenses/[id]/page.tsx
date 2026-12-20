/**
 * /demo/studio/expenses/[id]: one of Fernwork Studio's expenses (StudioRecordPage in
 * components/demos/studio/StudioDemo.tsx). An id not shaped like one is a 404;
 * one shaped like one may be an expense a visit added, which only the page's
 * records hold, so the page says if it has none.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studioPageOf } from "@/lib/demos/studio/kinds";
import { StudioRecordPage } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Expense ${id}` };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (studioPageOf(id) !== "expenses") notFound();
  return <StudioRecordPage page="expenses" id={id} />;
}
