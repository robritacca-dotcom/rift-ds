/**
 * /demo/studio/projects/[id]: one of Fernwork Studio's projects (StudioRecordPage in
 * components/demos/studio/StudioDemo.tsx). An id not shaped like one is a 404;
 * one shaped like one may be a project a visit added, which only the page's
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
  return { title: studioLedger(utcToday()).projects.find((row) => row.id === id)?.name ?? id };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (studioPageOf(id) !== "projects") notFound();
  return <StudioRecordPage page="projects" id={id} />;
}
