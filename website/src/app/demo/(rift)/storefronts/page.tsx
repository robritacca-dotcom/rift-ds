/**
 * /demo/storefronts: the Rift demo's Storefronts page (RiftDemoStorefronts in
 * components/demos/RollupPages.tsx). Its storefronts are sample data, so the route is kept
 * out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoStorefronts } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Storefronts" };

export default function DemoStorefrontsPage() {
  return <RiftDemoStorefronts />;
}
