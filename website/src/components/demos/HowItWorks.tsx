/**
 * How it works, the one page each demo has under that name: what the demo is, the
 * three ways to change it, what happens to a change, and how to connect an agent.
 * Written once and drawn by every demo inside its own frame, from that demo's own
 * facts (a `DemoGuide`).
 *
 * What can be read from the demo's app is read from it, so the page cannot say
 * something the app does not do: the assistant's name, where Permissions and
 * Activity are, which changes start on Ask first (an action's `impact`) and which
 * cannot be undone. An action a guide names that the app does not have stops the
 * build. The setup snippets are MCP_CLIENTS (lib/mcp-clients.ts).
 */

import NextLink from "next/link";
import type { AppDefinition } from "rift-ds/app";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Link } from "rift-ds/components/Link/Link";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Timeline } from "rift-ds/components/Timeline/Timeline";
import { MCP_CLIENTS, MCP_ENDPOINT } from "@/lib/mcp-clients";
import { GuideLinks, GuideSection } from "./guide";
import { WaysInPicture } from "./guidePictures";

export interface DemoGuide {
  /** The demo's app, as the framework reads it. */
  app: AppDefinition;
  /** What the demo is, in a sentence or two: the line under the page's title. */
  what: string;
  /** What a person does on the page, in a few words, for the first of the three ways in. */
  onPage: string;
  /** Three changes in the demo's own records, each an action of the app and the line the log would show for it. */
  changes: readonly [GuideChange, GuideChange, GuideChange];
  /** What the codes an agent joins this demo by start with, as "SHOP". */
  codePrefix: string;
  /** Something to ask a connected agent for, in the demo's own records. */
  ask: string;
  /** The demo's Spec page (DemoSpec.tsx), where it has one: who it is for, what each flow can do and how it is tested. */
  specPath?: string;
}

interface GuideChange {
  /** The id of the action that makes it. */
  action: string;
  /** The change as made: "ORD-1019957 refunded". */
  what: string;
}

const list = (words: readonly string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words.at(-1)}` : words[0]);

export function HowItWorks({ app, onPage, changes, codePrefix, ask, specPath }: Omit<DemoGuide, "what">) {
  for (const change of changes) if (!app.actions.some((action) => action.id === change.action)) throw new Error(`How it works names "${change.action}", which is not an action of ${app.name}.`);
  if (!app.permissionsPath || !app.activityPath) throw new Error(`How it works links ${app.name}'s Permissions and Activity pages, and the app declares neither.`);
  const assistant = app.assistant;
  const askFirst = app.actions.filter((action) => action.impact === "high").map((action) => action.label);
  const forGood = app.actions.filter((action) => typeof action.undo === "object").map((action) => action.label);

  return (
    <>
      <WaysInPicture assistant={assistant} onPage={onPage} changes={[changes[0].what, changes[1].what, changes[2].what]} />

      <GuideSection id="changes" title="How a change works" lead={`Each kind of change has one setting, for ${assistant} and for each agent on its own. The ones that could do harm, such as ${list(askFirst.slice(0, 2))}, start on Ask first. The rest start on Always allow.`}>
        <DescriptionList /* density: a reading page, drawn at the article's size */
          layout="inline"
          dividers
          termWidth="narrow"
          items={[
            { term: "Ask first", details: "The change waits on a card for you to press Allow once, Always allow or Don\u2019t allow. Typing yes does not count. An agent\u2019s request asks on this page the same way." },
            { term: "Always allow", details: "The change is made at once, and its card shows what changed." },
            { term: "Blocked", details: "Nothing is made. Only the AI permissions page lifts it." },
          ]}
        />
        <Prose>
          <p>
            Whoever makes a change, Activity lists it with who made it, and Undo takes it back.
            {forGood.length > 0 && ` One that cannot be undone, such as ${list(forGood.slice(0, 2))}, says so before it is made.`}
          </p>
        </Prose>
        <GuideLinks
          links={[
            { href: app.permissionsPath, label: "AI permissions" },
            { href: app.activityPath, label: "Activity" },
            ...(specPath ? [{ href: specPath, label: "The spec, and how it is tested" }] : []),
          ]}
        />
      </GuideSection>

      <GuideSection id="connect" title="Connect your agent" lead="Claude, or any agent that speaks MCP, gets the same records, the same changes and the same Undo.">
        <Timeline /* density: a reading page, drawn at the article's size */
          numbered
          items={[
            {
              title: "Add the server",
              description: (
                <Stack gap="300">
                  <span>Give your agent this site’s MCP server once. It needs no key and no account. A Claude app takes the address as a custom connector, under Settings, then Connectors.</span>
                  <CodeBlock tabs={[...MCP_CLIENTS.map((client) => ({ value: client.id, label: client.label, code: client.snippet })), { value: "claude-apps", label: "Claude apps", code: MCP_ENDPOINT }]} />
                </Stack>
              ),
            },
            { title: "Hand it this page", description: `Choose MCP in the top bar, then Connect an agent. Copy the prompt it shows, which carries your page\u2019s code (it starts ${codePrefix}-), and paste it into your agent.` },
            {
              title: "Ask it for something",
              description: (
                <Stack gap="300">
                  <span>Paste a request like this one, and keep this page open beside your agent. The change shows here within a couple of seconds.</span>
                  <CodeBlock code={ask} />
                </Stack>
              ),
            },
          ]}
        />
      </GuideSection>

      <GuideSection
        id="built-with"
        title="Built with"
        lead={
          <>
            Every page here is drawn with{" "}
            <Link /* density: an inline link in a sentence, at the sentence's type */ href="/components" linkComponent={NextLink}>
              the Rift design system
            </Link>
            . The assistant, the permissions, the log and the agent’s tools come from{" "}
            <Link /* density: an inline link in a sentence, at the sentence's type */ href="/docs/agents" linkComponent={NextLink}>
              its app framework
            </Link>
            , and each part keeps{" "}
            <Link /* density: an inline link in a sentence, at the sentence's type */ href="/docs/agents#rules" linkComponent={NextLink}>
              the build rules
            </Link>
            .
          </>
        }
      />
    </>
  );
}
