/**
 * /demo/how-it-works: the Shop's one page on how it works, the page every demo
 * has (components/demos/HowItWorks.tsx), drawn from the Shop's own facts. Its
 * line under the title is its registry row's (data/demos/registry.json).
 */

import type { Metadata } from "next";
import { HowItWorks, type DemoGuide } from "@/components/demos/HowItWorks";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { demoById } from "@/data/demos";
import { shopApp } from "@/lib/demos/shop/features";

export const metadata: Metadata = { title: "How it works" };

const demo = demoById("rift")!;

const GUIDE: DemoGuide = {
  app: shopApp,
  what: "A small business\u2019s back office over fictional records. Change them yourself, ask Rift AI, or connect an agent such as Claude: every change shows everywhere at once, with who made it.",
  onPage: "Tick orders, or open one and act.",
  changes: [
    { action: "cancel", what: "3 orders cancelled" },
    { action: "refund", what: "ORD-1019957 refunded" },
    { action: "fulfil", what: "ORD-1019956 marked fulfilled" },
  ],
  codePrefix: demo.codePrefix,
  specPath: "/demo/how-it-works/spec",
  ask: demo.starters[0],
};

export default function HowItWorksPage() {
  return (
    <>
      <DemoPageHeader title="How it works" description={GUIDE.what} />
      <HowItWorks {...GUIDE} />
    </>
  );
}
