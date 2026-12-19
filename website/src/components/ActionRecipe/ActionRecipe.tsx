"use client";

/**
 * The AI action recipe, shown rather than told: the path an action takes from a
 * chat, screen by screen in a mock app, then the same path live, a chat on one
 * side and the Permissions table and Activity log it feeds on the other. The AI chat
 * page and /docs/ai-actions both draw it. Every piece is the block a reader would
 * add (src/cli/templates/blocks), over the one record the three share, and the chat
 * is scripted, so nothing here calls a model.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { ActionCard } from "rift-ds/components/ActionCard/ActionCard";
import { Button } from "rift-ds/components/Button/Button";
import { InterruptCard } from "rift-ds/components/InterruptCard/InterruptCard";
import { Table } from "rift-ds/components/Table/Table";
import { Tabs } from "rift-ds/components/Tabs/Tabs";
import { ChatWidget, useChatWidget, useTurnAwaiting, type ChatTransport } from "rift-ds/chat";
import { actionBlockedBy, nextActionStep, permissionOf, type ActionPermissions, type ActionStep } from "rift-ds/chat/actions";
import { SiteChatProvider } from "@/components/SiteChat/SiteChatProvider";
import { AppProvider, createAppScript, useApp } from "rift-ds/app/client";
import { SAMPLE_LINES, SAMPLE_PERSON, sampleApp, startSampleApp } from "@/lib/sample-app";
import { AppActivityPanel } from "../../../../src/cli/templates/blocks/components/blocks/AppActivity";
import { AppPermissionsPanel } from "../../../../src/cli/templates/blocks/components/blocks/AppPermissionsPanel";
import { ActivityLog } from "../../../../src/cli/templates/blocks/components/blocks/ActivityLog";
import { PermissionsTable } from "../../../../src/cli/templates/blocks/components/blocks/PermissionsTable";
import styles from "./ActionRecipe.module.css";

/* ------------------------------------------------------------ the path, screen by screen */

const ASSISTANT = sampleApp.assistant;
const VOID = sampleApp.action("void-invoice")!;
const FACTS = [
  { label: "Status", value: "Sent → Void" },
  { label: "Owed", value: "$4,180.00 → $0.00" },
];

/* The two cards at the moment each screen shows. Nothing presses them: the screens are pictures, and the live chat under them is the one to try. */
function PermissionCard({ answered = false }: { answered?: boolean }) {
  useTurnAwaiting(!answered, "recipe-permission");
  return (
    <InterruptCard
      title={`Let the assistant use ${VOID.label}?`}
      description="Always allow stops it asking again. You still confirm each change."
      icon="lock_open"
      options={[
        { value: "once", label: "Allow once", variant: "primary" },
        { value: "always", label: "Always allow", answeredLabel: "Always allowed", answeredVariant: "positive", answeredIcon: "done_all" },
        { value: "no", label: "Don’t allow" },
      ]}
      value={answered ? "always" : undefined}
    />
  );
}

function ConfirmationCard({ confirmed = false }: { confirmed?: boolean }) {
  useTurnAwaiting(!confirmed, "recipe-confirmation");
  return (
    <ActionCard
      title={confirmed ? "INV-1042 voided" : `${VOID.label}: INV-1042`}
      detail={confirmed ? undefined : VOID.effect?.(1)}
      icon={VOID.icon}
      tone="destructive"
      status={confirmed ? "confirmed" : "proposed"}
      facts={FACTS}
    />
  );
}

type Turn = Parameters<ReturnType<typeof useChatWidget>["injectTurn"]>[0];
interface Screen {
  id: string;
  title: string;
  note: string;
  page: "Permissions" | "Activity";
  permissions: ActionPermissions;
  turns: Turn[];
}

const SCREENS: readonly Screen[] = [
  {
    id: "permission",
    title: "It asks to use the function",
    note: "The first time you ask for an action, the chat asks whether it may use it at all. In Permissions, Void invoice is still on Ask first.",
    page: "Permissions",
    permissions: {},
    turns: [
      { role: "user", text: "Void invoice 1042" },
      { role: "assistant", text: "Nothing changes until you confirm it.", content: <PermissionCard /> },
    ],
  },
  {
    id: "confirmation",
    title: "Your answer is kept, and it shows the change",
    note: "Always allow turns Void invoice green in Permissions, so it won’t ask that again. The change itself still waits for your Confirm, this time and every time.",
    page: "Permissions",
    permissions: { always: [VOID.id] },
    turns: [
      { role: "user", text: `Yes, always allow ${VOID.label}` },
      { role: "assistant", text: "Here is the change. Check it, then confirm.", content: <ConfirmationCard /> },
    ],
  },
  {
    id: "record",
    title: "It’s done, and written down",
    note: "Confirm makes the change. The card becomes its record, and the same change is a line in Activity, with who made it and through what.",
    page: "Activity",
    permissions: { always: [VOID.id] },
    turns: [
      { role: "user", text: "Yes, confirm INV-1042" },
      { role: "assistant", text: "Done. INV-1042 is void, and nothing is owed on it.", content: <ConfirmationCard confirmed /> },
    ],
  },
];

/* The permission rows as a set of permissions leaves them. */
const rowsFor = (permissions: ActionPermissions) =>
  sampleApp.actions.map((action) => {
    const by = actionBlockedBy(permissions, action);
    return { ...action, permission: permissionOf(permissions, action), locked: by !== null && by !== action.id };
  });

/* One screen's chat, its conversation staged once as the page settles (deferred and cancelled on cleanup, so a development double mount stages it once). */
function StagedChat({ turns, onStaged }: { turns: readonly Turn[]; onStaged: (now: number) => void }) {
  const { setOpen, injectTurn } = useChatWidget();
  const stage = useRef({ setOpen, injectTurn, onStaged });
  useEffect(() => {
    const timer = setTimeout(() => {
      stage.current.setOpen(true);
      turns.forEach((turn) => stage.current.injectTurn(turn));
      stage.current.onStaged(Date.now());
    }, 0);
    return () => clearTimeout(timer);
  }, [turns]);
  return <ChatWidget title={ASSISTANT} tagline="What should change?" fullscreenEnabled={false} closeEnabled={false} compact />;
}

/* The pictures are staged by hand, so their chats have nothing to say. */
const silent: ChatTransport = async function* () {
  yield { type: "done" };
};

function PathScreen({ screen }: { screen: Screen }) {
  const [now, setNow] = useState<number | null>(null);
  return (
    <div className={styles.screen} inert>
      <div className={styles.page}>
        <p className={styles.pageTitle}>{screen.page}</p>
        {screen.page === "Permissions" ? (
          <PermissionsTable narrow subject={ASSISTANT} rows={rowsFor(screen.permissions)} onPermissionChange={() => {}} />
        ) : now !== null ? (
          <ActivityLog
            narrow
            today={new Date(now).toISOString().slice(0, 10)}
            entries={[{ id: "recipe-entry", action: VOID.id, title: "INV-1042 voided", at: new Date(now).toISOString(), person: SAMPLE_PERSON.name, source: "assistant", client: ASSISTANT, permission: "always", facts: FACTS }]}
          />
        ) : null}
      </div>
      <div className={styles.dock}>
        <SiteChatProvider transport={silent}>
          <StagedChat turns={screen.turns} onStaged={setNow} />
        </SiteChatProvider>
      </div>
    </div>
  );
}

/** The path an action takes, as three screens of one app: the page it feeds, with the chat docked beside it. */
export function ActionPath() {
  return (
    <ol className={styles.path} aria-label="The path of an action">
      {SCREENS.map((screen, index) => (
        <li key={screen.id} className={styles.step}>
          <div className={styles.stepHead}>
            <span className={styles.number}>{index + 1}</span>
            <div>
              <h3 className={styles.stepTitle}>{screen.title}</h3>
              <p className={styles.stepNote}>{screen.note}</p>
            </div>
          </div>
          <PathScreen screen={screen} />
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------ every case, worked out */

const SEND = { id: "send" };
const CASES: { id: string; setting: string; permissions: ActionPermissions }[] = [
  { id: "ask", setting: "Ask first", permissions: {} },
  { id: "always", setting: "Always allow", permissions: { always: ["send"] } },
  { id: "blocked", setting: "Blocked", permissions: { blocked: ["send"] } },
];
const said = (step: ActionStep) =>
  step.step === "confirm" ? "Straight to the confirmation" : step.step === "refuse" ? "Refused, and nothing is shown to you" : step.because === "blocked" ? "Asks whether to keep it blocked" : "Asks permission, then confirms";

/** What happens for each setting, by who asked: worked out by `nextActionStep` itself, so this table cannot drift from the code. */
export function ActionSteps() {
  return (
    <Table
      bordered
      caption="What happens next, by setting and by who asked"
      captionHidden
      columns={[
        { key: "setting", header: "Setting", rowHeader: true },
        { key: "person", header: "You asked your assistant" },
        { key: "agent", header: "An outside agent asked" },
      ]}
      rows={CASES.map(({ id, setting, permissions }) => ({
        id,
        cells: {
          setting,
          person: said(nextActionStep(permissions, SEND, { from: "person" })),
          agent: said(nextActionStep(permissions, SEND, { from: "agent" })),
        },
      }))}
    />
  );
}

/* ------------------------------------------------------------ the path, live */

function Chat({ onRestart }: { onRestart: () => void }) {
  const { setOpen } = useChatWidget();
  const { state } = useApp();
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), 0);
    return () => clearTimeout(timer);
  }, [setOpen]);
  const used = Boolean(state && (state.log.length || state.permissions.assistant.some((row) => row.permission !== "ask")));
  return (
    <div className={styles.chat}>
      <ChatWidget
        title={ASSISTANT}
        tagline="What should change?"
        starters={SAMPLE_LINES.map(({ prompt }) => ({ id: prompt, label: prompt }))}
        fullscreenEnabled={false}
        closeEnabled={false}
        compact
        disclaimer="Scripted. No model is called."
      />
      <div className={styles.reset}>
        <Button size="compact" variant="secondary" tone="neutral" label="Start over" disabled={!used} onClick={onRestart} />
      </div>
    </div>
  );
}

function Fed() {
  const { state } = useApp();
  const [tab, setTab] = useState("permissions");
  return (
    <div className={styles.fed}>
      <Tabs
        aria-label="What the chat feeds"
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: "permissions", label: "Permissions", panelId: "recipe-fed" },
          { value: "activity", label: "Activity", count: state?.log.length ?? 0, panelId: "recipe-fed" },
        ]}
      />
      <div id="recipe-fed" role="tabpanel" aria-label={tab === "permissions" ? "Permissions" : "Activity"}>
        {tab === "permissions" ? <AppPermissionsPanel narrow /> : <AppActivityPanel narrow />}
      </div>
    </div>
  );
}

/* One run of the sample app: starting over mounts another, with nothing allowed or done. */
function Run({ onRestart }: { onRestart: () => void }) {
  const [connection] = useState(() => startSampleApp().connection);
  const transport = useMemo(() => createAppScript(connection, SAMPLE_LINES), [connection]);
  return (
    <AppProvider connection={connection}>
      <div className={styles.live}>
        <SiteChatProvider transport={transport}>
          <Chat onRestart={onRestart} />
        </SiteChatProvider>
        <Fed />
      </div>
    </AppProvider>
  );
}

/** The chat and what it feeds, side by side: a whole app run in this page, with only its model scripted. */
export function ActionRecipeLive() {
  const [run, setRun] = useState(0);
  return <Run key={run} onRestart={() => setRun((count) => count + 1)} />;
}
