/**
 * /demo/how-it-works/spec: the Shop's spec, the page every demo has under its
 * How it works (components/demos/DemoSpec.tsx), drawn from the Shop's own spec
 * and app. What Rift AI must know, do, ask and never do is spec.md's; this is
 * who the Shop is for and what each flow can do.
 */

import type { Metadata } from "next";
import { DemoSpec } from "@/components/demos/DemoSpec";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { shopApp } from "@/lib/demos/shop/features";
import { shopSpec } from "@/lib/demos/shop/spec";

export const metadata: Metadata = { title: "Spec" };

export default function ShopSpecPage() {
  return (
    <>
      <DemoPageHeader title="Spec" description="What this demo is for, flow by flow: who uses it, what they want from it, what the app can do for them, the whole conversations it is held to, and how each of those is tested." />
      <DemoSpec app={shopApp} spec={shopSpec} howItWorksPath="/demo/how-it-works" />
    </>
  );
}
