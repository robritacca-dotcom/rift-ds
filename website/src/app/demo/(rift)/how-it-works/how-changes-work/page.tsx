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
import { AnsweredPicture, ApplyPicture, BlockedPicture, ChainBlockedPicture, ChainMadePicture, ChainPicture, LogPicture, MadeAtOncePicture, NoticePicture, PermissionPicture, PreviewPicture, UndonePicture } from "@/components/demos/guidePictures";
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
        <p>From your first change, or your first message to Rift AI, the server keeps a Shop of your own. The page, Rift AI and any agent you connect all read and change the same records through it.</p>
      </Prose>
      <GuideRows
        numbered
        label="From request to change"
        rows={[
          { id: "preview", title: "Preview", text: "Your agent asks what a change would do. The server works it out over the records as they are now, and changes nothing.", aside: <PreviewPicture /> },
          { id: "apply", title: "Permission", text: "Each kind of change has one setting, on the AI permissions page: Ask first, Always allow or Blocked. What each one does is below. Nothing is made if its records have moved since the preview.", aside: <PermissionPicture /> },
          { id: "log", title: "Log", text: "The change is logged as the ids of its records, an action name and any value you set or picked. The only words of yours it keeps are the short ones a change takes, such as the name you give a report or a customer. The Activity page lists what every agent did, and a line opens beside it with the details.", aside: <LogPicture /> },
          { id: "show", title: "Show", text: "The page sees your Shop change, lays the changes over its records, and tells you who changed what.", aside: <NoticePicture /> },
          { id: "undo", title: "Undo", text: "Press Undo on the card, or tell Rift AI to undo it. An undo takes back the change you name, or the latest one, and is logged the same way. On the page and with Rift AI, Undo is there for a day. If a record has changed again since, what still stands as the change left it is put back and the rest is left as it is.", aside: <UndonePicture /> },
        ]}
      />
      <GuideSection id="flow" title="Every path a change can take" lead="The same refund, on each setting. Changes that could do harm, like a refund, start on Ask first. The rest start on Always allow. Nothing starts Blocked.">
        <GuideRows
          label="What each setting does"
          level={3}
          rows={[
            { id: "ask-first", title: "Ask first", text: "Rift AI shows you the change and asks to make it. There is one question, and allowing it is the only yes it needs.", aside: <ApplyPicture /> },
            { id: "answers", title: "Your answer", text: "Allow once makes this refund, and the next one asks again. Always allow makes it, and moves Refund to Always allow. Don't allow makes nothing, and the next one asks again.", aside: <AnsweredPicture /> },
            { id: "always-allow", title: "Always allow", text: "The change is made as you ask for it. You still get its card, with what changed and Undo. One exception: a change that removes, cancels or refunds several records at once still waits for you.", aside: <MadeAtOncePicture /> },
            { id: "blocked", title: "Blocked", text: "Nothing is made, the first time or any other. The card takes you to the AI permissions page, the only place to block or unblock.", links: [{ href: "/demo/settings/permissions", label: "AI permissions" }], aside: <BlockedPicture /> },
          ]}
        />
        <Table /* density: a reading page, drawn at the article's size */
          bordered
          caption="The first time you ask for a change, and the next time"
          captionHidden
          columns={[
            { key: "setting", header: "Setting", rowHeader: true },
            { key: "press", header: "You press" },
            { key: "first", header: "The first time" },
            { key: "next", header: "The next time" },
            { key: "agent", header: "When your agent asks" },
          ]}
          rows={[
            { id: "once", cells: { setting: "Ask first", press: "Allow once", first: "Made, with Undo", next: "Asks again", agent: "The same question, on your page" } },
            { id: "always", cells: { setting: "Ask first", press: "Always allow", first: "Made, with Undo", next: "Made at once, with Undo", agent: "The same question, on your page" } },
            { id: "no", cells: { setting: "Ask first", press: "Don't allow", first: "Not made", next: "Asks again", agent: "The same question, on your page" } },
            { id: "standing", cells: { setting: "Always allow", press: "Nothing", first: "Made at once, with Undo", next: "Made at once, with Undo", agent: "Made at once, with a notice" } },
            { id: "blocked", cells: { setting: "Blocked", press: "Open AI permissions", first: "Not made", next: "Not made, until you unblock it", agent: "Refused, with nothing shown" } },
          ]}
        />
        <Prose>
          <p>Rift AI and each agent have settings of their own, so allowing one never allows another.</p>
          <p>A setting covers every way of making a change. Editing a product to set its price follows Change prices, and editing a storefront to pay into another account follows Choose payout account. Cancelling a paid order refunds it, so blocking Refund blocks Cancel orders too.</p>
        </Prose>
      </GuideSection>
      <GuideSection id="several" title="Several changes at once" lead="Ask for two or more things in one message, like cancelling an order and changing a price, and you get one card with a section for each, in the order they are made.">
        <GuideRows
          label="How several changes are asked for and made"
          level={3}
          rows={[
            { id: "several-ask", title: "One question", text: "If any of them is on Ask first, the card asks once for all of them. Always allow covers each one that would have asked, and the card names them. If your agent asks, the same sections open on your page.", aside: <ChainPicture /> },
            { id: "several-made", title: "One result", text: "They are made together, and one Undo takes all of them back. If every one is on Always allow, nothing is asked and you go straight to this card.", aside: <ChainMadePicture /> },
            { id: "several-blocked", title: "One is Blocked", text: "None of them is made, because a later change can depend on an earlier one. The card marks which one is Blocked. You can still ask for the others on their own.", links: [{ href: "/demo/settings/permissions", label: "AI permissions" }], aside: <ChainBlockedPicture /> },
          ]}
        />
      </GuideSection>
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
      <GuideSection id="limits" title="What is kept, and for how long" lead="The records are fictional, and your Shop is deleted a day after it was last used. Limits on how fast and how much anyone can change keep the demo up for everyone. If it is ever paused, the page goes on working on its own." />
    </>
  );
}
