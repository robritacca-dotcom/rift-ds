import type { Metadata } from "next";
import { HospitalTriage } from "@/components/demos/hospital/HospitalTriage";

export const metadata: Metadata = { title: "Triage" };

export default function Page() {
  return <HospitalTriage />;
}
