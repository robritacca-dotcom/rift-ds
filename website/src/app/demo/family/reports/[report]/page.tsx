import type { Metadata } from "next";
import { FamilyReport } from "@/components/demos/family/FamilyReports";

export const metadata: Metadata = { title: "Report" };

export default async function FamilyReportPage({ params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  return <FamilyReport id={report} />;
}
