/**
 * /demo/sales/customers: the Rift demo's Customers page, inside Sales (RiftDemoCustomers in
 * components/demos/RollupPages.tsx). Its customers are fictional, so the route is kept
 * out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoCustomers } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Customers" };

export default function DemoCustomersPage() {
  return <RiftDemoCustomers />;
}
