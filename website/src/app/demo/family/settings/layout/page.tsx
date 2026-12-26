import type { Metadata } from "next";
import { FamilySettings } from "@/components/demos/family/FamilySettings";

export const metadata: Metadata = { title: "Layout" };

export default function Page() {
  return <FamilySettings page="Layout" />;
}
