import type { Metadata } from "next";
import { HospitalSettings } from "@/components/demos/hospital/HospitalSettings";

export const metadata: Metadata = { title: "Layout" };

export default function Page() {
  return <HospitalSettings page="Layout" />;
}
