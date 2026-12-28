import type { Metadata } from "next";
import { HospitalPatients } from "@/components/demos/hospital/HospitalPatients";

export const metadata: Metadata = { title: "Patients" };

export default function Page() {
  return <HospitalPatients />;
}
