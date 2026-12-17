/**
 * /demo/sales: the Rift demo's Sales dashboard, the section's figures and its pages
 * (RiftDemoGroup in components/demos/RiftDemo.tsx). Its summary feeds Home. Its
 * figures are fictional, so the route is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoGroup } from "@/components/demos/RiftDemo";

export const metadata: Metadata = { title: "Sales" };

export default function DemoSalesPage() {
  return <RiftDemoGroup id="sales" />;
}
