/**
 * /demo/how-it-works/behind-the-scenes: what happens between an agent's request and
 * the change on the page. The actions are ORDER_ACTIONS (lib/order-actions.ts) and
 * the tools the demo group of MCP_TOOLS (lib/mcp-tools.ts); the prose is the owner's.
 */

import type { Metadata } from "next";
import { Heading } from "rift-ds/components/Heading/Heading";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Timeline } from "rift-ds/components/Timeline/Timeline";
import { Table } from "rift-ds/components/Table/Table";
import { allDemoPages, demoById } from "@/data/demos";
import { MCP_TOOLS } from "@/lib/mcp-tools";
import { ORDER_ACTIONS, ORDER_ACTION_IDS } from "@/lib/order-actions";

export const metadata: Metadata = { title: "Behind the scenes" };

const demo = demoById("rift")!;
const demoTools = MCP_TOOLS.filter((tool) => tool.group === "demo");

export default function Page() {
  return (
    <>
      <DemoPageHeader
        title="Behind the scenes"
        description={allDemoPages(demo).find((page) => page.id === "behind-the-scenes")!.description}
      />
      <Stack as="section" gap="400" aria-label="The sequence">
        <Prose>
          <p>
            Until you connect an agent, the page keeps your changes to itself. Connecting opens a store on the server, named by the code, and from then on the page, its assistant and your agent all read and change the same orders through it.
          </p>
        </Prose>
        <Timeline
          /* density: prose on a reading page, at reading size whatever the shell's density */
          numbered
          items={[
            { title: "Preview", description: "Your agent asks for a preview. The server works out the change over the orders as they are now and holds the plan under an id. Nothing changes." },
            { title: "Permission", description: "The first time an agent would use a kind of change, your page asks whether it may: once, always, or not at all. One you blocked is refused at once, and an agent you disconnected can do nothing." },
            { title: "Agree and apply", description: "You agree, and the agent applies that plan by its id. The server works the plan out again and applies it only if those orders have not moved since the preview." },
            { title: "Log", description: "The change goes into the store’s log, which keeps order ids and action names only, never words anyone typed." },
            { title: "Show", description: "The page notices the store moved, rebuilds the orders from the log, and shows the change with an Undo." },
            { title: "Undo", description: "An undo, from anywhere, reverses the latest change and goes into the log the same way." },
          ]}
        />
        <Prose>
          <p>
            The orders are fictional. A store disappears a day after its last change, and limits on how fast and how much anyone can change keep the demo up for everyone. If the demo is ever paused, the page goes on working on its own.
          </p>
        </Prose>

        <Heading level={2} tier="heading-3">
          What an agent can change
        </Heading>
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          columns={[
            { key: "action", header: "Action", rowHeader: true },
            { key: "does", header: "What it does" },
          ]}
          rows={ORDER_ACTION_IDS.map((id) => ({ id, cells: { action: ORDER_ACTIONS[id].label, does: ORDER_ACTIONS[id].description } }))}
        />

        <Heading level={2} tier="heading-3">
          The demo tools
        </Heading>
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          columns={[
            { key: "tool", header: "Tool", rowHeader: true, mono: true },
            { key: "does", header: "What it does" },
          ]}
          rows={demoTools.map((tool) => ({ id: tool.name, cells: { tool: tool.name, does: tool.blurb } }))}
        />
      </Stack>
    </>
  );
}
