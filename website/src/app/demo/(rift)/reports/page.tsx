/**
 * /demo/reports: the Rift demo's Reports, every report in one table, and the way to a
 * new one (RiftDemoReports in components/demos/RiftReports.tsx). The figures are
 * worked out from sample orders, so the route is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoReports } from "@/components/demos/RiftReports";

export const metadata: Metadata = { title: "Reports" };

export default function DemoReportsPage() {
  return <RiftDemoReports />;
}
