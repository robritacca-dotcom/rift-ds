/** /demo/settings: the Rift demo's Appearance, on its first page, Theme (RiftDemoAppearance in components/demos/RiftAppearance.tsx). Background, Mode and Layout are beside it, under Appearance. */

import type { Metadata } from "next";
import { RiftDemoAppearance } from "@/components/demos/RiftAppearance";

export const metadata: Metadata = { title: "Theme" };

export default function Page() {
  return <RiftDemoAppearance />;
}
