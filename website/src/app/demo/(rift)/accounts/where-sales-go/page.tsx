/**
 * /demo/accounts/where-sales-go: the bank account each kind of sale is paid
 * into (RiftDemoSalesInto in components/demos/RollupPages.tsx). Sample data, so
 * the route is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoSalesInto } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Where sales go" };

export default function DemoSalesIntoPage() {
  return <RiftDemoSalesInto />;
}
