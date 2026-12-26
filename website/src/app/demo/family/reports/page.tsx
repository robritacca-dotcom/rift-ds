import type { Metadata } from "next";
import { FamilyReports } from "@/components/demos/family/FamilyReports";

export const metadata: Metadata = { title: "Reports" };

export default function FamilyReportsPage() {
  return <FamilyReports />;
}
