/**
 * /demo/how-it-works: How it works' index, the guide group's overview and its
 * pages (RiftDemoGroup in components/demos/RiftDemo.tsx), on the same recipe as
 * every group's index.
 */

import type { Metadata } from "next";
import { Prose } from "rift-ds/components/Prose/Prose";
import { RiftDemoGroup } from "@/components/demos/RiftDemo";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <RiftDemoGroup id="how-it-works">
      <Prose>
        <p>
          This demo is a small business&apos;s back office over fictional orders. You can change them from the page, from its assistant, or from an agent such as Claude connected over MCP, and every change shows everywhere at once.
        </p>
        <p>
          Everything on it is drawn with Rift, the design system this site documents, and the assistant and the agent tools are Rift&apos;s too. The pages below cover connecting an agent, what happens behind the scenes, and the system it is built with.
        </p>
      </Prose>
    </RiftDemoGroup>
  );
}
