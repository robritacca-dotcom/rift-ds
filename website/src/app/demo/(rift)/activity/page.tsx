/** /demo/activity: the Rift demo's Activity page (RiftDemoActivity in components/demos/RiftAgentPages.tsx). Its orders are fictional. */

import type { Metadata } from "next";
import { RiftDemoActivity } from "@/components/demos/RiftAgentPages";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return <RiftDemoActivity />;
}
