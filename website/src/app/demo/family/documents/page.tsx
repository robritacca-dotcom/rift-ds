import type { Metadata } from "next";
import { FamilyDocuments } from "@/components/demos/family/FamilyDocuments";

export const metadata: Metadata = { title: "Documents" };

export default function FamilyDocumentsPage() {
  return <FamilyDocuments />;
}
