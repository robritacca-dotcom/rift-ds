/**
 * /demo/accounts/payouts: the bank account each kind of sale is paid
 * into (RiftDemoSalesInto in components/demos/RollupPages.tsx). Sample data, so
 * the route is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoSalesInto } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Payouts" };

export default function DemoSalesIntoPage() {
  return <RiftDemoSalesInto />;
}
