/** /demo/settings/layout: how the Rift demo's app is laid out, its shell, density and content width (RiftDemoLayout in components/demos/RiftAppearance.tsx). */

import type { Metadata } from "next";
import { RiftDemoLayout } from "@/components/demos/RiftAppearance";

export const metadata: Metadata = { title: "Layout" };

export default function Page() {
  return <RiftDemoLayout />;
}
