/**
 * Fernwork Studio's routes, the second demo (data/demos/registry.json lists its
 * pages; plans/studio-demo.md is its plan). Chromeless, like the Rift demo's
 * (src/config/chromeless.ts): the demo brings its own app shell. Its ledger's
 * dates move with today, so its pages render per request and the server hands
 * its today to the browser, which reads the same ledger from it. Kept out of
 * search while the demo is being built.
 */

import type { Metadata } from "next";
import { demoById } from "@/data/demos";
import { utcToday } from "@/data/studio-ledger";
import { StudioDemoFrame, StudioDemoProviders } from "@/components/demos/studio/StudioDemo";

const demo = demoById("studio")!;

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: demo.label, template: `%s · ${demo.label}` },
  description: demo.pitch,
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <StudioDemoProviders today={utcToday()}>
      <StudioDemoFrame>{children}</StudioDemoFrame>
    </StudioDemoProviders>
  );
}
