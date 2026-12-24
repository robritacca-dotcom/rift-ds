/**
 * /demo/how-it-works/connect: connecting an agent to the Rift demo, step by step,
 * and what to try. The setup snippets are MCP_CLIENTS (lib/mcp-clients.ts) and the
 * prompts the demo registry's (data/demos/registry.json); the prose is the owner's.
 */

import type { Metadata } from "next";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { GuideRows, GuideSection } from "@/components/demos/guide";
import { AgentStatesPicture, PromptList } from "@/components/demos/guidePictures";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";
import { MCP_APP_CLIENTS, MCP_CLIENTS } from "@/lib/mcp-clients";

export const metadata: Metadata = { title: "Connect an agent" };

const demo = demoById("rift")!;

export default function Page() {
  return (
    <>
      <DemoPageHeader title="Connect an agent" description={allDemoPages(demo).find((page) => page.id === "connect")!.description} />
      <GuideRows
        numbered
        label="Connecting an agent"
        rows={[
          {
            id: "setup",
            title: "Add the server",
            text: "Give your agent this site's MCP server once. It needs no key and no account.",
            aside: (
              <Stack gap="500">
                <CodeBlock tabs={MCP_CLIENTS.map((client) => ({ value: client.id, label: client.label, code: client.snippet }))} />
                {MCP_APP_CLIENTS.map((client) => (
                  <Prose key={client.id}>
                    <p>In {client.label}:</p>
                    <ol>
                      {client.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </Prose>
                ))}
              </Stack>
            ),
          },
          {
            id: "pair",
            title: "Hand it this page",
            text: (
              <ol>
                <li>Choose MCP in the top bar, then Connect an agent.</li>
                <li>Copy the prompt, which carries your page&apos;s code, and paste it into your agent.</li>
                <li>Keep the demo open beside it. Changes show within a couple of seconds.</li>
              </ol>
            ),
            aside: <AgentStatesPicture />,
          },
          { id: "try", title: "Try it", text: "Paste one of these. The agent previews a change first. One on Ask first waits for your answer on this page. The rest are made at once, with Undo.", aside: <PromptList prompts={demo.starters} /> },
        ]}
      />
      <GuideSection id="from-agent" title="Or start from the agent" lead={`Ask it to open the ${demo.label}, and it gives you a link to a page that is already connected.`} />
    </>
  );
}
