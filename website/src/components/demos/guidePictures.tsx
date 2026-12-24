"use client";

/**
 * The pictures on the Rift demo's How it works pages: the library's own cards and
 * controls, held at the moment a page describes. A picture is one image to a screen
 * reader and takes no press, since the demo itself is where to try it. The two
 * choosers on The design system are the exception: they are real, and write the
 * same settings as the rail's Appearance rows.
 */
import { useSyncExternalStore, type ReactNode } from "react";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout } from "rift-ds/components/ActionReadout/ActionReadout";
import { AiButton } from "rift-ds/components/AiButton/AiButton";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Button } from "rift-ds/components/Button/Button";
import { Chip } from "rift-ds/components/Chip/Chip";
import { CopyButton } from "rift-ds/components/CopyButton/CopyButton";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Icon } from "rift-ds/components/Icon/Icon";
import { Panel } from "rift-ds/components/Panel/Panel";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { Text } from "rift-ds/components/Text/Text";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { applyBrand, readBrand, SERVED_THEME_ID, subscribeBrand } from "@/lib/theme/brand";
import { themeTiles } from "@/lib/theme/theme-tiles.generated";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { allowQuestion } from "@/lib/demos/engine/permissions";
import { ORDER_ACTIONS, RIFT_ACTIONS, RIFT_ACTION_IDS } from "@/lib/order-actions";
import { TEMPLATE_LAYOUTS, setTemplateLayout } from "@/lib/templateLayout";
import { agentMark, type AgentMarkState } from "./AgentLogo";
import styles from "./guide.module.css";

/** One image to a screen reader, and nothing in it to press or tab to. */
function Picture({ label, children }: { /** What the picture shows, in words. */ label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label}>
      <div inert>{children}</div>
    </div>
  );
}

const FULFIL = ORDER_ACTIONS.fulfil;
const ORDER = "ORD-1000201";
const FACTS = [
  { label: "Status", value: "Placed → Shipped" },
  { label: "Shipped", value: "Oct 30, 2026" },
];

function Logo({ client }: { client: string }) {
  return <span className={styles.logo}>{agentMark(client, "idle").logo}</span>;
}

/* ------------------------------------------------------------ Overview */

const WAYS = [
  { id: "page", title: "You, on the page", text: "Tick orders, or open one and act.", mark: <Icon name="touch_app" tile /> },
  { id: "assistant", title: "Rift AI, in the panel", text: "Ask in words, confirm on a card.", mark: <Icon name="auto_awesome" tile /> },
  { id: "agent", title: "Your agent, over MCP", text: "Claude or another, from its own app.", mark: <Logo client="Claude" /> },
];
const LOG = [
  { id: "a", what: `${ORDER} marked fulfilled`, who: "Claude, over MCP" },
  { id: "b", what: "ORD-1000545 refunded", who: "You, on Rift AI's card" },
  { id: "c", what: "3 orders cancelled", who: "You, on the page" },
];

/** Three ways in, one set of records. */
export function WaysInPicture() {
  return (
    <div className={styles.ways} role="img" aria-label="Three ways in, you on the page, Rift AI in its panel and your agent over MCP, all change one set of records, where every change is listed with who made it and an Undo.">
      <div className={styles.waysIn} inert>
        {WAYS.map((way) => (
          <div key={way.id} className={styles.way}>
            <Panel bordered className={styles.wayCard}>
              {way.mark}
              <div>
                <Text weight="emphasis">{way.title}</Text>
                <Text tier="paragraph-sm" tone="neutral">
                  {way.text}
                </Text>
              </div>
            </Panel>
            <span className={styles.wire} />
          </div>
        ))}
      </div>
      <div inert>
        <Panel bordered>
          <Text weight="emphasis">The same records, changed once</Text>
          <div className={styles.log}>
            {LOG.map((entry) => (
              <div key={entry.id} className={styles.logRow}>
                <Text tier="paragraph-sm">{entry.what}</Text>
                <Text tier="paragraph-sm" tone="neutral">
                  {entry.who}
                </Text>
                <Button /* density: compact by design, a picture of a log line */ size="compact" variant="tertiary" tone="neutral" label="Undo" />
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Behind the scenes */

export function PreviewPicture() {
  return (
    <Picture label={`A preview: ${ORDER} would go from Placed to Shipped, and one order already shipped is left alone.`}>
      <ActionReadout icon="visibility" title="Would mark 1 order fulfilled" facts={[...FACTS, { label: "Left alone", value: "1 already shipped" }]} />
    </Picture>
  );
}

/** The three settings an action can have. */
export function PermissionPicture() {
  return (
    <Picture label={`Three permissions: ${REFUND.label} is on Ask first, Edit product is on Always allow, and Delete customer is Blocked.`}>
      <Panel bordered padding="compact">
        <DescriptionList
          /* density: compact by design, a picture of the Permissions page */ size="compact"
          layout="inline"
          dividers
          items={[
            { term: REFUND.label, details: <Badge variant="warning" icon="front_hand" label="Ask first" /> },
            { term: "Edit product", details: <Badge variant="positive" icon="done_all" label="Always allow" /> },
            { term: "Delete customer", details: <Badge variant="error" icon="block" label="Blocked" /> },
          ]}
        />
      </Panel>
    </Picture>
  );
}

const REFUND = ORDER_ACTIONS.refund;
const REFUND_FACTS = [
  { label: "Payment", value: "Paid → Refunded" },
  { label: "Refund", value: "$2,553" },
];
const NOTHING = () => {};

/** An action on Ask first: the one question, about the change itself. */
export function ApplyPicture() {
  return (
    <Picture label={`A card asking to allow Rift AI to refund ${ORDER}, with Allow once, Always allow and Don't allow.`}>
      <ActionCard icon={REFUND.icon} tone="destructive" title={allowQuestion("Rift AI", REFUND.confirm(ORDER))} detail={`${REFUND.effect?.(1)} Always allow stops it asking for ${REFUND.label}.`} status="proposed" facts={REFUND_FACTS} confirmLabel="Allow once" dismissLabel="Don't allow" onAlwaysAllow={NOTHING} />
    </Picture>
  );
}

const madeCard = (foot: string) => <ActionCard icon={REFUND.icon} title="Refunded $2,553" status="confirmed" facts={REFUND_FACTS} confirmedLabel={foot} onUndo={NOTHING} />;

/** What each of the three answers leaves behind. */
export function AnsweredPicture() {
  return (
    <div className={styles.stack}>
      <Picture label="After Allow once: the refund is made, and the card offers Undo.">{madeCard("Allowed once")}</Picture>
      <Picture label="After Always allow: the refund is made, and the card offers Undo.">{madeCard("Always allowed")}</Picture>
      <Picture label="After Don't allow: one line, saying it was not allowed.">
        <ActionCard icon={REFUND.icon} title={`${REFUND.label}: ${ORDER}`} status="dismissed" dismissedLabel="Not allowed" />
      </Picture>
    </div>
  );
}

/** An action on Always allow: nothing is asked, and its card is the record. */
export function MadeAtOncePicture() {
  return <Picture label="A card for a change made at once: it says Done, and offers Undo.">{madeCard("Done")}</Picture>;
}

/** An action that is Blocked: where to change that, and nothing else. */
export function BlockedPicture() {
  return (
    <Picture label={`A card saying ${REFUND.label} is blocked, with one button, Open Permissions.`}>
      <ActionCard icon="shield_person" title={`${REFUND.label} is blocked`} detail="Nothing has changed. You can allow it on the Permissions page." status="blocked" actions={<Button /* density: compact by design, an action on a chat card */ size="compact" variant="secondary" tone="neutral" label="Open Permissions" />} />
    </Picture>
  );
}

const CHAIN = [
  { title: `Cancel ${ORDER}`, facts: [{ label: "Status", value: "Placed → Cancelled" }, { label: "Refund", value: "$2,553" }] },
  { title: "Change the price of 4K monitor", facts: [{ label: "Price", value: "$549 → $576.45" }] },
];
const CHAIN_NAMES = `${ORDER_ACTIONS.cancel.label} and ${RIFT_ACTIONS["adjust-price"].label}`;

/** Two changes asked for in one message: one card, a section for each, one answer. */
export function ChainPicture() {
  return (
    <Picture label="One card asking to allow Rift AI to make 2 changes, each in its own section, with Allow once, Always allow and Don't allow.">
      <ActionCard icon="playlist_play" tone="destructive" title={allowQuestion("Rift AI", "make these 2 changes")} detail={`Always allow stops it asking for ${CHAIN_NAMES}.`} steps={CHAIN} confirmLabel="Allow once" dismissLabel="Don't allow" onAlwaysAllow={NOTHING} />
    </Picture>
  );
}

/** The same two, made: one card, one Undo. */
export function ChainMadePicture() {
  return (
    <Picture label="The same card once allowed: 2 changes made, each with what it did, and Undo both.">
      <ActionCard icon="playlist_play" title="2 changes made" status="confirmed" steps={[{ ...CHAIN[0], title: `${ORDER} cancelled` }, { ...CHAIN[1], title: "4K monitor repriced" }]} confirmedLabel="Allowed once" undoLabel="Undo both" onUndo={NOTHING} />
    </Picture>
  );
}

/** One of the two is Blocked: neither is made. */
export function ChainBlockedPicture() {
  return (
    <Picture label={`A card saying 1 of these 2 changes is blocked. ${ORDER_ACTIONS.cancel.label} is marked Blocked, and one button opens Permissions.`}>
      <ActionCard icon="shield_person" title="1 of these 2 changes is blocked" detail={`Nothing has changed. You can allow ${ORDER_ACTIONS.cancel.label} on the Permissions page.`} status="blocked" steps={[{ title: CHAIN[0].title, blocked: true }, CHAIN[1]]} actions={<Button /* density: compact by design, an action on a chat card */ size="compact" variant="secondary" tone="neutral" label="Open Permissions" />} />
    </Picture>
  );
}

export function LogPicture() {
  return (
    <Picture label="A line of the log: the order's id, the action's name, and who made it.">
      <Panel bordered padding="compact">
        <DescriptionList /* density: compact by design, a picture of a log line */ size="compact" layout="inline" dividers items={[{ term: "Order", details: ORDER }, { term: "Action", details: "fulfil" }, { term: "By", details: "Claude, over MCP" }]} />
      </Panel>
    </Picture>
  );
}

export function NoticePicture() {
  return (
    <Picture label="A notice on the page: Claude marked 1 order fulfilled, with Show and Undo.">
      <Panel bordered padding="compact">
        <div className={styles.notice}>
          <Logo client="Claude" />
          <Text tier="paragraph-sm">Claude marked 1 order fulfilled</Text>
          <span className={styles.noticeActions}>
            <Button /* density: compact by design, a picture of a notice */ size="compact" variant="secondary" tone="neutral" label="Show" />
            <Button /* density: compact by design, a picture of a notice */ size="compact" variant="tertiary" tone="neutral" label="Undo" />
          </span>
        </div>
      </Panel>
    </Picture>
  );
}

export function UndonePicture() {
  return (
    <Picture label={`The same card once undone: ${ORDER} is back to Placed.`}>
      <ActionCard icon={FULFIL.icon} title={`${FULFIL.label}: ${ORDER}`} status="undone" facts={FACTS} />
    </Picture>
  );
}

/* ------------------------------------------------------------ Connect an agent */

const STATES: { state: AgentMarkState; label: string; text: string }[] = [
  { state: "idle", label: "At rest", text: "Connected, nothing in hand" },
  { state: "working", label: "Working", text: "Its requests are coming in" },
  { state: "waiting", label: "Waiting", text: "A change needs your yes" },
  { state: "done", label: "Done", text: "A change landed, shown for a moment" },
  { state: "error", label: "Failed", text: "A request did not go through, shown for a moment" },
];

/* Done and Failed colour the button for a beat, then it rests (AiButton's own timing). A picture has to hold them, so it wears their class for good. */
const HELD: Partial<Record<AgentMarkState, string>> = { done: "ds-ai-button--done", error: "ds-ai-button--error" };

/** The MCP button in every state the page can see an agent in. */
export function AgentStatesPicture() {
  return (
    <Picture label="The MCP button wearing Claude's logo in five states: at rest, working, waiting for your yes, done and failed.">
      <Panel bordered className={styles.states}>
        {STATES.map(({ state, label, text }) => (
          <div key={state} className={styles.stateRow}>
            <AiButton /* density: compact by design, a picture of the bar's button */ size="compact" label="MCP" state={state} className={HELD[state]} {...agentMark("Claude", state)} />
            <Text tier="paragraph-sm">{label}</Text>
            <Text tier="paragraph-sm" tone="neutral">
              {text}
            </Text>
          </div>
        ))}
      </Panel>
    </Picture>
  );
}

/** Prompts to paste into an agent, each with its own copy. */
export function PromptList({ prompts }: { prompts: readonly string[] }) {
  const density = useTemplateDensity();
  return (
    <Panel bordered>
      <ul className={styles.prompts}>
        {prompts.map((prompt) => (
          <li key={prompt} className={styles.prompt}>
            <Text tier="paragraph">{prompt}</Text>
            <CopyButton iconOnly size={density} value={prompt} copyLabel={`Copy: ${prompt}`} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/* ------------------------------------------------------------ The AI layer */

export function PointPicture() {
  return (
    <Picture label="Two orders ticked, and the question: which of these is late? Rift AI knows which two.">
      <Panel bordered className={styles.point}>
        <Chip /* density: compact by design, a picture of the composer */ size="compact" icon="check_box" label="2 orders ticked" />
        <span className={styles.bubble}>Which of these is late?</span>
        <Text tier="paragraph-sm">ORD-1000201 is on time. ORD-1001717 is two days late.</Text>
      </Panel>
    </Picture>
  );
}

/** One definition, three places it is pressed. */
export function OneActionPicture() {
  return (
    <Picture label="One action, Mark fulfilled, as the page's button, Rift AI's card and an agent's tool call.">
      <Panel bordered padding="compact">
        <DescriptionList
          /* density: compact by design, a picture */
          size="compact"
          layout="inline"
          dividers
          items={[
            { term: "On the page", details: <Button /* density: compact by design, a picture */ size="compact" variant="secondary" tone="neutral" iconLeft={FULFIL.icon} label={FULFIL.label} /> },
            { term: "Rift AI", details: `A card: ${FULFIL.label}` },
            { term: "An agent", details: <Text as="span" tier="code">demo_preview fulfil</Text> },
          ]}
        />
        <Text tier="paragraph-sm" tone="neutral">{`${RIFT_ACTION_IDS.length} actions, each written once`}</Text>
      </Panel>
    </Picture>
  );
}

export function DescribePicture() {
  return (
    <Picture label="The sentence overdue orders over $50,000, largest first, and what the table becomes: two filters and a sort.">
      <Panel bordered className={styles.point}>
        <span className={styles.bubble}>Overdue orders over $50,000, largest first</span>
        <Icon name="arrow_downward" tone="neutral" />
        <div className={styles.chips}>
          <Chip /* density: compact by design, a picture of the toolbar */ size="compact" icon="filter_alt" label="Payment is Overdue" />
          <Chip /* density: compact by design, a picture of the toolbar */ size="compact" icon="filter_alt" label="Net revenue over $50,000" />
          <Chip /* density: compact by design, a picture of the toolbar */ size="compact" icon="swap_vert" label="Largest first" />
        </div>
      </Panel>
    </Picture>
  );
}

const AGENTS = [
  { id: "rift", name: "Rift AI", how: "Built in", mark: <Icon name="auto_awesome" />, on: true },
  { id: "claude", name: "Claude", how: "Over MCP", mark: <Logo client="Claude" />, on: true },
  { id: "chatgpt", name: "ChatGPT", how: "Over MCP", mark: <Logo client="ChatGPT" />, on: false },
];

export function AgentsPicture() {
  return (
    <Picture label="The Permissions page's agents: Rift AI and Claude connected, ChatGPT disconnected.">
      <Panel bordered padding="compact">
        <div className={styles.log}>
          {AGENTS.map((agent) => (
            <div key={agent.id} className={styles.logRow}>
              <span className={styles.agentName}>
                {agent.mark}
                <Text tier="paragraph-sm">{agent.name}</Text>
              </span>
              <Text tier="paragraph-sm" tone="neutral">
                {agent.how}
              </Text>
              <StatusDot variant={agent.on ? "positive" : "neutral"} label={agent.on ? "Connected" : "Disconnected"} />
            </div>
          ))}
        </div>
      </Panel>
    </Picture>
  );
}

/* ------------------------------------------------------------ The design system */

/** Every theme as a press: the page around it changes at once, which is the point being made. */
export function ThemeChooser() {
  const active = useSyncExternalStore(subscribeBrand, readBrand, () => SERVED_THEME_ID);
  const tiles = themeTiles(useSiteTheme() === "dark" ? "dark" : "light");
  const density = useTemplateDensity();
  return (
    <div className={styles.themes} role="group" aria-label="Theme">
      {tiles.map((tile) => (
        <Chip key={tile.value} size={density} selected={tile.value === active} aria-pressed={tile.value === active} onClick={() => applyBrand(String(tile.value))} icon={<span className={styles.swatch} style={{ backgroundColor: tile.color, borderRadius: tile.swatchRadius }} />} label={tile.label} />
      ))}
    </div>
  );
}

/** The three shells, drawn small; a press switches the demo's own. */
export function ShellChooser() {
  const layout = useTemplateLayout();
  const density = useTemplateDensity();
  return (
    <div className={styles.shells} role="group" aria-label="Shell">
      {TEMPLATE_LAYOUTS.map((option) => (
        <Panel key={option.value} bordered padding="compact">
          <div className={styles.shell} data-shell={option.value} aria-hidden="true">
            <span className={styles.shellRail} />
            <span className={styles.shellPage} />
          </div>
          <div className={styles.shellFoot}>
            <Text tier="paragraph-sm" tone="neutral">
              {option.description}
            </Text>
            <Chip size={density} selected={option.value === layout} aria-pressed={option.value === layout} onClick={() => setTemplateLayout(option.value, "templates")} label={option.label} />
          </div>
        </Panel>
      ))}
    </div>
  );
}
