"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AppLive, AppProvider, type AppConnection } from "rift-ds/app/client";
import type { AppPreview } from "rift-ds/app/server";
import { AppControlsProvider } from "rift-ds/behaviors/AppControls";
import { ChatProvider, OPEN_PAGE_ACTION, controlReceipts, useChatWidget, type ChatTransport } from "rift-ds/chat";
import { chartRenderers } from "rift-ds/chat/charts";
import type { MapChart } from "./charts";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Button } from "rift-ds/components/Button/Button";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { QuestionCard, type QuestionCardQuestion } from "rift-ds/components/QuestionCard/QuestionCard";
import { ThemeToggle } from "rift-ds/components/ThemeToggle/ThemeToggle";
import { HiddenBackground } from "@/components/BlurBackground/BlurBackground";
import { ChatReceipt } from "@/components/demos/orders/ChatReceipt";
import { startSampleApp } from "@/lib/sample-app";
import { startReviewApp, type Review } from "./review-app";
import styles from "./ChatMap.module.css";

/* All content here is fictional set dressing. */

type Renderers = ReturnType<typeof useChatWidget>["renderers"];
/** The sample app's changes in the states a reply shows them in, made once the page mounts. */
type Live = { asks?: AppPreview; made?: AppPreview; blocked?: AppPreview; refused?: AppPreview };
type Chat = "Site" | "Shop" | "Family";
/** Where a row's tool and card come from. */
type Source = "engine" | "framework" | "shop" | "site" | "unsent";

interface Row {
  /** What the row shows, in a few words. */
  name: string;
  /** What a person says or presses to get it. */
  said: string;
  /** The tool the model calls, or what else makes the card. */
  tool: string;
  /** The card's kind on the wire, and what draws it. */
  kind: string;
  draws: string;
  chats: Chat[];
  source: Source;
  /** What is odd or owed about it, when something is. */
  note?: string;
  card: (renderers: Renderers, live: Live) => ReactNode;
}

const SOURCES: Record<Source, { label: string; variant: "positive" | "info" | "warning" | "neutral" }> = {
  engine: { label: "Engine: every chat", variant: "positive" },
  framework: { label: "Engine: apps with records", variant: "info" },
  shop: { label: "The Shop's own, owed to the engine", variant: "warning" },
  site: { label: "The site chat's own", variant: "neutral" },
  unsent: { label: "Engine: no tool sends it yet", variant: "neutral" },
};

const noop = () => {};
const Compact = (props: { label: string; iconLeft?: string; variant?: "primary" | "secondary" | "tertiary" }) => <Button size="compact" tone="neutral" variant={props.variant ?? "secondary"} iconLeft={props.iconLeft} label={props.label} />;

/* What the page did with the controls the receipts below name, as a live chat would have recorded it. */
const SET = { ok: true as const, control: { id: "appearance.theme", label: "Theme", does: "", values: [], accepts: "", value: "plum", settable: true, confirm: false }, confirm: false };
controlReceipts.set("map-theme", { ...SET, before: "mono", beforeLabel: "Smoke", afterLabel: "Signal", afterSwatch: "#E0542E" });
controlReceipts.set("map-pair:0", { ...SET, before: "mono", beforeLabel: "Smoke", afterLabel: "Signal", afterSwatch: "#E0542E" });
/* A table's filter and sort set together: parts of one thing, so one receipt. */
const VIEW = { ...SET, control: { ...SET.control, group: "Orders table" } };
controlReceipts.set("map-view:0", { ...VIEW, control: { ...VIEW.control, id: "orders.filters", label: "Orders table: filters" }, before: "", beforeLabel: "", afterLabel: "Payment is Paid" });
controlReceipts.set("map-view:1", { ...VIEW, control: { ...VIEW.control, id: "orders.sort", label: "Orders table: sort" }, before: "", beforeLabel: "", afterLabel: "Total ↓" });
controlReceipts.set("map-pair:1", { ...SET, control: { ...SET.control, id: "appearance.density", label: "Density" }, before: "default", beforeLabel: "Comfortable", afterLabel: "Compact" });

const ACCOUNT_FORM: QuestionCardQuestion[] = [
  { id: "nickname", prompt: "Nickname", options: [], other: true },
  { id: "kind", prompt: "Type", defaultValue: "savings", options: [{ value: "chequing", label: "Chequing" }, { value: "savings", label: "Savings, 2.25%" }] },
  { id: "memo", prompt: "Memo", options: [], other: true, optional: true },
];

const WHICH: QuestionCardQuestion[] = [{ id: "which", prompt: "Which period?", options: [{ value: "month", label: "This month" }, { value: "quarter", label: "This quarter" }], other: true }];

const CHART = {
  kind: "bar",
  title: "Owed by client",
  subtitle: "Sum of owed, by client, all invoices",
  data: [
    { label: "Northwind", owed: 4180 },
    { label: "Harbour Café", owed: 920 },
  ],
  series: [{ key: "owed", label: "Owed", format: { style: "currency", digits: 0, currency: "USD" } }],
  groupLabel: "Client",
  ranked: true,
};

const SECTIONS: { id: string; name: string; line: string; rows: Row[] }[] = [
  {
    id: "screen",
    name: "The screen",
    line: "What changes the screen and no record, so nothing asks permission. One row for each, from one recipe (ScreenReceipt); the way back acts at once and then says so.",
    rows: [
      {
        name: "A page opened",
        said: "“Take me to accounts”",
        tool: "open_page",
        kind: "app-receipt (page)",
        draws: "PageOpenedCard, on ScreenReceipt",
        chats: ["Site", "Shop", "Family"],
        source: "engine",
        card: (renderers) => renderers["app-receipt"]?.({ id: "map-page", kind: "page", title: "Accounts", path: "/demo/accounts", from: { title: "Dashboard", path: "/demo/dashboard" } }),
      },
      {
        name: "A control set",
        said: "“Change the theme to Signal”",
        tool: "use_control",
        kind: "app-receipt (control)",
        draws: "ScreenReceipt, with the theme's swatch",
        chats: ["Site", "Shop", "Family"],
        source: "engine",
        card: (renderers) => renderers["app-receipt"]?.({ id: "map-theme", kind: "control", control: "appearance.theme", label: "Theme", before: "mono", value: "plum" }),
      },
      {
        name: "Several controls set",
        said: "“Theme to Signal and density to compact”",
        tool: "use_controls",
        kind: "app-receipt (controls)",
        draws: "ScreenReceipt for each, stacked",
        chats: ["Site", "Shop", "Family"],
        source: "engine",
        card: (renderers) =>
          renderers["app-receipt"]?.({
            id: "map-pair",
            kind: "controls",
            items: [
              { control: "appearance.theme", label: "Theme", before: "mono", value: "plum" },
              { control: "appearance.density", label: "Density", before: "default", value: "compact" },
            ],
          }),
      },
      {
        name: "A control the page would not take",
        said: "“Set the page size to 5000”",
        tool: "use_control",
        kind: "app-receipt (control)",
        draws: "ActionCard, blocked",
        chats: ["Site", "Shop", "Family"],
        source: "engine",
        card: () => <ActionCard title="Rows per page not changed" detail="Rows per page: pick one of 10, 25, 50 or 100." icon="tune" status="blocked" blockedLabel="Not allowed" />,
      },
      {
        name: "A table's view changed",
        said: "“Show only paid orders, biggest first”",
        tool: "set_table, reset_table",
        kind: "table-view",
        draws: "ChatReceipt, on MessageCard",
        chats: ["Shop"],
        source: "shop",
        note: "The engine sets the same view through use_controls, as stacked rows. This card adds the table's facts and Show table.",
        card: () => (
          <ChatReceipt
            text="Table updated"
            icon="table_view"
            facts={[
              { label: "Filter", value: "None → status is Paid" },
              { label: "Sort", value: "Default → total, high to low" },
            ]}
          >
            <Compact label="Undo" iconLeft="undo" />
          </ChatReceipt>
        ),
      },
    ],
  },
  {
    id: "changes",
    name: "Changes to records",
    line: "A change is proposed on a card and made by the person's answer on it, or at once where they always allow it. The Family demo's are the engine's, drawn here live over a sample app; the Shop's are still its own.",
    rows: [
      {
        name: "A change that asks first",
        said: "“Void invoice 1042”",
        tool: "propose_change",
        kind: "app-change (open)",
        draws: "AppChangeCard, on ActionCard",
        chats: ["Family"],
        source: "framework",
        card: (renderers, live) => (live.asks ? renderers["app-change"]?.(live.asks) : null),
      },
      {
        name: "A change made at once",
        said: "“Add a $48 expense from Figma”",
        tool: "propose_change",
        kind: "app-change (confirmed)",
        draws: "AppChangeCard: what was asked for, the way to the record, Undo",
        chats: ["Family"],
        source: "framework",
        note: "Open the record shows where the kind of record has a page of its own; this sample's expenses have none.",
        card: (renderers, live) => (live.made ? renderers["app-change"]?.(live.made) : null),
      },
      {
        name: "A change that is blocked",
        said: "“Send invoice 1041”, with Send invoice blocked",
        tool: "propose_change",
        kind: "app-change (refuse)",
        draws: "AppChangeCard, blocked, with the way to Permissions",
        chats: ["Family"],
        source: "framework",
        card: (renderers, live) => (live.blocked ? renderers["app-change"]?.(live.blocked) : null),
      },
      {
        name: "A change turned down",
        said: "Don’t allow, pressed on the card",
        tool: "the card's own press",
        kind: "app-change (dismissed)",
        draws: "AppChangeCard, one row",
        chats: ["Family"],
        source: "framework",
        card: (renderers, live) => (live.refused ? renderers["app-change"]?.(live.refused) : null),
      },
      {
        name: "Several changes under one answer",
        said: "“Bill the design hours and void invoice 1042”",
        tool: "propose_changes",
        kind: "app-change (steps)",
        draws: "AppChangeCard, with ActionCard's steps",
        chats: ["Family"],
        source: "framework",
        card: () => (
          <ActionCard
            title="Allow these 2 changes?"
            icon="checklist"
            steps={[
              { title: "Bill time: Design", facts: [{ label: "Unbilled", value: "6h 30m → 0m" }] },
              { title: "Void invoice: INV-1042", facts: [{ label: "Status", value: "Sent → Void" }] },
            ]}
            onConfirm={noop}
            onDismiss={noop}
            onAlwaysAllow={noop}
          />
        ),
      },
      {
        name: "A change undone in words",
        said: "“Undo that”",
        tool: "undo_change",
        kind: "app-receipt (undone)",
        draws: "ActionCard, confirmed, with what went back",
        chats: ["Family"],
        source: "framework",
        card: () => <ActionCard title="Undone: Expense added" icon="undo" status="confirmed" confirmedLabel="Undone" facts={[{ label: "Expense", value: "Figma, $48.00 removed" }]} />,
      },
      {
        name: "What just changed",
        said: "“What just changed?”",
        tool: "recent_changes",
        kind: "chat-readout",
        draws: "ActionReadout",
        chats: ["Family"],
        source: "framework",
        card: (renderers) =>
          renderers["chat-readout"]?.({
            title: "The latest 2 changes",
            icon: "history",
            steps: [
              { title: "Expense added", facts: [{ label: "Vendor", value: "Figma" }] },
              { title: "Time logged", facts: [{ label: "Unbilled", value: "4h 30m → 6h 30m" }] },
            ],
          }),
      },
      {
        name: "The Shop's change, proposed and made",
        said: "“Refund this order”",
        tool: "propose_order_action, propose_record_change, propose_order_sequence",
        kind: "order-action, order-sequence, order-record",
        draws: "ActionCard, through the Shop's own card code",
        chats: ["Shop"],
        source: "shop",
        note: "Same card component, but the Shop's own tools, permissions and wording. Its way out is Go to the page, not Open the record.",
        card: () => (
          <ActionCard
            title="Refund: 1 order"
            receipt="1 order refunded"
            icon="currency_exchange"
            status="confirmed"
            confirmedLabel="Allowed once"
            facts={[
              { label: "Payment", value: "Paid 1 → Refunded 1" },
              { label: "Refunded", value: "$92.00" },
            ]}
            actions={<Compact label="Go to Orders" iconLeft="arrow_forward" variant="primary" />}
            onUndo={noop}
          />
        ),
      },
      {
        name: "The Shop's undo, read back",
        said: "“Undo it”, or Undo pressed",
        tool: "undo_change (the Shop's own)",
        kind: "undo-change, then action-readout",
        draws: "ActionReadout",
        chats: ["Shop"],
        source: "shop",
        card: () => <ActionReadout title="Refund undone" icon="undo" facts={[{ label: "Payment", value: "Refunded 1 → Paid 1" }]} />,
      },
      {
        name: "The Shop's blocked change",
        said: "“Cancel this order”, with Cancel blocked",
        tool: "propose_order_action",
        kind: "order-action, behind the permission gate",
        draws: "ActionCard, blocked",
        chats: ["Shop"],
        source: "shop",
        card: () => <ActionCard title="Cancel orders is blocked" detail="Nothing has changed. You can allow it on the Permissions page." icon="block" status="blocked" actions={<Compact label="Open Permissions" iconLeft="shield_person" />} />,
      },
      {
        name: "The reply to a press on a Shop card",
        said: "Go to Orders, or Back, pressed on a Shop card",
        tool: "the card's own press",
        kind: "open-page",
        draws: "PageOpenedCard, with the Shop's own button",
        chats: ["Shop"],
        source: "shop",
        note: "The same row as the engine's. The kind stays until the Shop's change and table cards are the engine's.",
        card: (renderers) => renderers["app-receipt"]?.({ id: "map-shop-page", kind: "page", title: "Orders", path: "/demo/orders", from: { title: "Dashboard", path: "/demo/dashboard" } }),
      },
    ],
  },
  {
    id: "questions",
    name: "Questions",
    line: "A question is always a card with answers to pick, never words alone. One card for all of them (QuestionCard); what differs is who writes the questions.",
    rows: [
      {
        name: "A change missing an answer",
        said: "“Open an account”",
        tool: "propose_change, with something it needs left out",
        kind: "question (from the tool)",
        draws: "QuestionCard, the whole form as one set",
        chats: ["Family"],
        source: "framework",
        note: "What it needs first, then a choice with a usual answer shown as the suggested pick, then what can be skipped. The Shop asks the same way from its own catalogue.",
        card: () => <QuestionCard questions={ACCOUNT_FORM} onSubmit={noop} onSkip={noop} />,
      },
      {
        name: "The model asks which is meant",
        said: "“How are sales doing?”",
        tool: "ask_user",
        kind: "question",
        draws: "QuestionCard, one question",
        chats: ["Site", "Shop", "Family"],
        source: "engine",
        card: () => <QuestionCard questions={WHICH} onSubmit={noop} onSkip={noop} />,
      },
    ],
  },
  {
    id: "figures",
    name: "Figures",
    line: "Every figure is worked out by code from the records; the model asks for a measure and a grouping.",
    rows: [
      {
        name: "A chart of the records",
        said: "“Chart what each client owes”",
        tool: "draw_chart",
        kind: "app-chart",
        draws: "The figures as a table, or the drawn chart with chartRenderers",
        chats: ["Family"],
        source: "framework",
        card: (renderers) => renderers["app-chart"]?.({ spec: CHART }),
      },
      {
        name: "The Shop's chart",
        said: "“Chart revenue by month”",
        tool: "draw_chart (the Shop's own)",
        kind: "chart",
        draws: "The same drawing, plus the Shop's table rules and Show rows",
        chats: ["Shop"],
        source: "shop",
        card: () => <MessageCard title="Revenue by month" description="Drawn as the engine draws it, with a Show rows button that takes the reader to the orders behind it." icon="bar_chart" />,
      },
      {
        name: "A saved report",
        said: "“Build a report of sales by storefront”",
        tool: "build_report",
        kind: "report",
        draws: "ReportCard (the Shop's own), on MessageCard: the report by name, Go to report and Save",
        chats: ["Shop"],
        source: "shop",
        note: "Family makes a report as an ordinary action (create-report), on the engine's change card, with Open the report.",
        card: () => (
          <MessageCard
            title="Report built"
            icon="description"
            actions={
              <>
                <Compact label="Go to report" iconLeft="arrow_forward" />
                <Compact label="Save report" iconLeft="bookmark_add" variant="primary" />
              </>
            }
          >
            <dl className="ds-chat-card-facts">
              <dt>Name</dt>
              <dd>Sales by storefront</dd>
              <dt>Covers</dt>
              <dd>Net sales by storefront, this month</dd>
            </dl>
          </MessageCard>
        ),
      },
    ],
  },
  {
    id: "site",
    name: "The site chat's own",
    line: "The site has no records, so it has the screen's rows above and one card of its own.",
    rows: [
      {
        name: "A note drafted for the visitor to send",
        said: "“Tell the maintainer the tabs are great”",
        tool: "draft_feedback",
        kind: "feedback-draft",
        draws: "FeedbackDraftCard, on ActionCard (Send and Cancel)",
        chats: ["Site"],
        source: "site",
        card: () => <ActionCard title="Send this feedback?" detail="“The tabs are great.” About: Tabs." icon="rate_review" confirmLabel="Send" confirmIcon="send" dismissLabel="Cancel" dismissIcon="close" onConfirm={noop} onDismiss={noop} />,
      },
    ],
  },
  {
    id: "unsent",
    name: "In the engine, with no tool sending them yet",
    line: "The built-in kinds any tool can return with nothing registered. recent_changes uses the read-out above; no tool in the three chats returns the rest today.",
    rows: [
      {
        name: "A plan",
        said: "A longer task, as its steps",
        tool: "none yet",
        kind: "chat-plan",
        draws: "AgentPlan",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-plan"]?.({ title: "Close the month", steps: [{ label: "Bill unbilled time", status: "completed" }, { label: "Send the invoices", status: "active" }, { label: "File the expenses", status: "pending" }] }),
      },
      {
        name: "Sources",
        said: "What was read to answer",
        tool: "none yet",
        kind: "chat-sources",
        draws: "SourceTrail",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-sources"]?.({ title: "Read to answer", items: [{ title: "Invoices", detail: "3 records" }, { title: "Timesheet", detail: "1 project" }] }),
      },
      {
        name: "A tool call",
        said: "One tool's run, shown",
        tool: "none yet",
        kind: "chat-tool-call",
        draws: "ToolCall",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-tool-call"]?.({ name: "find_records", summary: "invoices, status is sent", duration: "0.4s" }),
      },
      {
        name: "Usage",
        said: "Budgets and limits",
        tool: "none yet",
        kind: "chat-usage",
        draws: "UsageCard",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-usage"]?.({ title: "This month", items: [{ label: "Messages", value: 42, max: 300 }] }),
      },
      {
        name: "A titled card",
        said: "A link, a result, a summary",
        tool: "none yet",
        kind: "chat-message",
        draws: "MessageCard",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-message"]?.({ title: "Statement ready", description: "October's statement is in Documents.", icon: "description" }),
      },
      {
        name: "A decision that stops the run",
        said: "Allow or deny, before it goes on",
        tool: "none yet",
        kind: "chat-interrupt",
        draws: "InterruptCard",
        chats: [],
        source: "unsent",
        card: (renderers) => renderers["chat-interrupt"]?.({ title: "Run the export?", description: "It writes a file to your downloads.", options: [{ value: "yes", label: "Allow once", icon: "check", variant: "primary" }, { value: "no", label: "Deny", icon: "block" }] }),
      },
    ],
  },
];

/* The docked chat at its resting width, and dragged wide enough for the answers' icons. */
const WIDTHS = [
  { chat: 420, name: "At rest: a 420px chat, a 380px card" },
  { chat: 520, name: "Dragged wider: a 520px chat, a 480px card" },
];

/* Nothing answers: a press on a card here is said into a chat with no model behind it. */
const silent: ChatTransport = async function* silentTransport() {
  yield { type: "done" };
};

/* A press that would open a page stays on this page. */
const PAGE_ACTIONS = { [OPEN_PAGE_ACTION]: noop };

/** The sample app's changes, in each state a reply shows one in. */
async function makeLive(connection: AppConnection): Promise<Live> {
  const change = (preview: Awaited<ReturnType<AppConnection["preview"]>>) => ("nothing" in preview ? undefined : preview);
  const asks = change(await connection.preview("void-invoice", ["INV-1042"], {}, { scripted: true }));
  const adding = change(await connection.preview("add-expense", [], { vendor: "Figma", amount: "48.00" }, { scripted: true }));
  const made = adding ? (adding.status === "confirmed" ? adding : await connection.confirm(adding.id)) : undefined;
  await connection.setPermission("send-invoice", "blocked");
  const blocked = change(await connection.preview("send-invoice", ["INV-1041"], {}, { scripted: true }));
  const second = change(await connection.preview("void-invoice", ["INV-1042"], {}, { scripted: true }));
  const refused = second && second.id !== asks?.id ? await connection.dismiss(second.id) : undefined;
  return { asks, made, blocked, refused };
}

/* The review rows: the Shop's card features on the framework's own card, over an app of their own so they are drawn for real. */
const REVIEW: readonly { name: string; said: string; note: string; card: (renderers: Renderers, review: Review, more: { charts: MapChart[]; land: () => void }) => ReactNode }[] = [
  {
    name: "A table's view changed, with one Undo",
    said: "“Show only paid orders, biggest first”",
    note: "Several controls of one table set together are one card: what each part read before and reads now, and one Undo that puts them all back. Controls of different things (a theme and a density) stay stacked rows, each with its own Undo. The Shop's own card for this is under The screen, below.",
    card: (renderers) =>
      renderers["app-receipt"]?.({
        id: "map-view",
        kind: "controls",
        items: [
          { control: "orders.filters", label: "Orders table: filters", before: "", value: '[{"column":"payment","operator":"is","value":"Paid"}]' },
          { control: "orders.sort", label: "Orders table: sort", before: "", value: "total:desc" },
        ],
      }),
  },
  {
    name: "A chart, with the way to its rows",
    said: "“Chart revenue by month this year”",
    note: "Show orders opens the page that lists them, with its table's filters and search set to what the chart counted. It shows where the kind of record names its table (list.table).",
    card: (_renderers, _review, { charts }) => (charts[0] ? chartRenderers["app-chart"]?.({ spec: charts[0].spec, rows: { path: "/demo/orders", title: "Orders", noun: "orders", controls: [] } }) : null),
  },
  {
    name: "The notice when a change lands",
    said: "A change made by the assistant or an agent, on any page",
    note: "The framework's notice already had Undo. It now also leads to what changed, when that is on another page. Press the button to land a change and see it at the foot of the screen; Go to Orders would leave this lab.",
    card: (_renderers, _review, { land }) => <Button size="compact" tone="neutral" variant="secondary" iconLeft="play_arrow" label="Land a change" onClick={land} />,
  },
  {
    name: "The question, in the action's own words",
    said: "“Refund order 1019956”",
    note: "Was: Allow “Refund: ORD-1019956”? The action now gives the words and the card names the assistant, as the Shop's does.",
    card: (renderers, review) => (review.asksOne ? renderers["app-change"]?.(review.asksOne) : null),
  },
  {
    name: "The same, for several records",
    said: "“Refund these three orders”",
    note: "The count takes the name's place. The facts are the framework's own; an action can list its own (facts), as the Shop's cancel does.",
    card: (renderers, review) => (review.asksSeveral ? renderers["app-change"]?.(review.asksSeveral) : null),
  },
  {
    name: "Made, with the way to its records and to Activity",
    said: "“Mark these three fulfilled”, made at once",
    note: "“Go to Orders” where the engine said “Open …”: several records lead to the page that lists them. Activity shows where the app has an Activity page. Four things in the foot wrap at the chat's resting width.",
    card: (renderers, review) => (review.madeSeveral ? renderers["app-change"]?.(review.madeSeveral) : null),
  },
  {
    name: "Several changes, each with its first facts",
    said: "“Mark it fulfilled, then refund it”",
    note: "A step shows at most three facts, as the Shop's does.",
    card: (renderers, review) => (review.steps ? renderers["app-change"]?.(review.steps) : null),
  },
];

function ReviewRows({ charts }: { charts: MapChart[] }) {
  const { renderers } = useChatWidget();
  const [app] = useState(() => startReviewApp());
  const [review, setReview] = useState<Review>({});
  useEffect(() => {
    let current = true;
    void app
      .review()
      .then((made) => current && setReview(made))
      .catch((error: unknown) => console.error("[chat-map] the review app did not start:", error));
    return () => {
      current = false;
    };
  }, [app]);
  return (
    <AppProvider connection={app.connection}>
      <section id="review" className={styles.section} aria-label="For review: the Shop's card features on the engine">
        <h2>For review: the Shop&apos;s card features on the engine</h2>
        <p className={styles.line}>
          Stage 5 of the Shop&apos;s move onto the framework. Each card is the framework&apos;s own, drawn over a small app in this page, so it is what
          every chat would show. Nothing here is live in a chat yet.
        </p>
        {REVIEW.map((row) => (
          <div key={row.name} className={styles.row}>
            <div className={styles.meta}>
              <h3>{row.name}</h3>
              <p className={styles.said}>{row.said}</p>
              <p className={styles.said}>{row.note}</p>
            </div>
            <div className={styles.card}>{row.card(renderers, review, { charts, land: () => void app.land() })}</div>
          </div>
        ))}
      </section>
      <AppLive />
    </AppProvider>
  );
}

function Rows({ charts }: { charts: MapChart[] }) {
  const { renderers } = useChatWidget();
  const [connection] = useState(() => startSampleApp().connection);
  const [live, setLive] = useState<Live>({});
  useEffect(() => {
    let current = true;
    void makeLive(connection)
      .then((made) => current && setLive(made))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [connection]);

  return (
    <AppProvider connection={connection}>
      <section id="width" className={styles.section} aria-label="The chat's width">
        <h2>The chat&apos;s width</h2>
        <p className={styles.line}>
          The docked chat&apos;s resting width is also the narrowest it can be dragged. At that width a card&apos;s three answers sit on one line
          in words alone; once the card has room for their icons, they show. Each card below is the chat&apos;s width less its 20px inset on each side.
        </p>
        <div className={styles.widths}>
          {WIDTHS.map(({ chat, name }) => (
            <div key={chat} className={styles.width}>
              <h3>{name}</h3>
              {/* The two widths being compared are the subject, so each is set where it is named. */}
              <div style={{ width: chat - 40, maxWidth: "100%" }}>{live.asks ? renderers["app-change"]?.(live.asks) : null}</div>
            </div>
          ))}
        </div>
      </section>
      {SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className={styles.section} aria-label={section.name}>
          <h2>{section.name}</h2>
          <p className={styles.line}>{section.line}</p>
          <div className={styles.rows}>
            {section.rows.map((row) => (
              <div key={row.name} className={styles.row}>
                <div className={styles.meta}>
                  <h3>{row.name}</h3>
                  <p className={styles.said}>{row.said}</p>
                  <dl className={styles.facts}>
                    <dt>Tool</dt>
                    <dd>
                      <code>{row.tool}</code>
                    </dd>
                    <dt>Card kind</dt>
                    <dd>
                      <code>{row.kind}</code>
                    </dd>
                    <dt>Drawn by</dt>
                    <dd>{row.draws}</dd>
                    <dt>Chats</dt>
                    <dd>{row.chats.length ? row.chats.join(", ") : "None yet"}</dd>
                  </dl>
                  <div className={styles.chats}>
                    <Badge label={SOURCES[row.source].label} variant={SOURCES[row.source].variant} />
                  </div>
                  {row.note ? <p className={styles.said}>{row.note}</p> : null}
                </div>
                <div className={styles.card}>{row.card(renderers, live)}</div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section id="charts" className={styles.section} aria-label="Charts, drawn">
        <h2>Charts, drawn</h2>
        <p className={styles.line}>
          Every kind of chart draw_chart can make, drawn as a chat draws it once the host passes chartRenderers (the Shop and the Family demo both do). Each is planned by the
          engine over the Shop&apos;s orders for the words beside it: the model asks for a measure and a grouping, and no figure is written by hand.
        </p>
        <div className={styles.rows}>
          {charts.map((chart) => (
            <div key={chart.kind} className={styles.row}>
              <div className={styles.meta}>
                <h3>{chart.spec.title}</h3>
                <p className={styles.said}>{chart.said}</p>
                <dl className={styles.facts}>
                  <dt>Tool</dt>
                  <dd>
                    <code>draw_chart</code>
                  </dd>
                  <dt>Kind</dt>
                  <dd>
                    <code>{chart.kind}</code>
                  </dd>
                  <dt>For</dt>
                  <dd>{chart.use}</dd>
                  <dt>Chats</dt>
                  <dd>Shop, Family</dd>
                </dl>
                <div className={styles.chats}>
                  <Badge label={SOURCES.framework.label} variant={SOURCES.framework.variant} />
                </div>
              </div>
              <div className={styles.card}>{chartRenderers["app-chart"]?.({ spec: chart.spec })}</div>
            </div>
          ))}
        </div>
      </section>
    </AppProvider>
  );
}

export function ChatMap({ charts }: { charts: MapChart[] }) {
  return (
    <main className={styles.page}>
      <HiddenBackground />
      <header className={styles.head}>
        <div className={styles.titleRow}>
          <h1>Chat map</h1>
          <ThemeToggle />
        </div>
        <p>
          Every card a chat on this site can draw today, beside what a person says, the tool that runs and the chats that
          have it. Each card is as wide as the narrowest docked chat shows it. The engine&apos;s cards are the real ones, drawn by the chat&apos;s own renderers; a press on one is said into a
          chat with no model behind it, and a page is never opened from here.
        </p>
        <div className={styles.legend}>
          {(Object.keys(SOURCES) as Source[]).map((source) => (
            <Badge key={source} label={SOURCES[source].label} variant={SOURCES[source].variant} />
          ))}
        </div>
        <nav className={styles.index} aria-label="Sections">
          <a href="#width">The chat&apos;s width</a>
          {SECTIONS.map((section) => (
            <a key={section.id} href={`#${section.id}`}>
              {section.name}
            </a>
          ))}
          <a href="#charts">Charts, drawn</a>
        </nav>
      </header>
      <AppControlsProvider>
        <ChatProvider transport={silent} pageActions={PAGE_ACTIONS} followups={false} feedback={false}>
          <ReviewRows charts={charts} />
          <Rows charts={charts} />
        </ChatProvider>
      </AppControlsProvider>
    </main>
  );
}
