import type { Metadata } from "next";
import { HospitalTracking } from "@/components/demos/hospital/HospitalTracking";

export const metadata: Metadata = { title: "Tracking" };

export default function Page() {
  return <HospitalTracking />;
}
