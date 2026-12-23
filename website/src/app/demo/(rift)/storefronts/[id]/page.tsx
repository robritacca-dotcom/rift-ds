/**
 * /demo/storefronts/[id]: one of the Rift demo's storefronts (RiftRecordPage in
 * components/demos/RiftRecords.tsx), the full page its panel goes on to. The
 * ledger is seeded and a visit adds nothing to it, so an id it lacks is a 404.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RiftRecordPage } from "@/components/demos/RiftRecords";
import { riftRecordName } from "@/lib/demos/rift-records";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: riftRecordName("storefronts", id) ?? id };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (!riftRecordName("storefronts", id)) notFound();
  return <RiftRecordPage page="storefronts" id={id} />;
}
