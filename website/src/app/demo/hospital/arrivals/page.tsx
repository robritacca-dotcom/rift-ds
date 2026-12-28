import type { Metadata } from "next";
import { HospitalArrivals } from "@/components/demos/hospital/HospitalArrivals";

export const metadata: Metadata = { title: "Arrivals" };

export default function Page() {
  return <HospitalArrivals />;
}
