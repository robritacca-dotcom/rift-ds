/**
 * /demo/calendar: the Rift demo's Calendar, its deliveries, its money and the
 * person's own plans by day (RiftDemoCalendar in
 * components/demos/RiftCalendar.tsx). The figures are worked out from sample
 * orders, so the route is kept out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoCalendar } from "@/components/demos/RiftCalendar";

export const metadata: Metadata = { title: "Calendar" };

export default function DemoCalendarPage() {
  return <RiftDemoCalendar />;
}
