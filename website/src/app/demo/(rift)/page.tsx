/**
 * /demo: the Rift demo's Home, its dashboard (RiftDemoHome in
 * components/demos/RiftDemo.tsx): the sales figures, then every business page's key figures (components/demos/sections.tsx).
 * Its figures are fictional, so the route is kept
 * out of the chat corpus; How it works is in it.
 */

import type { Metadata } from "next";
import { RiftDemoHome } from "@/components/demos/RiftDemo";

/* Absolute: the layout's title template reaches only the pages below it, not this one beside it. */
export const metadata: Metadata = { title: { absolute: "Home · Rift demo" } };

export default function DemoHomePage() {
  return <RiftDemoHome />;
}
