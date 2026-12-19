/** /demo/permissions: the Rift demo's Permissions page (RiftDemoPermissions in components/demos/RiftAgentPages.tsx). Its orders are fictional. */

import type { Metadata } from "next";
import { RiftDemoPermissions } from "@/components/demos/RiftAgentPages";

export const metadata: Metadata = { title: "Permissions" };

export default function Page() {
  return <RiftDemoPermissions />;
}
