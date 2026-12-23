/**
 * /demo/reports/[report]: one report of the Rift demo (RiftReport in
 * components/demos/RiftReports.tsx): one that comes with it, one of the places
 * a report is saved in, or the one being built (`new`). What is saved lives with
 * the visit's other changes, so the server names only the ones that come with it.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RiftReport } from "@/components/demos/RiftReports";
import { DRAFT, REPORT_IDS, reportAt, reportPath, reportWords } from "@/lib/demos/report-settings";

type Params = { params: Promise<{ report: string }> };

export const generateStaticParams = () => [...REPORT_IDS, DRAFT].map((report) => ({ report }));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { report } = await params;
  return { title: REPORT_IDS.filter((id) => id === report).map((id) => reportWords(id).title)[0] ?? (report === DRAFT ? "New report" : "Report") };
}

export default async function Page({ params }: Params) {
  const { report } = await params;
  if (!reportAt(reportPath(report))) notFound();
  return <RiftReport id={report} />;
}
