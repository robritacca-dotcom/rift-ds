/**
 * /demo/reports: the Rift demo's Reports, open on the first one its registry row
 * names (`opensOn`). The figures are worked out from sample orders, so the route
 * is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftReport } from "@/components/demos/RiftReports";
import { demoById } from "@/data/demos";

export const metadata: Metadata = { title: "Reports" };

export default function DemoReportsPage() {
  return <RiftReport id={demoById("rift")!.pages.find((page) => page.id === "reports")!.opensOn!} />;
}
