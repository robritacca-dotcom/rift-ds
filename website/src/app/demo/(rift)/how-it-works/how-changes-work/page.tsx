/**
 * /demo/how-it-works/how-changes-work: what happens between an agent's request and
 * the change on the page, a picture for each step. The actions are RIFT_ACTIONS
 * (lib/order-actions.ts) and the tools the demo group of MCP_TOOLS
 * (lib/mcp-tools.ts); the prose is the owner's.
 */

import type { Metadata } from "next";
import { Prose } from "rift-ds/components/Prose/Prose";
import { Table } from "rift-ds/components/Table/Table";
import { GuideRows, GuideSection } from "@/components/demos/guide";
import { ApplyPicture, LogPicture, NoticePicture, PermissionPicture, PreviewPicture, UndonePicture } from "@/components/demos/guidePictures";
import { DemoPageHeader } from "@/components/demos/RiftDemo";
import { allDemoPages, demoById } from "@/data/demos";
import { MCP_TOOLS } from "@/lib/mcp-tools";
import { RIFT_ACTIONS, RIFT_ACTION_IDS } from "@/lib/order-actions";

export const metadata: Metadata = { title: "How changes work" };

const demo = demoById("rift")!;
const demoTools = MCP_TOOLS.filter((tool) => tool.group === "demo");
/* A tool's blurb is written to follow its name; in a table it opens a sentence. */
const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}${text.endsWith(".") ? "" : "."}`;

export default function Page() {
  return (
    <>
      <DemoPageHeader title="How changes work" description={allDemoPages(demo).find((page) => page.id === "how-changes-work")!.description} />
      <Prose>
        <p>Until you connect an agent, the page keeps your changes to itself. Connecting opens a store on the server, and from then on the page, Rift AI and your agent all read and change the same records through it.</p>
      </Prose>
      <GuideRows
        numbered
        label="From request to change"
        rows={[
          { id: "preview", title: "Preview", text: "Your agent asks what a change would do. The server works it out over the records as they are now, and changes nothing.", aside: <PreviewPicture /> },
          { id: "permission", title: "Permission", text: "The first time an agent would use a kind of change, your page asks whether it may. One you blocked is refused at once.", aside: <PermissionPicture /> },
          { id: "apply", title: "Agree and apply", text: "You agree, and that plan is applied, only if its records have not moved since the preview.", aside: <ApplyPicture /> },
          { id: "log", title: "Log", text: "The change is logged as the ids of its records, an action name and any value you set or picked. The only words of yours it keeps are the names you give reports.", aside: <LogPicture /> },
          { id: "show", title: "Show", text: "The page sees the store move, rebuilds the records from the log, and tells you who changed what.", aside: <NoticePicture /> },
          { id: "undo", title: "Undo", text: "An undo, from anywhere, takes back the change it names, or the latest one, and is logged the same way. Anything changed again since is left as it is.", aside: <UndonePicture /> },
        ]}
      />
      <GuideSection id="can-change" title="What an agent can change">
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          columns={[
            { key: "action", header: "Action", rowHeader: true },
            { key: "does", header: "What it does" },
          ]}
          rows={RIFT_ACTION_IDS.map((id) => ({ id, cells: { action: RIFT_ACTIONS[id].label, does: RIFT_ACTIONS[id].description } }))}
        />
      </GuideSection>
      <GuideSection id="tools" title="The demo tools" lead="What an agent calls, over MCP.">
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          columns={[
            { key: "tool", header: "Tool", rowHeader: true, mono: true },
            { key: "does", header: "What it does" },
          ]}
          rows={demoTools.map((tool) => ({ id: tool.name, cells: { tool: tool.name, does: sentence(tool.blurb) } }))}
        />
      </GuideSection>
      <GuideSection id="limits" title="What is kept, and for how long" lead="The records are fictional, and a store disappears a day after it was last used. Limits on how fast and how much anyone can change keep the demo up for everyone. If it is ever paused, the page goes on working on its own." />
    </>
  );
}
