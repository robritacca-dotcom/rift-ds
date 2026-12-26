import type { Metadata } from "next";
import { FamilyMember } from "@/components/demos/family/FamilyMember";

export const metadata: Metadata = { title: "Family" };

export default async function FamilyMemberPage({ params }: { params: Promise<{ member: string }> }) {
  const { member } = await params;
  return <FamilyMember id={member} />;
}
