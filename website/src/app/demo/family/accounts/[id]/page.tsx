import type { Metadata } from "next";
import { FamilyAccount } from "@/components/demos/family/FamilyAccounts";

export const metadata: Metadata = { title: "Account" };

export default async function FamilyAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FamilyAccount id={decodeURIComponent(id)} />;
}
