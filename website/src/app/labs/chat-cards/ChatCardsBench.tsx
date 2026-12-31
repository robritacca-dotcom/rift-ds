"use client";

import type { ReactNode } from "react";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { PageOpenedCard } from "rift-ds/chat";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { AgentPlan } from "rift-ds/components/AgentPlan/AgentPlan";
import { ArtifactCard } from "rift-ds/components/ArtifactCard/ArtifactCard";
import { Button } from "rift-ds/components/Button/Button";
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { CodeDiff } from "rift-ds/components/CodeDiff/CodeDiff";
import { InterruptCard, type InterruptCardOption } from "rift-ds/components/InterruptCard/InterruptCard";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { QuestionCard, QuestionSummary, type QuestionCardQuestion } from "rift-ds/components/QuestionCard/QuestionCard";
import { SourceTrail } from "rift-ds/components/SourceTrail/SourceTrail";
import { Table } from "rift-ds/components/Table/Table";
import { ThemeToggle } from "rift-ds/components/ThemeToggle/ThemeToggle";
import { ToolCall } from "rift-ds/components/ToolCall/ToolCall";
import { UsageCard } from "rift-ds/components/UsageCard/UsageCard";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import { ChatReceipt } from "@/components/demos/orders/ChatReceipt";
import styles from "./ChatCardsBench.module.css";

/* All content here is fictional set dressing. */

const noop = () => {};

const APPROVAL: InterruptCardOption[] = [
  { value: "allow-once", label: "Allow once", icon: "check", variant: "primary", answeredLabel: "Allowed once" },
  { value: "allow-always", label: "Always allow", icon: "done_all", answeredVariant: "positive", answeredLabel: "Always allowed" },
  { value: "deny", label: "Deny", icon: "block", answeredVariant: "error", answeredLabel: "Denied" },
];

const WRITE_ARGS = `{
  "path": "src/routes/checkout.ts",
  "bytes": 2048
}`;

const DIFF = `--- a/src/lib/normalize.ts
+++ b/src/lib/normalize.ts
@@ -12,7 +12,8 @@ export function normalizeLabel(input: string) {
 export function normalizeLabel(input: string) {
   const trimmed = input.trim();
-  if (!trimmed) return '';
-  return trimmed.toUpperCase();
+  if (!trimmed) return DEFAULT_LABEL;
+  const upper = trimmed.toLocaleUpperCase();
+  return truncate(upper, MAX_LABEL_LENGTH);
 }`;

const FRAMEWORK: QuestionCardQuestion = {
  id: "framework",
  prompt: "Which framework?",
  options: [
    { value: "next", label: "Next.js" },
    { value: "vite", label: "Vite" },
    { value: "remix", label: "Remix" },
  ],
  other: true,
};

const SURFACES: QuestionCardQuestion = {
  id: "surfaces",
  prompt: "Which parts will you use?",
  mode: "multi",
  options: [
    { value: "components", label: "Components", description: "The React library" },
    { value: "tokens", label: "Tokens", description: "The CSS custom properties alone" },
    { value: "chat", label: "The chat widget", description: "With its server handler" },
  ],
};

const THEME: QuestionCardQuestion = {
  id: "theme",
  prompt: "Which look?",
  options: [
    { value: "base", label: "The base theme" },
    { value: "preset", label: "A shipped preset" },
    { value: "own", label: "My own brand" },
  ],
};

/** What a fulfilment did, from → to, as the chat's confirmed order card keeps it. */
const FULFIL_FACTS = [
  { label: "Status", value: "Processing 3 · Pending 1 → Fulfilled 4" },
  { label: "Order value", value: "$612.40" },
  { label: "Customers", value: "4" },
];

/** One state of one card: a name, and the card drawn in light and dark side by side at a chat's width. */
type State = { name: string; card: ReactNode };
type Family = { id: string; name: string; line: string; states: State[] };

const FAMILIES: Family[] = [
  {
    id: "action-card",
    name: "ActionCard",
    line: "A change the assistant proposes and the reader confirms: the Rift demo's order actions and sequences, and the site chat's feedback draft, are this card.",
    states: [
      {
        name: "Proposed",
        card: (
          <ActionCard
            title="Refund: 2 orders"
            detail="Each payment is marked refunded, for the order's full amount."
            icon="currency_exchange"
            facts={[
              { label: "Payment", value: "Paid 2 → Refunded 2" },
              { label: "Refund", value: "$184.00 across 2 orders" },
              { label: "Order value", value: "$184.00" },
              { label: "Customers", value: "2" },
              { label: "Left alone", value: "1 already refunded" },
            ]}
            receipt="2 orders refunded"
            onConfirm={noop}
            onDismiss={noop}
            onUndo={noop}
          />
        ),
      },
      {
        name: "Proposed, destructive, hundreds of orders (each fact capped at three groups)",
        card: (
          <ActionCard
            title="Cancel orders: 386 orders"
            detail="Any that were paid are refunded."
            icon="cancel"
            tone="destructive"
            facts={[
              { label: "Status", value: "Pending 212 · Processing 140 · On hold 30 · 1 more → Cancelled 386" },
              { label: "Refund", value: "$48,912.50 across 352 orders" },
              { label: "Order value", value: "$61,204.10" },
              { label: "Categories", value: "Apparel 160 · Footwear 121 · Accessories 74 · 2 more" },
              { label: "Customers", value: "298" },
              { label: "Left alone", value: "14 already shipped" },
            ]}
            receipt="386 orders cancelled"
            onConfirm={noop}
            onDismiss={noop}
            onUndo={noop}
          />
        ),
      },
      {
        name: "Confirmed, Undo held back",
        card: <ActionCard status="confirmed" title="Fulfil orders: 4 orders" icon="local_shipping" receipt="4 orders fulfilled" facts={FULFIL_FACTS} onConfirm={noop} onDismiss={noop} />,
      },
      {
        name: "Confirmed",
        card: (
          <ActionCard
            status="confirmed"
            title="Refund: 2 orders"
            icon="currency_exchange"
            facts={[
              { label: "Payment", value: "Paid 2 → Refunded 2" },
              { label: "Refunded", value: "$184.00 across 2 orders" },
              { label: "Customers", value: "2" },
            ]}
            receipt="2 orders refunded"
            onConfirm={noop}
            onDismiss={noop}
            onUndo={noop}
          />
        ),
      },
      {
        name: "Dismissed",
        card: <ActionCard status="dismissed" title="Fulfil orders: 4 orders" icon="local_shipping" receipt="4 orders fulfilled" onConfirm={noop} onDismiss={noop} onUndo={noop} />,
      },
      {
        name: "Undone",
        card: <ActionCard status="undone" title="Fulfil orders: 4 orders" icon="local_shipping" receipt="4 orders fulfilled" onConfirm={noop} onDismiss={noop} onUndo={noop} />,
      },
      {
        name: "Feedback draft",
        card: (
          <ActionCard
            title="Send feedback: The site and docs"
            icon="rate_review"
            facts={[
              { label: "Kind", value: "Request" },
              { label: "Note", value: "A dark mode screenshot on every component page." },
            ]}
            confirmLabel="Send"
            receipt="Feedback sent"
            onConfirm={noop}
            onDismiss={noop}
          />
        ),
      },
    ],
  },
  {
    id: "action-readout",
    name: "ActionReadout",
    line: "What a confirmed change did, read back: the Rift demo's readout after an order action.",
    states: [
      {
        name: "Readout",
        card: (
          <ActionReadout
            title="2 orders refunded"
            icon="currency_exchange"
            facts={[
              { label: "Payment", value: "Paid 2 → Refunded 2" },
              { label: "Refunded", value: "$184.00 across 2 orders" },
              { label: "Left alone", value: "1 already refunded" },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "receipt",
    name: "Receipt",
    line: "A card under a reply that took the reader somewhere or changed a table: what it moved, from → to, and only the actions that help from where the reader is (the way back, the way to the table, Undo). No line says what the title or the facts already say, and no card is a title alone. The site's own card (ChatReceipt), drawn in ActionCard's confirmed shape; an order change made on another page carries the way to its page in its own foot instead.",
    states: [
      {
        name: "A page opened (open-page)",
        card: (
          <PageOpenedCard title="Customers" path="/demo/customers" back={<Button variant="tertiary" tone="neutral" size="compact" iconLeft="arrow_back" label="Orders" />} />
        ),
      },
      {
        name: "This page's table updated, the table in view",
        card: (
          <ChatReceipt
            text="Table updated"
            icon="table_view"
            facts={[
              { label: "Filter", value: "None → status is Paid" },
              { label: "Sort", value: "Default → total, high to low" },
            ]}
          >
            <Button variant="secondary" tone="neutral" size="compact" label="Undo" iconLeft="undo" />
          </ChatReceipt>
        ),
      },
      {
        name: "This page's table updated, the chat covering it",
        card: (
          <ChatReceipt
            text="Table updated"
            icon="table_view"
            facts={[
              { label: "Filter", value: "None → status is Paid" },
              { label: "Sort", value: "Default → total, high to low" },
            ]}
          >
            <Button variant="primary" size="compact" label="Orders" />
            <Button variant="secondary" tone="neutral" size="compact" label="Undo" iconLeft="undo" />
          </ChatReceipt>
        ),
      },
      {
        name: "Another page's table, the reader taken there",
        card: (
          <ChatReceipt
            text="Products table updated"
            icon="table_view"
            facts={[
              { label: "Page", value: "Customers → Products" },
              { label: "Filter", value: "None → stock < 20" },
              { label: "Columns", value: "8 shown → 6 shown" },
            ]}
          >
            <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_back" label="Back to Customers" />
            <Button variant="secondary" tone="neutral" size="compact" label="Undo" iconLeft="undo" />
          </ChatReceipt>
        ),
      },
      {
        name: "A table change undone",
        card: (
          <ChatReceipt
            text="Products table change undone"
            icon="table_view"
            facts={[
              { label: "Page", value: "Customers → Products" },
              { label: "Filter", value: "stock < 20 → None" },
              { label: "Columns", value: "6 shown → 8 shown" },
            ]}
          >
            <Button variant="secondary" tone="neutral" size="compact" iconLeft="arrow_back" label="Back to Customers" />
          </ChatReceipt>
        ),
      },
      {
        name: "A change made on another page, the reader left where they are (ActionCard's actions)",
        card: (
          <ActionCard
            status="confirmed"
            title="Fulfil orders: 4 orders"
            icon="local_shipping"
            receipt="4 orders fulfilled"
            facts={FULFIL_FACTS}
            actions={<Button variant="primary" size="compact" iconLeft="arrow_forward" label="Orders" />}
            onConfirm={noop}
            onDismiss={noop}
            onUndo={noop}
          />
        ),
      },
    ],
  },
  {
    id: "question-card",
    name: "QuestionCard",
    line: "A question the reply ends in, when two or more choices decide the next answer. QuestionSummary is its record.",
    states: [
      { name: "One question", card: <QuestionCard questions={[FRAMEWORK]} onValuesChange={noop} /> },
      { name: "Several answers", card: <QuestionCard questions={[SURFACES]} onValuesChange={noop} /> },
      { name: "A set, with skip", card: <QuestionCard questions={[FRAMEWORK, SURFACES, THEME]} onValuesChange={noop} onSkip={noop} /> },
      { name: "Answered", card: <QuestionCard questions={[FRAMEWORK]} values={[{ questionId: "framework", values: ["vite"] }]} onValuesChange={noop} /> },
      { name: "Unanswered, moved on", card: <QuestionCard questions={[FRAMEWORK]} disabled onValuesChange={noop} /> },
      {
        name: "Summary",
        card: (
          <QuestionSummary
            items={[
              { prompt: "Which framework?", answers: ["Next.js"] },
              { prompt: "Which parts will you use?", answers: ["Components", "Tokens"] },
              { prompt: "Which look?", answers: [] },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "interrupt-card",
    name: "InterruptCard",
    line: "The agent stops and asks for permission before it acts.",
    states: [
      { name: "Waiting", card: <InterruptCard title="Allow file edit?" description="The agent wants to write to src/routes/checkout.ts." options={APPROVAL} /> },
      {
        name: "With the call",
        card: (
          <InterruptCard title="Allow file edit?" description="The agent wants to write to src/routes/checkout.ts." options={APPROVAL}>
            <ToolCall name="write_file" status="pending" summary="src/routes/checkout.ts">
              <CodeBlock code={WRITE_ARGS} language="json" />
            </ToolCall>
          </InterruptCard>
        ),
      },
      {
        name: "Destructive",
        card: (
          <InterruptCard
            title="Delete 3 files?"
            description="This removes the generated fixtures and cannot be undone."
            icon="warning"
            options={[
              { value: "delete", label: "Delete", variant: "secondary", tone: "destructive" },
              { value: "cancel", label: "Cancel" },
            ]}
          />
        ),
      },
      { name: "Answered", card: <InterruptCard title="Allow file edit?" description="The agent wants to write to src/routes/checkout.ts." options={APPROVAL} value="allow-once" /> },
    ],
  },
  {
    id: "tool-call",
    name: "ToolCall",
    line: "One call the agent made, its arguments and result folded inside.",
    states: [
      { name: "Done", card: <ToolCall name="grep" summary="src/tokens/tokens-light.css" duration="0.4s"><CodeBlock code={WRITE_ARGS} language="json" /></ToolCall> },
      { name: "Running", card: <ToolCall name="bash" summary="npm run lint" status="running" /> },
      { name: "Failed", card: <ToolCall name="read_file" summary="src/lib/missing.ts" status="error" duration="1.1s">ENOENT: no such file or directory</ToolCall> },
      {
        name: "Awaiting approval",
        card: (
          <ToolCall
            name="write_file"
            status="pending"
            summary="src/components/Button/Button.tsx"
            actions={
              <>
                <Button variant="primary" size="compact" label="Allow" />
                <Button variant="secondary" size="compact" label="Deny" />
              </>
            }
          />
        ),
      },
    ],
  },
  {
    id: "agent-plan",
    name: "AgentPlan",
    line: "The steps the agent is working through.",
    states: [
      {
        name: "In progress",
        card: (
          <AgentPlan
            steps={[
              { label: "Read project files", status: "completed" },
              { label: "Update light mode tokens", status: "completed" },
              { label: "Implement dark mode tokens", status: "active" },
              { label: "Run lint and a production build" },
            ]}
          />
        ),
      },
      {
        name: "A step failed",
        card: (
          <AgentPlan
            steps={[
              { label: "Read project files", status: "completed" },
              { label: "Run the test suite", status: "failed", detail: "2 stories throw on render" },
              { label: "Open a pull request" },
            ]}
          />
        ),
      },
      {
        name: "Folded",
        card: (
          <AgentPlan
            defaultOpen={false}
            steps={[
              { label: "Read project files", status: "completed" },
              { label: "Implement dark mode tokens", status: "completed" },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "source-trail",
    name: "SourceTrail",
    line: "What the reply read on its way to the answer.",
    states: [
      {
        name: "Reading",
        card: (
          <SourceTrail
            streaming
            items={[
              { title: "Design tokens quarterly", icon: "article", status: "done" },
              { title: "Colour contrast working group notes", icon: "article", status: "active" },
              { title: "Component API changelog", icon: "history", status: "pending" },
            ]}
          />
        ),
      },
      {
        name: "Read, with details",
        card: (
          <SourceTrail
            items={[
              { title: "Design tokens quarterly", icon: "article", detail: "The three-tier token architecture" },
              { title: "Component API changelog", icon: "history", detail: "When the convenience callbacks landed" },
            ]}
          />
        ),
      },
      {
        name: "Folded",
        card: (
          <SourceTrail
            defaultOpen={false}
            items={[
              { title: "Design tokens quarterly", status: "done" },
              { title: "Release notes archive", status: "done" },
            ]}
          />
        ),
      },
    ],
  },
  {
    id: "message-card",
    name: "MessageCard",
    line: "Rich content inside a reply: a link preview, a product, a list.",
    states: [
      {
        name: "Link preview",
        card: (
          <MessageCard
            icon="language"
            title="Harbour Line timetable"
            meta="transit.harbourline.example"
            description="Departures every twelve minutes from Pier 4 until midnight."
            actions={<Button variant="secondary" size="compact" label="Open" />}
          />
        ),
      },
      {
        name: "With a body",
        card: (
          <MessageCard
            icon="map"
            title="Rome, three-day outline"
            meta="Draft itinerary"
            actions={
              <>
                <Button variant="secondary" size="compact" label="Save" />
                <Button variant="tertiary" size="compact" label="Edit" />
              </>
            }
          >
            <ul className={styles.list}>
              <li>Day 1: Forum and Palatine Hill</li>
              <li>Day 2: Vatican museums, early entry</li>
              <li>Day 3: Trastevere on foot</li>
            </ul>
          </MessageCard>
        ),
      },
    ],
  },
  {
    id: "artifact-card",
    name: "ArtifactCard",
    line: "A tile for something the reply made, which opens beside the conversation.",
    states: [
      { name: "At rest", card: <ArtifactCard title="Launch dashboard" meta="Dashboard" icon="space_dashboard" onClick={noop} /> },
      { name: "Open", card: <ArtifactCard title="Launch dashboard" meta="Dashboard" icon="space_dashboard" open onClick={noop} /> },
      { name: "Long title", card: <ArtifactCard title="Quarterly launch readiness review, second draft with comments" meta="Document · 14 pages" onClick={noop} /> },
    ],
  },
  {
    id: "codediff",
    name: "CodeDiff",
    line: "A change to a file, as a reply shows it.",
    states: [{ name: "With a filename", card: <CodeDiff diff={DIFF} filename="src/lib/normalize.ts" /> }],
  },
  {
    id: "usage-card",
    name: "UsageCard",
    line: "How much of a limit is used.",
    states: [
      {
        name: "Default",
        card: (
          <UsageCard
            title="Usage"
            subtitle="Plan limits and the current session"
            items={[
              { label: "Context window", value: 126000, max: 200000, valueText: "126k / 200k tokens" },
              { label: "Weekly limit", value: 38, resetLabel: "Resets Tuesday, 3:00 pm" },
            ]}
          />
        ),
      },
      {
        name: "Near the limits",
        card: (
          <UsageCard
            title="Usage"
            items={[
              { label: "Context window", value: 182000, max: 200000, valueText: "182k / 200k tokens" },
              { label: "Session limit", value: 84, resetLabel: "Resets in 25 min" },
            ]}
          />
        ),
      },
    ],
  },
];

/** The kinds of card the site's own chats send, and the library card each one draws. */
const SITE_KINDS = [
  { chat: "Site chat", kind: "feedback-draft", card: "ActionCard (Send and Cancel)" },
  { chat: "Site chat and every ChatWidget", kind: "a question the reply ends in", card: "QuestionCard, then QuestionSummary" },
  { chat: "Site chat and every ChatWidget", kind: "artifact", card: "ArtifactCard" },
  { chat: "Rift AI", kind: "order-action", card: "ActionCard" },
  { chat: "Rift AI", kind: "order-sequence", card: "ActionCard, one step per action" },
  { chat: "Rift AI", kind: "order-record", card: "ActionCard, as a record" },
  { chat: "Rift AI", kind: "action-readout", card: "ActionReadout" },
  { chat: "Rift AI", kind: "table-view", card: "ChatReceipt: from → to facts, with the way back, the way to the table or Undo where they help" },
  { chat: "Every chat (site, Rift AI, Family)", kind: "control, app-receipt (control, controls)", card: "ScreenReceipt: the same row, the control and what it reads now, a theme's swatch, and Undo at its end; several stack" },
  { chat: "Every chat (site, Rift AI, Family)", kind: "open-page, app-receipt (page)", card: "PageOpenedCard (ActionCard, layout row): one row, a check, Navigated to the page, and Return at its end" },
  { chat: "Rift AI", kind: "a confirmed change on another page", card: "ActionCard, then a ChatReceipt to that page" },
  { chat: "Chat demo (rift-ds/chat/demo)", kind: "product-card, sources, diff, plan, tool-call, interrupt, chart, stack", card: "MessageCard, SourceChip rows, CodeDiff, AgentPlan, ToolCall, InterruptCard, a chart in a MessageCard, several cards in a column" },
];

export function ChatCardsBench() {
  return (
    <main className={styles.page}>
      <HiddenBackground />
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h1>Chat cards</h1>
          <span className={styles.scrollX}>
            <ThemeToggle />
          </span>
        </div>
        <p>
          Every card a chat reply can carry today: the library&apos;s chat card family (the components drawn from
          <code> src/behaviors/chat-card.css</code>), each in the states a conversation shows it in, light and dark side by
          side at a chat&apos;s width. The site&apos;s own chats draw their cards from these; the table at the end says which.
        </p>
        <nav className={styles.index} aria-label="Cards">
          {FAMILIES.map((family) => (
            <a key={family.id} href={`#${family.id}`}>
              {family.name}
            </a>
          ))}
          <a href="#site-kinds">In the site&apos;s chats</a>
        </nav>
      </header>

      {FAMILIES.map((family) => (
        <section key={family.id} id={family.id} className={styles.section} aria-label={family.name}>
          <h2>{family.name}</h2>
          <p className={styles.line}>{family.line}</p>
          <div className={styles.states}>
            {family.states.map((state) => (
              <div key={state.name} className={styles.state}>
                <h3>{state.name}</h3>
                <div className={styles.pair}>
                  {(["light", "dark"] as const).map((mode) => (
                    <div key={mode} className={styles.cell} data-theme={mode}>
                      {state.card}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section id="site-kinds" className={styles.section} aria-label="In the site's chats">
        <h2>In the site&apos;s chats</h2>
        <p className={styles.line}>
          The card kinds the site&apos;s chats send, and the library card each draws. Their own components need a live
          chat around them (the reader&apos;s orders, the chat&apos;s send), so they are shown above through the card they
          draw.
        </p>
        <div className={styles.tableScroll}>
        <Table
          bordered
          columns={[
            { key: "chat", header: "Chat" },
            { key: "kind", header: "Card kind" },
            { key: "card", header: "Draws" },
          ]}
          rows={SITE_KINDS.map((row) => ({ id: `${row.chat}-${row.kind}`, cells: row }))}
        />
        </div>
      </section>
    </main>
  );
}
