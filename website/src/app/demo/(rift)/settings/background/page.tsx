/** /demo/settings/background: the light behind the Rift demo's dashboard, on or off (RiftDemoBackground in components/demos/RiftAppearance.tsx). */

import type { Metadata } from "next";
import { RiftDemoBackground } from "@/components/demos/RiftAppearance";

export const metadata: Metadata = { title: "Background" };

export default function Page() {
  return <RiftDemoBackground />;
}
