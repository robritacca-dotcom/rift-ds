/**
 * /demo/how-it-works: How it works' index, the guide group's overview and its
 * pages (RiftDemoGroup in components/demos/RiftDemo.tsx), on the same recipe as
 * every group's index. Every control is listed from the demo's app manifest
 * (lib/demos/manifest.ts), the same rows Rift AI and demo_overview explain them from.
 */

import type { Metadata } from "next";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { RiftDemoGroup } from "@/components/demos/RiftDemo";
import { demoManifest } from "@/lib/demos/manifest";

const manifest = demoManifest("rift");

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
      <Stack as="section" gap="400" aria-labelledby="every-control">
        <Heading level={2} tier="heading-3" id="every-control">
          Every control
        </Heading>
        <DescriptionList /* density: a reading page, drawn at the article's size */
          layout="inline"
          termWidth="narrow"
          items={manifest.controls.map((control) => ({ term: control.label, details: `${control.where[0].toUpperCase()}${control.where.slice(1)}. ${control.does}` }))}
        />
      </Stack>
    </RiftDemoGroup>
  );
}
