/**
 * /demo/studio/clients/[id]: one of Fernwork Studio's clients (StudioRecordPage in
 * components/demos/studio/StudioDemo.tsx). An id not shaped like one is a 404;
 * one shaped like one may be a client a visit added, which only the page's
 * records hold, so the page says if it has none.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { studioPageOf } from "@/lib/demos/studio/kinds";
import { StudioRecordPage } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: studioLedger(utcToday()).clients.find((row) => row.id === id)?.name ?? id };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (studioPageOf(id) !== "clients") notFound();
  return <StudioRecordPage page="clients" id={id} />;
}
