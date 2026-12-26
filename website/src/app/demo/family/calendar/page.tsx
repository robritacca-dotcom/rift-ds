import type { Metadata } from "next";
import { FamilyCalendar } from "@/components/demos/family/FamilyCalendar";

export const metadata: Metadata = { title: "Calendar" };

export default function FamilyCalendarPage() {
  return <FamilyCalendar />;
}
