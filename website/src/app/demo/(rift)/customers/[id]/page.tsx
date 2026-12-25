/**
 * /demo/customers/[id]: one of the Rift demo's customers (RiftRecordPage in
 * components/demos/RiftRecords.tsx), the full page its panel goes on to. The
 * ledger is seeded and a visit adds nothing to it, so an id it lacks is a 404.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RiftRecordPage } from "@/components/demos/RiftRecords";
import { isOwnCustomer } from "@/lib/demos/rift-catalogue";
import { riftRecordName } from "@/lib/demos/rift-records";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  /* A customer the person added is named by their page alone: the server never sees what it is called. */
  return { title: isOwnCustomer(id) ? "Customer" : (riftRecordName("customers", id) ?? id) };
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  if (!riftRecordName("customers", id)) notFound();
  return <RiftRecordPage page="customers" id={id} />;
}
