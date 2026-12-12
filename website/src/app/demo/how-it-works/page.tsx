/**
 * /demo/how-it-works: How it works' index, the guide group's overview and its
 * pages (RiftDemoGroup in components/demos/RiftDemo.tsx), on the same recipe as
 * every group's index.
 */

import type { Metadata } from "next";
import { RiftDemoGroup } from "@/components/demos/RiftDemo";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return <RiftDemoGroup id="how-it-works" />;
}
