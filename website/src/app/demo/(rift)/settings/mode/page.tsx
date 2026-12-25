/** /demo/settings/mode: light, dark, or whatever the device is set to (RiftDemoMode in components/demos/RiftAppearance.tsx). */

import type { Metadata } from "next";
import { RiftDemoMode } from "@/components/demos/RiftAppearance";

export const metadata: Metadata = { title: "Mode" };

export default function Page() {
  return <RiftDemoMode />;
}
