/**
 * /demo/how-it-works/ai-layer: the Rift demo's AI layer, the assistant, the
 * actions it shares with the page, confirming, Describe and agents. The action
 * names come from ORDER_ACTIONS (lib/order-actions.ts); the prose is the owner's,
 * so the page is in the chat corpus.
 */

import type { Metadata } from "next";
import NextLink from "next/link";
import { Heading } from "rift-ds/components/Heading/Heading";
import { Link } from "rift-ds/components/Link/Link";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { allDemoPages, demoById } from "@/data/demos";
import { ORDER_ACTIONS, ORDER_ACTION_IDS } from "@/lib/order-actions";

/* "A, B and C", in the reader's words: the catalogue's own labels, so a new action is named here the day it lands. */
const listOf = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export const metadata: Metadata = { title: "The AI layer" };

const demo = demoById("rift")!;

/** A heading, its prose and the links that go deeper: one part of the layer. */
function Part({ id, title, children, links }: { id: string; title: string; children: React.ReactNode; links: { href: string; label: string }[] }) {
  return (
    <Stack as="section" gap="400" aria-labelledby={id}>
      <Heading level={2} tier="heading-3" id={id}>
        {title}
      </Heading>
      <Prose>{children}</Prose>
      <Stack direction="row" gap="400" wrap>
        {links.map((link) => (
          <Link /* density: compact by design, a link list on a reading page */ key={link.href} href={link.href} variant="standalone" size="compact" iconRight="arrow_forward" linkComponent={NextLink}>
            {link.label}
          </Link>
        ))}
      </Stack>
    </Stack>
  );
}

export default function AiLayerPage() {
  return (
    <>
      <DemoPageHeader
        title="The AI layer"
        description={allDemoPages(demo).find((page) => page.id === "ai-layer")!.description}
      />

      <Part id="assistant" title="The assistant" links={[{ href: "/docs/chat", label: "The chat widget" }, { href: "/components/ai-chat", label: "AI chat" }]}>
        <p>
          Rift AI is Rift&apos;s chat widget, set up for this demo. It reads what you point at: tick orders, or highlight a figure or a cell, and &quot;these&quot; or &quot;this&quot; means that. It answers with tools that query the same orders the table shows, your changes included, so every figure it gives is counted rather than guessed.
        </p>
      </Part>

      <Part id="actions" title="Actions, defined once" links={[{ href: "/components/action-card", label: "Action card" }]}>
        <p>
          {listOf(ORDER_ACTION_IDS.map((id) => ORDER_ACTIONS[id].label))} are each defined once: which orders they apply to, which they leave alone and why, and what they write. That one definition is the selection bar&apos;s button, the assistant&apos;s proposal card and an agent&apos;s tool, so the three can never do different things to the same orders.
        </p>
      </Part>

      <Part id="confirm" title="Nothing changes on words alone" links={[{ href: "/demo/how-it-works/behind-the-scenes", label: "Behind the scenes" }]}>
        <p>
          The first time the assistant would use a kind of change, it asks whether it may: once, always, or not at all. Then it proposes the change on a card that says what it will do, and only your Confirm on that card applies it; typing yes does not. An agent works the same way: it previews a change first and can apply only the change it previewed, and only if the orders have not moved since. Every change, from anyone, can be undone.
        </p>
      </Part>

      <Part id="describe" title="Describe" links={[{ href: "/components/table-toolbar", label: "Table toolbar" }, { href: "/components/data-table", label: "Data table" }]}>
        <p>
          Describe, above every table, turns a sentence such as &quot;overdue orders over $50,000, largest first&quot; into the table&apos;s own filters, sort and grouping, which you can then change by hand. Each table is defined once, and that one definition is what Describe, Rift AI and a connected agent all change, so asking Rift AI or an agent to sort the customers from any page takes you there and sorts them.
        </p>
      </Part>

      <Part id="agents" title="Agents" links={[{ href: "/demo/how-it-works/connect", label: "Connect an agent" }, { href: "/demo/permissions", label: "Permissions" }, { href: "/docs/ai-actions", label: "How to build this" }]}>
        <p>
          An agent such as Claude reaches the same orders, the same actions and the same undo through this site&apos;s MCP server. It sees what you have ticked and how your table is filtered, and its changes show on your page with its name and an Undo. The Permissions page lists every agent that has joined, each with permissions of its own, and Disconnect there ends its access at once.
        </p>
      </Part>
    </>
  );
}
