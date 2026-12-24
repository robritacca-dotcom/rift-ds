/**
 * /demo/get-started: the way on from the demo to building with Rift, in four short
 * steps, each leading to its part of the full guide (/docs/get-started). The
 * commands are the guide's own (lib/install-snippets.ts); the prose is the owner's.
 */

import type { Metadata } from "next";
import { Button } from "rift-ds/components/Button/Button";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { GuideRows } from "@/components/demos/guide";
import { InstallCode } from "@/components/demos/InstallCode";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";
import { AI_APP_SNIPPET, INIT_MCP_SNIPPET, PRESET_SNIPPET, QUICK_START_SNIPPET } from "@/lib/install-snippets";

export const metadata: Metadata = { title: "Get started" };

const demo = demoById("rift")!;

export default function GetStartedPage() {
  return (
    <>
      <DemoPageHeader
        title="Get started"
        description={allDemoPages(demo).find((page) => page.id === "get-started")!.description}
        actions={<Button /* density: a reading page's one action, drawn at the article's size */ variant="primary" label="Read the full guide" iconRight="arrow_forward" href="/docs/get-started" />}
      />
      <GuideRows
        label="Building with Rift"
        rows={[
          {
            id: "install",
            title: "Install it",
            text: "In a Next.js app, three commands add the package, set up the app and give you a first page. Any other React 19 app can use the components too.",
            links: [{ href: "/docs/get-started#quick-start", label: "Install" }],
            aside: <InstallCode code={QUICK_START_SNIPPET} snippet="quick-start" />,
          },
          {
            id: "your-agent",
            title: "Hand it to your agent",
            text: "One command connects your coding agent to Rift, so it looks up exact props and checks the code it writes. It needs no key and no account.",
            links: [{ href: "/docs/get-started#agent-quickstart", label: "Set up an agent" }],
            aside: <InstallCode code={INIT_MCP_SNIPPET} snippet="init-mcp" />,
          },
          {
            id: "ai-app",
            title: "Build an app like this one",
            text: "Say what a feature holds and what can be done to it. Its page, chat, MCP tools, permissions and activity log follow.",
            links: [{ href: "/docs/ai-actions", label: "AI actions" }],
            aside: <InstallCode code={AI_APP_SNIPPET} snippet="init-app-ai" />,
          },
          {
            id: "theme",
            title: "Make it yours",
            text: "Every colour, font and corner is a CSS variable. Wear a shipped theme with one attribute, or design your own in the playground.",
            links: [
              { href: "/foundations/themes", label: "Themes" },
              { href: "/playground", label: "Playground" },
            ],
            aside: <CodeBlock code={PRESET_SNIPPET} language="tsx" showCopy />,
          },
        ]}
      />
    </>
  );
}
