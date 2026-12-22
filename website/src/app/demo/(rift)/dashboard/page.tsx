/**
 * /demo/dashboard: the Rift demo's Dashboard (RiftDemoHome in
 * components/demos/RiftDemo.tsx): the sales figures, then every business page's key figures (components/demos/sections.tsx).
 * Its figures are fictional, so the route is kept
 * out of the chat corpus; How it works is in it.
 */

import type { Metadata } from "next";
import { RiftDemoHome } from "@/components/demos/RiftDemo";

export const metadata: Metadata = { title: "Dashboard" };

export default function DemoHomePage() {
  return <RiftDemoHome />;
}
