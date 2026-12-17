/** /demo/studio/clients/[id]: one of Fernwork Studio's clients (StudioClient in components/demos/studio/StudioDemo.tsx). An id the ledger lacks is a 404. */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { studioLedger, utcToday } from "@/data/studio-ledger";
import { StudioClient } from "@/components/demos/studio/StudioDemo";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const record = studioLedger(utcToday()).clients.find((row) => row.id === id);
  return { title: record?.name ?? id };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (!studioLedger(utcToday()).clients.some((row) => row.id === id)) notFound();
  return <StudioClient id={id} />;
}
