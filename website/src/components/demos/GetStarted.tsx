/**
 * The Get started page every demo's rail leads to: the way on from a demo to building
 * with Rift, in four short steps, each leading to its part of the full guide
 * (/docs/get-started). One body, drawn inside each demo's own shell, so a reader never
 * leaves the demo they are in. The commands are the guide's own (lib/install-snippets.ts).
 */

import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { GuideRows } from "@/components/demos/guide";
import { InstallCode } from "@/components/demos/InstallCode";
import { AI_APP_SNIPPET, AGENT_PROMPT, PRESET_SNIPPET, QUICK_START_SNIPPET } from "@/lib/install-snippets";

/** What the page says under its title, in a demo whose pages are its app's own rows. */
export const GET_STARTED_ABOUT = "The short way to build your own app with Rift, the system this demo is made of.";
/** Where its one action leads. */
export const GET_STARTED_GUIDE = "/docs/get-started";

export function GetStarted() {
  return (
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
          text: "Give your coding agent this line in the folder your app belongs in. It builds a running app and tells you the address to open.",
          links: [{ href: "/docs/get-started#agent-quickstart", label: "Set up an agent" }],
          aside: <InstallCode code={AGENT_PROMPT} snippet="agent-prompt" />,
        },
        {
          id: "ai-app",
          title: "Build an app like this one",
          text: "Say what a feature holds and what can be done to it. Its page, chat, MCP tools, permissions and activity log follow.",
          links: [{ href: "/docs/agents#app", label: "Agents" }],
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
  );
}
