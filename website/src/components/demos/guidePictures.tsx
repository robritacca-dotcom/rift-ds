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
import { Button } from "rift-ds/components/Button/Button";
import { Chip } from "rift-ds/components/Chip/Chip";
import { CopyButton } from "rift-ds/components/CopyButton/CopyButton";
import { DescriptionList } from "rift-ds/components/DescriptionList/DescriptionList";
import { Icon } from "rift-ds/components/Icon/Icon";
import { InterruptCard } from "rift-ds/components/InterruptCard/InterruptCard";
import { Panel } from "rift-ds/components/Panel/Panel";
import { StatusDot } from "rift-ds/components/StatusDot/StatusDot";
import { Text } from "rift-ds/components/Text/Text";
import { useTemplateDensity, useTemplateLayout } from "@/components/templates/TemplateShell/useTemplateLayout";
import { applyBrand, readBrand, SERVED_THEME_ID, subscribeBrand } from "@/lib/theme/brand";
import { themeTiles } from "@/lib/theme/theme-tiles.generated";
import { useSiteTheme } from "@/lib/theme/use-theme-overrides";
import { ORDER_ACTIONS, RIFT_ACTION_IDS } from "@/lib/order-actions";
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

export function PermissionPicture() {
  return (
    <Picture label="A card asking whether Claude may use Mark fulfilled: Allow once, Always allow or Don't allow.">
      <InterruptCard
        icon="lock_open"
        title={`Let Claude use ${FULFIL.label}?`}
        description="You still agree to each change."
        options={[
          { value: "once", label: "Allow once", variant: "primary" },
          { value: "always", label: "Always allow" },
          { value: "no", label: "Don’t allow" },
        ]}
      />
    </Picture>
  );
}

export function ApplyPicture() {
  return (
    <Picture label={`A card proposing to mark ${ORDER} fulfilled, with Confirm and Dismiss.`}>
      <ActionCard icon={FULFIL.icon} title={`${FULFIL.label}: ${ORDER}`} detail={FULFIL.effect?.(1)} status="proposed" facts={FACTS} />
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
