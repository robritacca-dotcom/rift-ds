/**
 * /demo/how-it-works/ai-layer: the Rift demo's AI layer, the assistant, the
 * actions it shares with the page, confirming, Describe and agents, each beside a
 * picture of it. The prose is the owner's.
 */

import type { Metadata } from "next";
import { GuideRows } from "@/components/demos/guide";
import { AgentsPicture, ApplyPicture, DescribePicture, OneActionPicture, PointPicture, ReachPicture } from "@/components/demos/guidePictures";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";

export const metadata: Metadata = { title: "The AI layer" };

const demo = demoById("rift")!;

export default function AiLayerPage() {
  return (
    <>
      <DemoPageHeader title="The AI layer" description={allDemoPages(demo).find((page) => page.id === "ai-layer")!.description} />
      <GuideRows
        label="The parts of the AI layer"
        rows={[
          {
            id: "assistant",
            title: "It sees what you point at",
            text: "Tick rows or highlight a figure, and “these” or “this” means that. Rift AI queries the same records the tables show, so every figure is counted rather than guessed. Ask for a chart and it draws one in the reply, worked out from those same records.",
            links: [{ href: "/components/ai-chat", label: "The chat widget" }],
            aside: <PointPicture />,
          },
          {
            id: "actions",
            title: "Each action is written once",
            text: "Which records it applies to, which it leaves alone and why, and what it writes. The page's button, Rift AI's card and an agent's tool all read that one definition.",
            links: [{ href: "/components/action-card", label: "Action card" }],
            aside: <OneActionPicture />,
          },
          {
            id: "confirm",
            title: "Nothing changes on words alone",
            text: "Every change is shown on a card. A kind of change on Ask first waits there for you to allow it, and typing yes does not count. One you always allow is made at once, with Undo on its card. Several asked for together share one card and one answer.",
            links: [{ href: "/demo/how-it-works/how-changes-work", label: "How changes work" }],
            aside: <ApplyPicture />,
          },
          {
            id: "controls",
            title: "Every control is in reach",
            text: "Anything you can press or set here, Rift AI and a connected agent can too: a theme, a table's page, a report's dates. Each control says what it takes as it appears on screen, so there is no list to keep.",
            links: [
              { href: "/demo/how-it-works/build-rules", label: "The build rules" },
              { href: "/demo/settings", label: "Appearance" },
            ],
            aside: <ReachPicture />,
          },
          {
            id: "describe",
            title: "Describe a table",
            text: "Above every table, a sentence becomes the table's own filters, sort and grouping, which you can then change by hand.",
            links: [{ href: "/components/table-toolbar", label: "Table toolbar" }],
            aside: <DescribePicture />,
          },
          {
            id: "agents",
            title: "Agents get the same reach",
            text: "The same records, actions and undo, over MCP. Each agent has permissions of its own, and Disconnect ends its access at once.",
            links: [
              { href: "/demo/settings/permissions", label: "AI permissions" },
              { href: "/docs/agents#app", label: "How to build this" },
            ],
            aside: <AgentsPicture />,
          },
        ]}
      />
    </>
  );
}
