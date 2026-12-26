import type { Metadata } from "next";
import { FamilyCards } from "@/components/demos/family/FamilyCards";

export const metadata: Metadata = { title: "Cards" };

export default function FamilyCardsPage() {
  return <FamilyCards />;
}
