import type { Metadata } from "next";
import { FamilyTransactions } from "@/components/demos/family/FamilyTransactions";

export const metadata: Metadata = { title: "Transactions" };

export default function FamilyTransactionsPage() {
  return <FamilyTransactions />;
}
