import type { Metadata } from "next";
import { FamilyScheduled } from "@/components/demos/family/FamilyScheduled";

export const metadata: Metadata = { title: "Scheduled" };

export default function FamilyScheduledPage() {
  return <FamilyScheduled />;
}
