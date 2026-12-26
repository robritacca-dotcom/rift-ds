import type { Metadata } from "next";
import { FamilyMortgage } from "@/components/demos/family/FamilyDebts";

export const metadata: Metadata = { title: "Mortgage" };

export default function FamilyMortgagePage() {
  return <FamilyMortgage />;
}
