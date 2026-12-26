import type { Metadata } from "next";
import { FamilyMove } from "@/components/demos/family/FamilyMove";

export const metadata: Metadata = { title: "Move money" };

export default function FamilyMovePage() {
  return <FamilyMove />;
}
