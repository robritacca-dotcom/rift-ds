/**
 * /demo/sales/orders: the Rift demo's Orders page, inside Sales (RiftDemoOrders in
 * components/demos/RiftDemo.tsx). Its orders are fictional, so the route is kept
 * out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoOrders } from "@/components/demos/RiftDemo";

export const metadata: Metadata = { title: "Orders" };

export default function DemoOrdersPage() {
  return <RiftDemoOrders />;
}
