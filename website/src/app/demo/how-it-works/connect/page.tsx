/**
 * /demo/how-it-works/connect: connecting an agent to the Rift demo, step by step,
 * and what to try. The setup snippets are MCP_CLIENTS (lib/mcp-clients.ts) and the
 * prompts the demo registry's (data/demos/registry.json); the prose is the owner's,
 * so the page is in the chat corpus.
 */

import type { Metadata } from "next";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { Heading } from "rift-ds/components/Heading/Heading";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { allDemoPages, demoById } from "@/data/demos";
import { MCP_APP_CLIENTS, MCP_CLIENTS } from "@/lib/mcp-clients";

export const metadata: Metadata = { title: "Connect an agent" };

const demo = demoById("rift")!;

export default function Page() {
  return (
    <>
      <DemoPageHeader
        title="Connect an agent"
        description={allDemoPages(demo).find((page) => page.id === "connect")!.description}
      />
      <Stack as="section" gap="400" aria-labelledby="setup">
        <Heading level={2} tier="heading-3" id="setup">
          1. Connect your agent
        </Heading>
        <Prose>
          <p>
            The demo is reached through this site&apos;s MCP server, the same one that serves the design system&apos;s documentation. Add it to your agent once, with no key and no account.
          </p>
          {MCP_APP_CLIENTS.map((client) => (
            <div key={client.id}>
              <p>In {client.label}:</p>
              <ol>
                {client.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
          <p>In a coding agent, add it the way your tool takes a server:</p>
        </Prose>
        <CodeBlock tabs={MCP_CLIENTS.map((client) => ({ value: client.id, label: client.label, code: client.snippet }))} />
      </Stack>

      <Stack as="section" gap="400" aria-labelledby="pair">
        <Heading level={2} tier="heading-3" id="pair">
          2. Hand it this page
        </Heading>
        <Prose>
          <ol>
            <li>On any page, choose MCP in the top bar, just before Agent, then Connect an agent in the panel it opens. The changes you have already made come with you.</li>
            <li>Copy the prompt it shows, which carries your page&apos;s code, and paste it into your agent.</li>
            <li>Keep the demo open beside the agent. Everything it changes shows there within a couple of seconds.</li>
          </ol>
          <p>
            Once your agent has been in touch, the MCP button wears its logo (or a status dot, for an agent with none), and its ring shows what the page can see of it: still while it rests, turning while its requests come in, holding and glowing while a change of its waits for your yes, green when one lands, and red when a request fails. What it thinks between requests stays in your agent, so the page never shows that.
          </p>
          <p>
            You can also start from the agent: ask it to open the {demo.label}, and it gives you a link to the page that is already connected.
          </p>
        </Prose>
      </Stack>

      <Stack as="section" gap="400" aria-labelledby="try">
        <Heading level={2} tier="heading-3" id="try">
          3. Try it
        </Heading>
        <Prose>
          <p>Ask your agent things like:</p>
          <ul>
            {demo.starters.map((starter) => (
              <li key={starter}>{starter}</li>
            ))}
          </ul>
          <p>
            For a change, the agent first previews it: which orders it would touch, which it would leave alone and why, and what they would become. Nothing changes until you agree and it applies the preview. Your agent may also ask your permission before it applies anything; that is your agent&apos;s own check, on top of this one.
          </p>
          <p>
            When it applies a change, the demo shows a notice naming the agent, with Show to see the orders it changed and an Undo; a table view it sets gets the same notice. The page&apos;s own assistant sees the change too, so you can ask it what just happened.
          </p>
        </Prose>
      </Stack>
    </>
  );
}
