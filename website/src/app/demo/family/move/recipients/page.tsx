import type { Metadata } from "next";
import { FamilyRecipients } from "@/components/demos/family/FamilyRecipients";

export const metadata: Metadata = { title: "Recipients" };

export default function FamilyRecipientsPage() {
  return <FamilyRecipients />;
}
