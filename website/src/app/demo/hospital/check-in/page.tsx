import type { Metadata } from "next";
import { HospitalCheckIn } from "@/components/demos/hospital/HospitalCheckIn";

export const metadata: Metadata = { title: "Check-in" };

export default function Page() {
  return <HospitalCheckIn />;
}
