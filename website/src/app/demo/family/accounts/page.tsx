import type { Metadata } from "next";
import { FamilyAccounts } from "@/components/demos/family/FamilyAccounts";

export const metadata: Metadata = { title: "Accounts" };

export default function FamilyAccountsPage() {
  return <FamilyAccounts />;
}
