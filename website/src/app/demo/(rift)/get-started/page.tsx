/**
 * /demo/get-started: the way on from the demo to building with Rift, in four short
 * steps, each leading to its part of the full guide (/docs/get-started). The
 * commands are the guide's own (lib/install-snippets.ts); the prose is the owner's.
 */

import type { Metadata } from "next";
import { Button } from "rift-ds/components/Button/Button";
import { GetStarted, GET_STARTED_GUIDE } from "@/components/demos/GetStarted";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";

export const metadata: Metadata = { title: "Get started" };

const demo = demoById("rift")!;

export default function GetStartedPage() {
  return (
    <>
      <DemoPageHeader
        title="Get started"
        description={allDemoPages(demo).find((page) => page.id === "get-started")!.description}
        actions={<Button /* density: a reading page's one action, drawn at the article's size */ variant="primary" label="Read the full guide" iconRight="arrow_forward" href={GET_STARTED_GUIDE} />}
      />
      <GetStarted />
    </>
  );
}
