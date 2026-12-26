import type { Metadata } from "next";
import { FamilyDebts } from "@/components/demos/family/FamilyDebts";

export const metadata: Metadata = { title: "Liabilities" };

export default function FamilyDebtsPage() {
  return <FamilyDebts />;
}
