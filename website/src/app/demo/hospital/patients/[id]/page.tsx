import type { Metadata } from "next";
import { HospitalRecord } from "@/components/demos/hospital/HospitalRecord";

export const metadata: Metadata = { title: "Patient" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HospitalRecord kind="patients" id={decodeURIComponent(id)} />;
}
