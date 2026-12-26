import type { Metadata } from "next";
import { FamilyExpenses } from "@/components/demos/family/FamilyExpenses";

export const metadata: Metadata = { title: "Bills" };

export default function FamilyBillsPage() {
  return <FamilyExpenses />;
}
