/**
 * The family demo's routes: Rift, a bank for families, over one fictional
 * household. Chromeless, as every demo is (config/chromeless.ts): it brings its
 * own app shell. It stands alone: its frame, its app and its routes are its own
 * folders, so it can be removed, or folded into another demo, without the Rift
 * demo changing.
 */
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { FamilyFrame } from "@/components/demos/family/FamilyFrame";

export const metadata: Metadata = {
  title: { default: "Rift", template: "%s · Rift" },
  description: "A bank for families, over one fictional household: every account in one place, and the parents' controls over the children's.",
  robots: { index: false, follow: false },
};

export default function FamilyLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <FamilyFrame>{children}</FamilyFrame>
    </Suspense>
  );
}
