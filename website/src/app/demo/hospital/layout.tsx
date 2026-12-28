/**
 * The hospital demo's routes: an emergency department's front desk, over one
 * fictional evening. Chromeless, as every demo is (config/chromeless.ts): it
 * brings its own app shell. It stands alone: its frame, its app and its routes
 * are its own folders, so it can be removed without another demo changing.
 */
import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { HospitalFrame } from "@/components/demos/hospital/HospitalFrame";

export const metadata: Metadata = {
  title: { default: "Rift", template: "%s · Rift" },
  description: "An emergency department's front desk, over one fictional evening: patients checked in, registrations completed and triage recorded.",
  robots: { index: false, follow: false },
};

export default function HospitalLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <HospitalFrame>{children}</HospitalFrame>
    </Suspense>
  );
}
