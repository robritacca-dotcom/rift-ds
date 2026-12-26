import type { Metadata } from "next";
import { FamilySpending } from "@/components/demos/family/FamilyExpenses";

export const metadata: Metadata = { title: "Expenses" };

/** Expenses is where the money goes; the bills that come back live under Move money (owner, 2026-12-26). */
export default function FamilyExpensesPage() {
  return <FamilySpending />;
}
