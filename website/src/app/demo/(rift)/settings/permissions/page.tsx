/** /demo/settings/permissions: the Rift demo's Permissions page (RiftDemoPermissions in components/demos/RiftAgentPages.tsx). Its orders are fictional. */

import type { Metadata } from "next";
import { RiftDemoPermissions } from "@/components/demos/RiftAgentPages";

export const metadata: Metadata = { title: "AI permissions" };

export default function Page() {
  return <RiftDemoPermissions />;
}
