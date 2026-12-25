/**
 * /demo/how-it-works/build-rules: the rules this demo is built by, explained and
 * then shown whole. The file is agent-ready.md at the repo root, copied to public/
 * on every build (scripts/sync-blueprints.mjs), so the page reads the real one. Its
 * general part is also the skill a project gets from `npx rift-ds init`.
 */

import fs from "fs";
import path from "path";
import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { Prose } from "rift-ds/components/Prose/Prose";
import { markdownComponents } from "rift-ds/markdown";
import { PACKAGE_NAME } from "@/config/brand.generated";
import { GuideLinks, GuideRows, GuideSection } from "@/components/demos/guide";
import { BuildCheckPicture, LogPicture, OneActionPicture, PermissionPicture, ReachPicture } from "@/components/demos/guidePictures";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";

export const metadata: Metadata = { title: "The build rules" };

const FILE = "agent-ready.md";
const demo = demoById("rift")!;

/* The file sits inside a section of this page, so its headings start a level below the section's own. */
const FILE_ELEMENTS = { ...markdownComponents, h1: "h3", h2: "h3", h3: "h4" } as const;

export default function BuildRulesPage() {
  const rules = fs.readFileSync(path.join(process.cwd(), "public", FILE), "utf-8");
  return (
    <>
      <DemoPageHeader title="The build rules" description={allDemoPages(demo).find((page) => page.id === "build-rules")!.description} />
      <GuideRows
        label="The rules that matter most"
        rows={[
          {
            id: "reach",
            title: "If it is on screen, an agent can reach it",
            text: "Every button, menu and setting has a way in for Rift AI and for your own agent, with the same choices and the same result. A new part is not finished until that is true of it.",
            aside: <ReachPicture />,
          },
          {
            id: "once",
            title: "Write each action once",
            text: "One definition says what an action does, what it takes and how it is undone. The button, the card, the agent's tool and the log all read it, so they cannot disagree.",
            links: [{ href: "/demo/how-it-works/how-changes-work", label: "How changes work" }],
            aside: <OneActionPicture />,
          },
          {
            id: "permission",
            title: "You decide what each agent may do",
            text: "Every action is on Blocked, Ask first or Always allow. What could do harm starts on Ask first, and no agent can change its own permissions.",
            links: [{ href: "/demo/settings/permissions", label: "AI permissions" }],
            aside: <PermissionPicture />,
          },
          {
            id: "back",
            title: "Show every change, with a way back",
            text: "Whoever made it, a change lands the same way: what it was, what it is now, and Undo. All of it is recorded.",
            links: [{ href: "/demo/activity", label: "Activity" }],
            aside: <LogPicture />,
          },
          {
            id: "build",
            title: "The build holds the rules",
            text: "Each time this site is built, a check reads every button and setting in the demo. One with no way in for an agent stops the build, unless it is marked as yours alone with a reason, like choosing a file on your device.",
            aside: <BuildCheckPicture />,
          },
        ]}
      />
      <GuideSection id="yours" title="Use them in your own app" lead="The rules are written for any app, not only this one. Installing the agent skills adds them to your project, so your coding agent builds to them too.">
        <CodeBlock code={`npx ${PACKAGE_NAME} init`} language="bash" showCopy />
        <GuideLinks
          links={[
            { href: "/docs/agents#app", label: "Build an app with an assistant" },
            { href: "/docs/get-started", label: "Get started" },
            { href: `/${FILE}`, label: "The file on its own" },
          ]}
        />
      </GuideSection>
      <GuideSection id="file" title="The file itself" lead="This is the whole file, as the demo is built from it. The last part is about this demo alone, and is left out of the copy your project gets.">
        <Prose>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={FILE_ELEMENTS}>
            {rules}
          </ReactMarkdown>
        </Prose>
      </GuideSection>
    </>
  );
}
