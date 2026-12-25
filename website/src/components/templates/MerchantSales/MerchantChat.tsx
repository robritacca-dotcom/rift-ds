"use client";

/**
 * The merchant sales screen's live assistant: the package's provider and widget
 * over /api/merchant-chat. A table change reaches the page as a `table-view`
 * card. The transport applies each one once as it arrives, through the bridge
 * OrdersTable keeps up to date, and swaps the card's data for the setup it
 * replaced, so the receipt in the thread can undo it. When the reply ends it
 * reports the change the way Describe does, when the table is in view: a success
 * toast carrying the reply's words and an Undo, in one stack with Describe's.
 *
 * The chat also follows what the reader is looking at (chatFocus.tsx): the
 * composer's note names it, the welcome chips ask about it, each message sent
 * over it carries it as a chip that brings it back, and the request carries it,
 * so "this order" is answered about the thing in view. The rows a reply names
 * pulse in the table when it ends.
 */

import { APP_SHELL_CHAT_PLACEMENTS } from "@/lib/templateLayout";
import React from "react";
import {
  ChatProvider,
  DOCK_QUERY,
  createFetchTransport,
  useChatWidget,
  useTurnAwaiting,
  pickStarters,
  type ChatTransport,
  type Starter,
} from "rift-ds/chat";
import { ActionCard, type ActionCardProps } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout as ActionReadoutCard } from "rift-ds/components/ActionReadout/ActionReadout";
import { Button } from "rift-ds/components/Button/Button";
import { Icon } from "rift-ds/components/Icon/Icon";
import { MessageCard } from "rift-ds/components/MessageCard/MessageCard";
import { Skeleton } from "rift-ds/components/Skeleton/Skeleton";
import { ToastProvider, useToast } from "rift-ds/components/Toast/Toast";
import { MOTION_ACTION_DISMISS_MS, MOTION_TABLE_COMMAND_SKELETON_MS } from "rift-ds/tokens/motion";
import { deferComponent } from "rift-ds/behaviors/deferComponent";
import type { ChartSpec } from "@/lib/demos/engine/chart";
import { NO_TABLE_CHANGE, nextView, viewChangeFacts, type TableChange } from "@/lib/demos/engine/table-change";
import type { DataTableHandle, DataTableView as TableView } from "rift-ds/components/DataTable/DataTable";
import { ChatFocusProvider, SentFocusChip, flashRows, focusForRequest, focusLabel, useFocusStarters, namedOrders, useChatFocus } from "./chatFocus";
import { newChangeId, useOrderEdits } from "./orderEdits";
import type { MerchantAssistantName } from "@/lib/merchant-chat-context";
import type { ParamValues } from "@/lib/demos/engine/params";
import { RIFT_ACTIONS, countOf, isOrderAction, planOrderSequence, permissionsFor, planTitle, whichRecords, readoutFor, recordWord, sequenceSteps, theseOrders, undoReadoutFor, type ActionPlan, type ActionReadout, type ActionStepReadout, type RiftActionId } from "@/lib/order-actions";
import { confirmSequence } from "rift-ds/chat/actions";
import { kindOfId } from "@/lib/demos/rift-catalogue";
import { PermissionGate, useAllowCard, useDemoPermissions, useMadeAtOnce } from "@/components/demos/permissionGate";
import { namesOf, standingApproval } from "@/lib/demos/engine/permissions";
import { CardAction, CardPresses, arrivedAt, createPressSlot, useSay, type Pressed } from "./cardPress";
import { ChatReceipt } from "./ChatReceipt";
import { ToActivityContext } from "./toActivity";
import { showOrdersIn, useOrderChangeToast } from "./orderToast";
import { AppContextProvider, useAppContextReader } from "@/lib/demos/engine/context";
import { controlFact, isSetting, useControlChange } from "./controlChange";
import { createAgentMessageSlot, takeAgentMessage } from "@/lib/demos/agentMessage";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";

/** Where a change lives when it is off the reader's screen: the page the route named, from the app's manifest. */
type OpenTarget = { title: string; path: string };

/**
 * Takes the reader to a page of the app and, once its orders table is there, runs
 * something on it. The Rift demo gives it (its pages each draw different parts);
 * the template, one page with everything on it, has no need.
 */
/** Takes the reader to a page, then runs this on the named table once drawn: the orders table unless `table` names another. Answers true when the page in front changes, and not when a record opens beside it. */
export type OpenPage = (path: string, run?: (table: TableBridge) => void, table?: string) => boolean | void;

/**
 * The app's other tables besides the orders table (the Rift demo's Customers and
 * Products, lib/demos/tables.ts), by id: `get` a drawn one, and `drawn` lists them
 * for the request's context. A table change naming one lands on it, as on Orders.
 */
export type OtherTables = { get: (id: string) => TableBridge | null; drawn: () => [string, TableBridge][] };

/* The setup of a table as a request carries it: what the reader can see changed, never widths. */
const setupOf = (view: TableView) => ({ search: view.search, filters: view.filters, sorts: view.sorts, grouping: view.grouping, columnOrder: view.columnOrder, hiddenColumns: view.hiddenColumns });

/* A table change as the route sent it, less where it lives. */
function viewChange(data: unknown): TableChange {
  const change = { ...(data as TableChange & { open?: OpenTarget }) };
  delete change.open;
  return change;
}

/* A filter to these orders alone, as the table's own view change. */
const onlyOrders = (ids: string[]): TableChange => ({
  search: "",
  filters: [{ column: "orderId", operator: "isAnyOf", value: ids }],
  sorts: null,
  visibleColumns: null,
  pinnedColumns: null,
  grouping: [],
  density: null,
});

/* As many of a confirmed change's ids as its request carries, for the server to say what could be done next. */
const MAX_CONFIRMED_IDS = 500;

/* The latest changes the chat is told about; older ones are already in the edits it is sent. */
const MAX_LOGGED = 10;

/** What the chat needs of the table: set by OrdersTable's bridge while it is mounted. */
/* The orders table as the chat steers it: DataTable's public handle, the reach a consumer's own assistant gets. */
export type TableBridge = DataTableHandle;
type BridgeRef = React.RefObject<TableBridge | null>;


/* A change is undone from its receipt or its toast, so the two share the record. */
const ChangesContext = React.createContext<{
  reportCovered: (covered: boolean) => void;
  undone: ReadonlySet<string>;
  undo: (id: string, before: TableView, open?: OpenTarget) => boolean | void;
  /** Holds a confirmed change's record for the reply its confirmation message is about to get. */
  stageRecord: (data: OrderCardData) => void;
  /** Stages the readout an undo's reply opens with. */
  stageReadout: (readout: ActionReadout) => void;
  /** Stages any card a reply opens with, as a lead card under its status line: an app's own record of a change it confirmed or undid. */
  stageCard: (card: { kind: string; data: unknown }) => void;
  /** Turns the table to these orders alone, so a change shows its result rather than a filter it emptied. */
  showOrders: (ids: string[]) => void;
  /** A toast's Show: these orders on the Orders table, filtered and pulsed, taking the reader there where the app has pages. */
  showChange: (ids: string[]) => boolean | void;
  /** Turns a table to the rows behind a chart, on its page when it is not on screen, and gives the receipt of it. */
  showRows: (rows: ChartSpec["rows"], open?: OpenTarget) => { went: boolean; receipt?: { kind: string; data: unknown } };
  /** The page in front. */
  whereNow: () => OpenTarget;
  /** Takes the reader to a page, then runs this on its table; null where the app has one page. */
  openPage: OpenPage | null;
  /** The table's setup before a change applied on another page, once that page has drawn it. */
  beforeOf: (id: string) => TableView | undefined;
  /** Sets a control back to its value before a change, withdrawing that change's toast. */
  undoControl: (key: string, control: string, before: string) => void;
} | null>(null);

/** The changes a card reaches. A press that takes the reader to a page also makes room for it: a chat that covers the page folds to its panel, or closes where there is no room beside it. */
function useChanges() {
  const changes = React.useContext(ChangesContext);
  const { view, setView, setOpen } = useChatWidget();
  const docked = useDocked();
  return React.useMemo(() => {
    if (!changes) return changes;
    const clear = () => {
      if (view === "full") setView("panel");
      if (!docked) setOpen(false);
    };
    const { openPage, showChange, whereNow } = changes;
    const cleared = {
      openPage: openPage && ((...args: Parameters<OpenPage>) => (clear(), openPage(...args))),
      showChange: (ids: string[]) => (clear(), showChange(ids)),
    };
    return {
      ...changes,
      ...cleared,
      clear,
      /** A card's way to a page or a record: goes there, waits for it, and says from where to where. `go` is for a way of its own. */
      goTo: async (to: OpenTarget, go: () => boolean | void = () => cleared.openPage?.(to.path)): Promise<Pressed> => {
        const from = whereNow();
        const moved = go();
        if (moved === true) await arrivedAt(to.path);
        if (moved === true) return { did: `The page took them from ${from.title} to ${to.title}, which is in front of them now.`, card: { kind: "open-page", data: { ...to, from } } };
        return { did: from.path === to.path.split("#")[0] ? `They were already on ${to.title}, and it is in front of them now.` : `The page opened ${to.title}, and it is on their screen now.` };
      },
    };
  }, [changes, view, setView, setOpen, docked]);
}

const subscribeDock = (onChange: () => void) => {
  const media = window.matchMedia(DOCK_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};
const readDocked = () => window.matchMedia(DOCK_QUERY).matches;

function applyToTable(table: TableBridge, view: TableView) {
  table.setPending(true);
  table.applyView(view);
  setTimeout(() => table.setPending(false), MOTION_TABLE_COMMAND_SKELETON_MS);
}

const useDocked = () => React.useSyncExternalStore(subscribeDock, readDocked, () => false);

/**
 * Where the panel leaves the page's toasts. Docked, they sit beside it rather
 * than over its composer, as the site's stylesheet does for its own. Covering the
 * table, a change gets no toast: it would sit on the composer to repeat the reply
 * above it, and the receipt already has the way back.
 */
export function useToastsClearOfPanel() {
  const { open, view } = useChatWidget();
  const docked = useDocked();
  const clear = open && docked && view !== "full";
  const covered = open && (!docked || view === "full");
  const reportCovered = useChanges()?.reportCovered;
  React.useEffect(() => {
    reportCovered?.(covered);
  }, [reportCovered, covered]);
  React.useEffect(() => {
    if (!clear) return;
    const root = document.documentElement.style;
    root.setProperty("--ds-toast-inset-right", "calc(var(--layout-chat-width) + var(--layout-shell-inset) * 2)");
    return () => {
      root.removeProperty("--ds-toast-inset-right");
    };
  }, [clear]);
}

/**
 * A table change in the thread: each setting it moved, before → after, and only
 * the actions that help from where the reader is. On this page, Show table only
 * while the chat covers the table; on another page the reader was taken there,
 * so the card says which page from and to, and offers the way back. Undo while
 * it stands.
 */
function TableReceipt({ id, before: sent, open, from, change, summary }: { id: string; before: TableView | null; open?: OpenTarget; from?: OpenTarget; change?: TableChange; summary?: string }) {
  const changes = useChanges();
  const { view, setView, setOpen } = useChatWidget();
  const docked = useDocked();
  const undone = Boolean(changes?.undone.has(id));
  const covered = view === "full" || !docked;
  /* A change made on another page knows its before only once that page has drawn the table. */
  const before = sent ?? changes?.beforeOf(id) ?? null;
  const name = open ? `${open.title} table` : "Table";
  const facts = [
    ...(open && from ? [{ label: "Page", value: `${from.title} → ${open.title}` }] : []),
    ...(change ? viewChangeFacts(before, change, { undone }) : []),
  ];

  return (
    <ChatReceipt
      text={undone ? `${name} change undone` : `${name} updated`}
      /* A thread written before the change carried its settings has only its summary to say. */
      detail={change ? undefined : summary}
      icon="table_view"
      facts={facts}
    >
      {open && from && changes?.openPage && (
        <CardAction iconLeft="arrow_back" label={`Back to ${from.title}`} says={`Take me back to ${from.title}`} press={() => changes.goTo(from)} />
      )}
      {!open && covered && (
        <CardAction
          variant="primary"
          label="Show table"
          says="Show me the table"
          press={() => {
            setView("panel");
            if (!docked) setOpen(false);
            return { did: "The chat made room for the table, which is on their screen now." };
          }}
        />
      )}
      {!undone && before && (
        <CardAction
          label="Undo"
          iconLeft="undo"
          says="Undo that change"
          press={async () => {
            const back = change ? viewChangeFacts(before, change, { undone: true }) : [];
            const title = `${name} change undone`;
            if (changes?.undo(id, before, open) === true && open) await arrivedAt(open.path);
            return {
              did: `The change to the ${open ? open.title : "page's"} table is undone, and it is back as it was${back.length ? `: ${back.map((fact) => `${fact.label} ${fact.value}`).join("; ")}` : ""}.`,
              ...(back.length ? { card: undoneCard(title, back) } : {}),
            };
          }}
        />
      )}
    </ChatReceipt>
  );
}

/**
 * A control Rift AI set (use_control), whatever it is: its label, from → to,
 * and Undo while it stands, or what stopped it. Built from the control's own
 * registration, so a new control needs nothing here.
 */
function ControlReceipt({ id, label, fact, before, control, undoable, problem }: { id: string; label: string; fact?: { label: string; value: string }; before?: string; control: string; undoable?: boolean; problem?: string }) {
  const changes = useChanges();
  const undone = Boolean(changes?.undone.has(id));
  if (problem) return <ChatReceipt text={`${label || control} not changed`} detail={problem} icon="block" />;
  return (
    <ChatReceipt text={undone ? `${label} change undone` : `${label} changed`} icon="tune" facts={fact ? [fact] : undefined}>
      {!undone && undoable && before !== undefined && changes && (
        <CardAction
          label="Undo"
          iconLeft="undo"
          says="Undo that change"
          press={() => {
            changes.undoControl(id, control, before);
            const back = fact ? { label: fact.label, value: fact.value.split(" → ").reverse().join(" → ") } : null;
            return { did: `The change to ${label} is undone, and it is back as it was${back ? `: ${back.value}` : ""}.`, ...(back ? { card: undoneCard(`${label} change undone`, [back]) } : {}) };
          }}
        />
      )}
    </ChatReceipt>
  );
}

/** The assistant took the reader to a page: where from and where to, with the way back to the page they left. */
function PageReceipt({ title, path, from }: OpenTarget & { from?: OpenTarget }) {
  const changes = useChanges();
  const back = from ?? null;
  return (
    <ChatReceipt
      text={`Opened ${title}`}
      icon="open_in_new"
      facts={back ? [{ label: "Page", value: `${back.title} → ${title}` }] : undefined}
    >
      {changes?.openPage &&
        (back ? (
          <CardAction iconLeft="arrow_back" label={`Back to ${back.title}`} says={`Take me back to ${back.title}`} press={() => changes.goTo(back)} />
        ) : (
          <CardAction label={`Open ${title}`} says={`Open ${title}`} press={() => changes.goTo({ title, path })} />
        ))}
    </ChatReceipt>
  );
}

/** A readout card from a thread written before the proposal carried its own facts. */
const ReadoutBlock = ({ readout }: { readout: ActionReadout }) => (
  <ActionReadoutCard title={readout.title} facts={readout.facts.map(([label, value]) => ({ label, value }))} steps={drawnSteps(readout.steps)} />
);

/* What an undo's reply opens with: each setting, going back. */
const undoneCard = (title: string, facts: { label: string; value: string }[]) => ({ kind: "action-readout", data: { title, summary: title, facts: facts.map(({ label, value }) => [label, value]) } });

const factsOf = (readout: ActionReadout) => readout.facts.map(([label, value]) => ({ label, value }));

/** What draws a change's card: the library's ActionCard, or a host's own layout of the same props. */
type Drawn = { draw?: React.ComponentType<ActionCardProps> };

export type OrderCardData = ActionPlan & { id: string; /** The reader always allows this action: the card makes the change as it arrives, then shows what changed. Decided as the card is sent, so a setting changed later never makes a change that was waiting. */ atOnce?: boolean; /** Where its foot offers to take the reader once it is made. */ open?: OpenTarget };

/** How a change on Rift AI's card was let through, where the page keeps permissions; nothing on the template, which has none. */
function useApproval() {
  const gate = useDemoPermissions();
  return (action: RiftActionId, params?: ActionPlan["params"]) => (gate ? (permissionsFor(action, params).every((id) => standingApproval(gate.assistant, RIFT_ACTIONS[id])) ? "always" : "once") : undefined);
}

/** A made change's way to its line on the Activity page, where the host has one. */
function ActivityAction({ change }: { change: string }) {
  const toActivity = React.useContext(ToActivityContext);
  const changes = useChanges();
  if (!toActivity || !changes) return null;
  return <CardAction iconLeft="history" label="Activity" says="Show me that change in Activity" press={() => (changes.clear(), changes.goTo(toActivity.page, () => toActivity.open(change)))} />;
}

/** A change Rift AI proposed, answered off the chat, as on the Activity page. The card's own words, answers and what they do, handed to `draw`, which lays them out for where it is. */
export const ProposedChange = ({ kind, data, draw }: { kind: string; data: unknown } & Drawn) => (kind === "order-sequence" ? <OrderSequenceCard {...(data as SequenceCardData)} draw={draw} /> : <OrderActionCard {...(data as OrderCardData)} draw={draw} />);

/** An order change Rift AI proposes, behind what the reader blocked; on the template, the card alone. */
function OrderActionCard(props: OrderCardData & { record?: boolean } & Drawn) {
  const { cards } = useOrderEdits();
  const changes = useChanges();
  if (props.record) return <OrderChangeCard {...props} />;
  return (
    <PermissionGate actions={[permissionsFor(props.action, props.params)]} settled={Boolean(cards[props.id])} goTo={changes?.goTo}>
      <OrderChangeCard {...props} />
    </PermissionGate>
  );
}

/** The same for several changes in order: one blocked action stops the sequence, and otherwise it is confirmed once, whole. */
function OrderSequenceCard(props: SequenceCardData & Drawn) {
  const { cards, valuesOf } = useOrderEdits();
  const changes = useChanges();
  const plans = plansOf(props.steps);
  return (
    <PermissionGate actions={props.steps.map((step) => permissionsFor(step.action, step.params))} steps={drawnSteps(sequenceSteps(plans, valuesOf, "will"))} settled={Boolean(cards[props.id])} goTo={changes?.goTo}>
      <OrderStepsCard {...props} />
    </PermissionGate>
  );
}

/**
 * Makes a change the reader confirmed on a card, the one way every card does: it
 * runs through the same action the selection bar uses, the press is sent as the
 * reader's message, the record of it is staged for the reply, and it lands with
 * the same toast. `unsaid` is for a change made with no press: the card itself is
 * its record, in the reply that is still arriving, so nothing is sent.
 */
export function useConfirmChange() {
  const approvedFor = useApproval();
  const gate = useDemoPermissions();
  const { plan, run, valuesOf, setCard, markConfirmation, markUndo } = useOrderEdits();
  const say = useSay();
  const changes = useChanges();
  const { show: showOrderToast } = useOrderChangeToast();
  return ({ id, action, ids, params, skipped, open }: OrderCardData, { unsaid = false, always = false }: { unsaid?: boolean; /** Pressed as Always allow, which the reader's words then say. */ always?: boolean } = {}) => {
    const now = plan(action, ids, params);
    if (unsaid && !now.ids.length) return setCard(id, { status: "cancelled", moot: true });
    /* Read before the change lands: the readout says what the orders were and what they became. */
    const readout = readoutFor(now, now.ids.map((orderId) => valuesOf(orderId) ?? {}));
    const undo = run(now, "chat", approvedFor(action, params));
    setCard(id, { status: "confirmed", changes: [undo.change], undo, readout, answered: always ? "always" : "once" });
    changes?.showOrders(now.ids);
    if (!unsaid) {
      /* The confirmation is the reader's own message, so the reply answers it, opening with the record. */
      changes?.stageRecord({ id, action, ids, ...(params ? { params } : {}), skipped, ...(open ? { open } : {}) });
      /* The request says this message was confirmed on its card; a typed "yes" never is. */
      markConfirmation({ action, count: now.ids.length, ids: now.ids.slice(0, MAX_CONFIRMED_IDS) });
      /* Always allow is kept for what asked, which an edit that sets a price is not alone in. */
      const asked = permissionsFor(action, params).filter((id) => !gate || !standingApproval(gate.assistant, RIFT_ACTIONS[id]));
      say(`${RIFT_ACTIONS[action].confirm(theseOrders(now.ids.length, action))}${always ? `, and always allow ${namesOf(asked, (one) => RIFT_ACTIONS[one as RiftActionId].label)}` : ""}`);
    }
    /* The toast every change lands with (agent-ready.md rule 5); a host that keeps an activity log words and places it (ChangeLandingContext). Its Undo takes the card's own path. */
    showOrderToast({
      key: id,
      changes: [undo.change],
      source: "chat",
      description: `${readout.summary}.`,
      onShow: () => changes?.showChange(now.ids),
      onUndo: () => {
        const before = now.ids.map((orderId) => valuesOf(orderId) ?? {});
        undo();
        setCard(id, { status: "undone" });
        changes?.stageReadout(undoReadoutFor(before, now.ids.map((orderId) => valuesOf(orderId) ?? {})));
        markUndo({ action, count: now.ids.length });
        say("Undo that change");
      },
    });
  };
}

/**
 * A change the assistant proposed, as the library's ActionCard, carrying the
 * readout of what it will do over Confirm, planned against the page as it is
 * now, so a change made in between is counted. Confirming runs it through the
 * same action the selection bar uses, sends the reader's confirmation as their
 * message, and stages the record for the reply it gets: this card keeps its
 * facts and its foot reads Confirmed, and the reply opens with the same card as the readout of what was
 * done (`record`), a lead card standing under the thinking line, so nothing
 * moves it while the model works out its sentence. Undo is the record's, and waits for that sentence,
 * which describes the change it would reverse. Undo follows the same recipe as Confirm: the change is
 * reversed on the page, the press is sent as the reader's message, marked so the route knows it is
 * made, and the reply says so under its own status line.
 */
function OrderChangeCard({ id, action, ids, params, skipped, atOnce = false, record: asRecord = false, open, draw: Card = ActionCard }: OrderCardData & { record?: boolean } & Drawn) {
  const { plan, valuesOf, cards, setCard, markUndo } = useOrderEdits();
  const { streaming } = useChatWidget();
  const say = useSay();
  const make = useConfirmChange();
  const allowCard = useAllowCard();
  /* Made as it arrives, the card is the record: what changed, and Undo. */
  const record = asRecord || atOnce;
  useMadeAtOnce(id, atOnce && !cards[id], () => make({ id, action, ids, params, skipped }, { unsaid: true }));
  const changes = useChanges();
  const toActivity = React.useContext(ToActivityContext);
  const { withdraw: withdrawOrderToast } = useOrderChangeToast();
  const state = cards[id] as (typeof cards)[string] | undefined;
  const definition = RIFT_ACTIONS[action];
  const title = planTitle({ action, ids, params }, ids.map((one) => valuesOf(one) ?? {}));
  const status = state?.status === "cancelled" ? "dismissed" : (state?.status ?? "proposed");
  /* A change still to confirm holds its reply's status line on "Waiting for approval". */
  useTurnAwaiting(status === "proposed" && !atOnce, id);
  const proposed = status === "proposed" ? plan(action, ids, params) : null;
  const preview = proposed ? readoutFor(proposed, proposed.ids.map((orderId) => valuesOf(orderId) ?? {}), "will") : null;
  const confirmed = state?.status === "confirmed" ? state : null;
  /* What the change will do, then what it did: a confirmed card keeps its readout, so no card in the thread is left with a title alone. */
  const facts = preview ? factsOf(preview) : confirmed ? factsOf(confirmed.readout) : undefined;

  /* Confirmed off the reader's screen, the change never moves them: the card's own foot offers the way to what changed. A record has one only when it was staged with it, since the card confirmed above it has its own. */
  const goTo =
    open && confirmed && changes?.openPage ? (
      <CardAction
        variant="primary"
        label={`Go to ${open.title}`}
        says={`Take me to ${open.title}`}
        press={() => changes.goTo(open, () => (isOrderAction(action) ? changes.openPage?.(open.path, (table) => applyToTable(table, nextView(table.view, onlyOrders(ids)))) : changes.showChange(ids)))}
      />
    ) : undefined;

  return (
    <>
    <Card
      title={title}
      /* What the change does, in the action's own words: the bar's confirm says the same. What it leaves alone is a fact. */
      detail={definition.effect?.(ids.length)}
      facts={facts}
      actions={
        <>
          {goTo}
          {record && confirmed ? <ActivityAction change={confirmed.changes[0]} /> : null}
        </>
      }
      {...allowCard({
        yes: definition.confirm(whichRecords({ action, ids, params }, ids.map((one) => valuesOf(one) ?? {}))),
        waiting: status === "proposed",
        detail: definition.effect?.(ids.length),
        action: permissionsFor(action, params),
        answered: confirmed?.answered,
        onAlways: () => make({ id, action, ids, params, skipped }, { always: true }),
      })}
      /* Made as its card arrived, nothing was asked. */
      {...(atOnce ? { confirmedLabel: "Done" } : {})}
      icon={definition.icon}
      tone={definition.destructive ? "destructive" : "default"}
      status={status}
      /* The record's words: what it did when the readout is kept, the title otherwise; the foot says Confirmed. */
      receipt={record && confirmed ? confirmed.readout.summary : title}
      onConfirm={() => make({ id, action, ids, params, skipped })}
      onDismiss={() => {
        setCard(id, { status: "cancelled" });
        /* The way out is an action too, so it is the reader's message and gets its reply, marked so the model knows the card is already put away. */
        markUndo({ action, count: ids.length, dismissed: true });
        say(`No, leave ${theseOrders(ids.length, action)} as ${ids.length === 1 ? "it is" : "they are"}`);
      }}
      onUndo={
        record && confirmed && !streaming && (toActivity?.undoable(confirmed.changes[0]) ?? true)
          ? () => {
              /* Read either side of the undo: the reply opens with what the orders were and what they are again. */
              const before = ids.map((orderId) => valuesOf(orderId) ?? {});
              confirmed.undo();
              setCard(id, { status: "undone" });
              /* Undone here, its toast offers no second way back. */
              withdrawOrderToast(id);
              changes?.stageReadout(undoReadoutFor(before, ids.map((orderId) => valuesOf(orderId) ?? {})));
              /* Undo takes Confirm's path: the press is the reader's own message, marked on the request it
                 sends, and the reply answers it under its own status line. */
              markUndo({ action, count: ids.length });
              say("Undo that change");
            }
          : undefined
      }
    />
    </>
  );
}

export type SequenceCardData = { id: string; /** As a single change's (OrderCardData). */ atOnce?: boolean; steps: { action: RiftActionId; ids: string[]; params?: ParamValues; skipped: ActionPlan["skipped"] }[]; open?: OpenTarget };

/* The plans as they were proposed. */
const plansOf = (steps: SequenceCardData["steps"]) => steps.map((step) => ({ action: step.action, ids: step.ids, skipped: step.skipped, ...(step.params ? { params: step.params } : {}) }) as ActionPlan);

const drawnSteps = (steps: readonly ActionStepReadout[] | undefined) => steps?.map((step) => ({ title: step.title, facts: step.facts.map(([label, value]) => ({ label, value })) }));

/* The records a sequence touches, as the page has them now. */
const recordsOf = (steps: SequenceCardData["steps"], valuesOf: ReturnType<typeof useOrderEdits>["valuesOf"]) =>
  [...new Set(steps.flatMap((step) => step.ids))].flatMap((id) => {
    const values = valuesOf(id);
    return values ? [{ id, values }] : [];
  });

/** Makes a sequence the reader confirmed on a card, as `useConfirmChange` does one change. `unsaid`: made as the card arrived, so the card is the record and there is no press to say. */
export function useConfirmSequence() {
  const approvedFor = useApproval();
  const { valuesOf, run, setCard, markConfirmation, markUndo } = useOrderEdits();
  const say = useSay();
  const changes = useChanges();
  const { show: showOrderToast } = useOrderChangeToast();
  return ({ id, steps }: SequenceCardData, { unsaid = false, always = false }: { unsaid?: boolean; always?: boolean } = {}) => {
    const now = planOrderSequence(steps, recordsOf(steps, valuesOf)).filter((plan) => plan.ids.length);
    if (!now.length) return;
    /* Read before the changes land: each step says what its records were and what they became. */
    const readout: ActionReadout = {
      title: `${now.length} ${now.length === 1 ? "change" : "changes"} made`,
      summary: `${now.length} ${now.length === 1 ? "change" : "changes"} made`,
      facts: [],
      steps: sequenceSteps(now, valuesOf, "did"),
    };
    /* Several records in one sentence, so each is named. */
    const words = now.map((plan, index) => {
      const yes = RIFT_ACTIONS[plan.action].confirm(whichRecords(plan, plan.ids.map((one) => valuesOf(one) ?? {})));
      return index === 0 ? yes : yes.replace(/^Yes, /, "");
    });
    const group = newChangeId();
    const undos = now.map((plan) => run(plan, "chat", approvedFor(plan.action, plan.params), group));
    setCard(id, { status: "confirmed", changes: undos.map((undo) => undo.change), undo: () => [...undos].reverse().forEach((undo) => undo()), readout, answered: always ? "always" : "once" });
    changes?.showOrders([...new Set(now.flatMap((plan) => plan.ids))]);
    if (!unsaid) {
      changes?.stageReadout(readout);
      const mark = confirmSequence<RiftActionId>({ steps: now });
      if (mark) markConfirmation(mark);
      say(`${words.join(", then ")}${always ? ", and always allow them" : ""}`);
    }
    /* The same toast as every order change: Show, then Undo, by the card's own Undo path. */
    const touched = [...new Set(now.flatMap((plan) => plan.ids))];
    showOrderToast({
      key: id,
      changes: [group],
      source: "chat",
      description: `${now.map((plan) => `${countOf(plan.action, plan.ids.length)} ${RIFT_ACTIONS[plan.action].done}`).join(", then ")}.`,
      onShow: () => changes?.showChange(touched),
      onUndo: () => {
        [...undos].reverse().forEach((undo) => undo());
        setCard(id, { status: "undone" });
        markUndo({ action: steps[0].action, count: new Set(steps.flatMap((step) => step.ids)).size });
        say("Undo those changes");
      },
    });
  };
}

/**
 * Several changes in order, proposed on one card and confirmed once: the action
 * cycle of OrderChangeCard over a sequence. Each step is planned again at
 * Confirm over the orders as the steps before it leave them (planOrderSequence),
 * runs through the same action the bar uses, and the whole sequence is one
 * confirmation (confirmSequence) and one Undo, which takes the steps back in
 * reverse.
 */
function OrderStepsCard({ id, steps, open, atOnce = false, draw: Card = ActionCard }: SequenceCardData & Drawn) {
  const { valuesOf, cards, setCard, markUndo } = useOrderEdits();
  const { streaming } = useChatWidget();
  const say = useSay();
  const allowCard = useAllowCard();
  const toActivity = React.useContext(ToActivityContext);
  const changes = useChanges();
  const { withdraw: withdrawOrderToast } = useOrderChangeToast();
  const state = cards[id] as (typeof cards)[string] | undefined;
  const status = state?.status === "cancelled" ? "dismissed" : (state?.status ?? "proposed");
  useTurnAwaiting(status === "proposed" && !atOnce, id);
  const confirmed = state?.status === "confirmed" ? state : null;
  /* Planned as the page stands now, so a change made in between is counted; the proposal's own plan once it is settled. */
  const plans = status === "proposed" ? planOrderSequence(steps, recordsOf(steps, valuesOf)) : plansOf(steps);
  const title = plans.map((plan) => `${RIFT_ACTIONS[plan.action].label}: ${countOf(plan.action, plan.ids.length)}`).join(", then ");
  /* Steps on more than one kind of record have no one word for them all. */
  const mixed = new Set(steps.map((step) => recordWord(step.action, 1))).size > 1;
  const destructive = plans.some((plan) => RIFT_ACTIONS[plan.action].destructive);
  const all = [...new Set(steps.flatMap((step) => step.ids))];
  /* A step with nothing left to change was not made. */
  const made = confirmed?.readout.steps?.length ?? steps.length;

  const make = useConfirmSequence();
  const makeAll = (how?: { unsaid?: boolean; always?: boolean }) => make({ id, steps, open, atOnce }, how);
  useMadeAtOnce(id, atOnce && !cards[id], () => makeAll({ unsaid: true }));

  return (
    <>
      <Card
        title={title}
        receipt={confirmed?.readout.title}
        /* A thread from before the steps were stacked holds them as facts. */
        facts={confirmed ? factsOf(confirmed.readout) : undefined}
        steps={drawnSteps(status === "proposed" ? sequenceSteps(plans, valuesOf, "will") : confirmed?.readout.steps)}
        actions={
          <>
          {open && confirmed && changes?.openPage ? (
            <CardAction variant="primary" label={`Go to ${open.title}`} says={`Take me to ${open.title}`} press={() => changes.goTo(open, () => changes.openPage?.(open.path, (table) => applyToTable(table, nextView(table.view, onlyOrders(all)))))} />
          ) : null}
          {confirmed ? <ActivityAction change={confirmed.changes[0]} /> : null}
          </>
        }
        icon="playlist_play"
        {...allowCard({ yes: `Yes, make these ${plans.length} changes`, waiting: status === "proposed", action: steps.flatMap((step) => permissionsFor(step.action, step.params)), answered: confirmed?.answered, onAlways: () => makeAll({ always: true }) })}
        undoLabel={made === 1 ? "Undo" : made === 2 ? "Undo both" : "Undo all"}
        {...(atOnce ? { confirmedLabel: "Done" } : {})}
        tone={destructive ? "destructive" : "default"}
        status={status}
        onConfirm={() => makeAll()}
        onDismiss={() => {
          setCard(id, { status: "cancelled" });
          markUndo({ action: steps[0].action, count: all.length, dismissed: true });
          say(mixed ? "No, leave everything as it is" : `No, leave ${theseOrders(all.length, steps[0].action)} as ${all.length === 1 ? "it is" : "they are"}`);
        }}
        onUndo={
          confirmed && !streaming && (toActivity?.undoable(confirmed.changes[0]) ?? true)
            ? () => {
                confirmed.undo();
                setCard(id, { status: "undone" });
                withdrawOrderToast(id);
                markUndo({ action: steps[0].action, count: all.length });
                say("Undo those changes");
              }
            : undefined
        }
      />
    </>
  );
}

/** Cards the chat draws, by kind, each given the data the route or the page sent. */
export type ChatRenderers = Record<string, (data: unknown) => React.ReactNode>;

/**
 * What a demo's own card reaches of the chat around it: staging the record its
 * reply opens with, and taking the reader to a page. Null outside the chat.
 */
export function useChatChanges() {
  const changes = useChanges();
  return changes ? { stageCard: changes.stageCard, openPage: changes.openPage, goTo: changes.goTo } : null;
}

/* The charts load with the first one drawn: a chat that draws none never pays for them. */
const deferredChart = deferComponent<{ spec: ChartSpec }>(() => import("@/components/demos/ChatChart").then((module) => module.default));

/**
 * A chart the assistant drew (draw_chart): the chart itself, in the chat's own
 * card for a picture, and the way to the rows it counts. The spec carries every
 * figure, so nothing here works one out.
 */
function ChartCard({ spec, open, shown }: { spec: ChartSpec; open?: OpenTarget; shown?: boolean }) {
  const changes = useChanges();
  return (
    <MessageCard
      media={
        <React.Suspense fallback={<Skeleton variant="rectangular" height={CHART_WAIT_HEIGHT} />}>
          <deferredChart.Component spec={spec} />
        </React.Suspense>
      }
      actions={
        shown && changes ? (
          <CardAction
            iconLeft="table_view"
            label={`Show ${spec.rows.noun}`}
            says={`Show me the ${spec.rows.noun} behind that chart`}
            press={async () => {
              /* The table is behind the chat: make room for what was asked to be shown. */
              changes.clear();
              const { went, receipt } = changes.showRows(spec.rows, open);
              if (went && open) await arrivedAt(open.path);
              return { did: `The ${open?.title ?? "page's"} table shows the ${spec.rows.noun} behind the chart now, and it is on their screen.`, card: receipt };
            }}
          />
        ) : undefined
      }
    />
  );
}
/* The room the chart will take, header and plot, so the reply does not jump when it is drawn. */
const CHART_WAIT_HEIGHT = "340px";

/* A change's card in the thread, by its id, so the way back to it from the Activity page finds it. */
const inThread = (data: unknown, card: React.ReactNode) => (
  <div data-change-card={(data as { id: string }).id}>
    {card}
  </div>
);

const RENDERERS: ChatRenderers = {
  chart: (data: unknown) => <ChartCard {...(data as React.ComponentProps<typeof ChartCard>)} />,
  "table-view": (data: unknown) => {
    const { id, before, open, from, change, summary } = data as { id: string; before: TableView | null; open?: OpenTarget; from?: OpenTarget; change?: TableChange; summary?: string };
    return <TableReceipt id={id} before={before} open={open} from={from} change={change} summary={summary} />;
  },
  control: (data: unknown) => <ControlReceipt {...(data as React.ComponentProps<typeof ControlReceipt>)} />,
  "open-page": (data: unknown) => <PageReceipt {...(data as OpenTarget & { from?: OpenTarget })} />,
  "order-action": (data: unknown) => inThread(data, <ProposedChange kind="order-action" data={data} />),
  "order-sequence": (data: unknown) => inThread(data, <ProposedChange kind="order-sequence" data={data} />),
  "order-record": (data: unknown) => inThread(data, <OrderActionCard {...(data as OrderCardData)} record />),
  "action-readout": (data: unknown) => <ReadoutBlock readout={data as ActionReadout} />,
};

/** The controls Rift AI set in a conversation, oldest first, with whether each was undone, for the context it reads next. */
function createControlLog() {
  let entries: { key: string; label: string; change: string; undone: boolean }[] = [];
  return {
    push: (entry: { key: string; label: string; change: string }) => {
      entries = [...entries, { ...entry, undone: false }];
    },
    markUndone: (key: string) => {
      entries = entries.map((entry) => (entry.key === key ? { ...entry, undone: true } : entry));
    },
    recent: (count: number) => entries.slice(-count).map(({ label, change, undone }) => ({ label, change, undone })),
  };
}

function ChatWithToasts({ bridge, tables, storeCode, assistant, demo, pageTitle, openPage = null, showChange, context, renderers, children }: { bridge: BridgeRef; tables?: OtherTables; storeCode?: () => string | null; assistant?: MerchantAssistantName; demo?: string; pageTitle?: () => string; openPage?: OpenPage | null; showChange?: (ids: string[]) => boolean | void; context?: (said: readonly string[]) => Record<string, unknown>; renderers?: ChatRenderers; children: React.ReactNode }) {
  const allRenderers = React.useMemo(() => ({ ...RENDERERS, ...renderers }), [renderers]);
  /* A table by its id: the orders table, or one of the app's others. */
  const tableFor = React.useCallback((id: string) => (id === "orders" ? bridge.current : (tables?.get(id) ?? null)), [bridge, tables]);
  /* Which table each change in the thread was made on, for its Undo. */
  const tableOfChange = React.useRef(new Map<string, string>());
  const { getFocus, getAlso } = useChatFocus();
  /* What is on the reader's screen when a message goes: the parts that report themselves (engine/context.tsx). */
  const readOnScreen = useAppContextReader();
  /* The before of a change applied on another page, kept once that page has drawn the table. */
  const befores = React.useRef(new Map<string, TableView>());
  const { getEdits, getLog, getEvents, valuesOf, undoChange, takeConfirmation, takeUndo } = useOrderEdits();
  /* The latest changes and undos, each named in words, so "undo the price change" can be matched to the one it means. */
  const loggedChanges = React.useCallback(() => {
    const events = getEvents();
    return getLog().slice(-MAX_LOGGED).map((entry) => {
      const made = events.find((event) => event.kind === "change" && event.id === entry.id);
      return made?.kind === "change" ? { ...entry, ...(made.group ? { group: made.group } : {}), title: planTitle(made, made.ids.map((id) => valuesOf(id) ?? {})) } : entry;
    });
  }, [getEvents, getLog, valuesOf]);
  /* A change taken back by the words of the chat: undone as its card's own Undo does it, and answered with the same readout. */
  const undoById = React.useCallback(
    (id: string): ActionReadout | null => {
      /* One change, or every one made together on a card, by its group. */
      const records = [...new Set(getEvents().flatMap((event) => (event.kind === "change" && (event.id === id || event.group === id) ? event.ids : [])))];
      if (!records.length) return null;
      const read = () => records.map((record) => valuesOf(record) ?? {});
      const before = read();
      undoChange(id, "chat");
      return undoReadoutFor(before, read());
    },
    [getEvents, valuesOf, undoChange],
  );
  const { toast, dismiss } = useToast();
  const [undone, setUndone] = React.useState<ReadonlySet<string>>(new Set());
  /* Any control on screen, set by its registration with the same toast and Undo an agent's gets (controlChange.tsx). */
  const controlChange = useControlChange();
  /* The controls changed in this conversation, oldest first, so the assistant knows a value it reads now is one it set (and one undone). */
  const controlLog = React.useMemo(() => createControlLog(), []);
  const undoControl = React.useCallback(
    (key: string, control: string, before: string) => {
      controlChange.undo(control, before, key);
      setUndone((current) => new Set(current).add(key));
      controlLog.markUndone(key);
    },
    [controlChange, controlLog],
  );
  const lastToast = React.useRef<string | null>(null);
  const tableCoveredRef = React.useRef(false);
  const stagedRecord = React.useRef<OrderCardData | null>(null);
  const stagedReadout = React.useRef<ActionReadout | null>(null);
  const stagedCard = React.useRef<{ kind: string; data: unknown } | null>(null);
  /* What a card's press just did, told with the message it sends (cardPress.tsx). */
  const press = React.useMemo(() => createPressSlot(), []);
  const stagePress = React.useCallback(
    (done: Pressed) => {
      press.put(done.did);
      stagedCard.current = done.card ?? null;
    },
    [press],
  );
  /* The message going now, when an agent sent it (lib/demos/agentMessage.ts): the request says so, and the reply goes back to the agent. */
  const agentMessage = React.useMemo(() => createAgentMessageSlot(), []);

  const undo = React.useCallback(
    (id: string, before: TableView, open?: OpenTarget) => {
      const tableId = tableOfChange.current.get(id) ?? "orders";
      const table = tableFor(tableId);
      /* Off its page, the undo takes the reader back to the table it changes, as the change did. */
      if (!table) {
        if (!open || !openPage) return;
      } else applyToTable(table, before);
      setUndone((current) => new Set(current).add(id));
      if (lastToast.current) dismiss(lastToast.current);
      lastToast.current = null;
      return table ? undefined : openPage?.(open!.path, (drawn) => applyToTable(drawn, before), tableId);
    },
    [tableFor, dismiss, openPage],
  );

  const transport = React.useMemo<ChatTransport>(() => {
    /* The reader's messages in the request going now, for the host's part of its context. */
    const said: string[] = [];
    const inner = createFetchTransport("/api/merchant-chat", {
      getContext: () => {
        /* The table's setup when the page has one; the rest (the focus, the edits, the changes, who the
           assistant is and the page) always, so a page without a table (the Rift demo's Dashboard) still has it. */
        const view = bridge.current?.view;
        const focus = getFocus();
        /* What else a panel beside the page shows, by its title. */
        const openItem = [focus, ...getAlso()].find((entry) => entry?.kind === "item");
        const also = getAlso().map(focusForRequest).filter((entry) => entry !== undefined);
        const host = context?.(said);
        /* A record pointed at from a sent chip, whose panel has since closed, is still the one meant. */
        const record = host?.record ?? (focus?.kind === "record" ? { kind: { orders: "order", customers: "customer", products: "product", storefronts: "storefront", accounts: "account" }[focus.page], id: focus.id } : undefined);
        return JSON.stringify({ ...(view ?? {}), columnWidths: undefined, tables: tables ? Object.fromEntries(tables.drawn().map(([id, table]) => [id, setupOf(table.view)])) : undefined, focus: focusForRequest(focus), ...(also.length ? { also } : {}), edits: getEdits(), changes: loggedChanges(), confirmation: takeConfirmation(), undo: takeUndo(), pressed: press.take() ?? undefined, store: storeCode?.() ?? undefined, assistant, demo, page: pageTitle?.(), onScreen: readOnScreen?.(), controls: controlChange.list().map(({ id, label, accepts, value, settable }) => ({ id, label, accepts, value, settable })), controlChanges: controlLog.recent(MAX_LOGGED), agentMessage: agentMessage.get() ?? undefined, ...(openItem?.kind === "item" ? { openItem: openItem.name } : {}), ...host, ...(record ? { record } : {}) });
      },
    });
    return async function* merchantTransport(messages, signal) {
      /* Only the newest message can be the agent's, and only with the words the page was handed. */
      const latest = messages.at(-1);
      said.splice(0, said.length, ...messages.flatMap((message) => (message.role === "user" ? [message.content] : [])));
      const fromAgent = latest?.role === "user" ? takeAgentMessage(latest.content) : null;
      agentMessage.set(fromAgent);
      /* A confirmation's reply opens with the change's record, worked out on the page, as a lead card under the model's thinking line. */
      const record = stagedRecord.current;
      stagedRecord.current = null;
      if (record) yield { type: "card", card: { kind: "order-record", data: record, lead: true } };
      /* An undo's reply opens the same way, with the readout of what went back. */
      const readout = stagedReadout.current;
      stagedReadout.current = null;
      if (readout) yield { type: "card", card: { kind: "action-readout", data: readout, lead: true } };
      const staged = stagedCard.current;
      stagedCard.current = null;
      if (staged) yield { type: "card", card: { ...staged, lead: true } };
      let change: { id: string; before: TableView } | null = null;
      let landed = Promise.resolve();
      let words = "";
      try {
        for await (const event of inner(messages, signal)) {
          /* A table change names its table; one that names none is for the orders table. */
          const tableId = (event.type === "card" && event.card.kind === "table-view" ? (event.card.data as { table?: string } | null)?.table : undefined) ?? "orders";
          const table = tableFor(tableId);
          if (event.type === "delta") words += event.text;
          const open = event.type === "card" ? (event.card.data as { open?: OpenTarget } | null)?.open : undefined;
          if (event.type === "card" && event.card.kind === "table-view" && !table && open && openPage) {
            /* The table is on another page: the reader asked to see it, so they are taken there, and the change lands once it is drawn. */
            const asked = viewChange(event.card.data);
            const id = `table-change-${Date.now()}-${Math.random()}`;
            tableOfChange.current.set(id, tableId);
            /* The page the reader was on, read before the move, so the receipt can say where from and offer the way back. */
            const from: OpenTarget | undefined = pageTitle && window.location.pathname !== open.path ? { title: pageTitle(), path: window.location.pathname } : undefined;
            openPage(
              open.path,
              (drawn) => {
                befores.current.set(id, drawn.view);
                applyToTable(drawn, nextView(drawn.view, asked));
              },
              tableId,
            );
            yield { type: "card", card: { kind: "table-view", data: { id, before: null, open, from, change: asked } } };
          } else if (event.type === "card" && event.card.kind === "control") {
            /* Set through the control's own registration: the receipt says from and to, and the toast matches the reader's own pick. */
            const { control, value } = (event.card.data ?? {}) as { control: string; value: string };
            const id = `control-${Date.now()}-${Math.random()}`;
            const result = controlChange.apply(control, value, { key: id });
            if (result.ok) controlLog.push({ key: id, label: result.control.label, change: controlFact(result).value });
            yield {
              type: "card",
              card: {
                kind: "control",
                data: result.ok
                  ? { id, control, label: result.control.label, fact: controlFact(result), before: result.before, undoable: !result.confirm && isSetting(result.control.values) && result.before !== value }
                  : { id, control, label: "", problem: result.problem },
              },
            };
          } else if (event.type === "card" && (event.card.data as { sets?: unknown } | null)?.sets) {
            /* A demo's own card that also sets a control, such as a report it opens: set as any other, then drawn as its kind, which is the receipt. */
            const { control, value } = (event.card.data as { sets: { control: string; value: string } }).sets;
            const key = `control-${Date.now()}-${Math.random()}`;
            const result = controlChange.apply(control, value, { key, quiet: true });
            if (result.ok) controlLog.push({ key, label: result.control.label, change: controlFact(result).value });
            yield event;
          } else if (event.type === "card" && event.card.kind === "undo-change") {
            const readout = undoById((event.card.data as { change: string }).change);
            if (readout) yield { type: "card", card: { kind: "action-readout", data: readout } };
          } else if (event.type === "card" && event.card.kind === "open-page" && openPage) {
            const to = event.card.data as OpenTarget;
            /* The page the reader was on, read before the move, so the receipt can say where from and offer the way back. */
            const from: OpenTarget | undefined = pageTitle && window.location.pathname !== to.path ? { title: pageTitle(), path: window.location.pathname } : undefined;
            openPage(to.path);
            yield { type: "card", card: { ...event.card, data: { ...to, from } } };
          } else if (event.type === "card" && event.card.kind === "table-view" && table) {
            const before = table.view;
            const id = `table-change-${Date.now()}-${Math.random()}`;
            tableOfChange.current.set(id, tableId);
            /* Several in one reply share one toast, whose Undo goes back to the start of the reply. */
            change = change ? { id, before: change.before } : { id, before };
            const asked = viewChange(event.card.data);
            applyToTable(table, nextView(before, asked));
            landed = new Promise((resolve) => setTimeout(resolve, MOTION_TABLE_COMMAND_SKELETON_MS));
            yield { type: "card", card: { kind: "table-view", data: { id, before, change: asked } } };
          } else {
            yield event;
          }
        }
      } finally {
        agentMessage.set(null);
        /* The agent reads the reply from the store, on the message it sent; a reply the store cannot take leaves the page as it is. */
        const code = fromAgent ? storeCode?.() : null;
        if (fromAgent && code && words.trim() && !signal.aborted) {
          void fetch("/api/demos/store", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "reply", code, id: fromAgent.id, text: words }) }).catch(() => {});
        }
        flashRows(namedOrders(words));
        if (change) {
          /* In Describe's order: the skeleton, the new rows, then the toast. */
          const { id, before } = change;
          const description = words.trim() || "Table updated";
          void landed.then(() => {
            if (tableCoveredRef.current) return;
            if (lastToast.current) dismiss(lastToast.current);
            lastToast.current = toast({
              variant: "positive",
              description,
              duration: MOTION_ACTION_DISMISS_MS,
              action: <Button variant="secondary" tone="neutral" /* density: compact by design, an action on a chat card */ size="compact" iconLeft="undo" label="Undo" onClick={() => undo(id, before)} />,
            });
          });
        }
      }
    };
  }, [bridge, tables, tableFor, getFocus, getAlso, getEdits, loggedChanges, undoById, takeConfirmation, takeUndo, press, toast, dismiss, undo, storeCode, assistant, demo, pageTitle, readOnScreen, openPage, controlChange, controlLog, context, agentMessage]);

  const whereNow = React.useCallback((): OpenTarget => ({ title: pageTitle?.() ?? "the page", path: window.location.pathname }), [pageTitle]);
  const changes = React.useMemo(
    () => ({
      reportCovered: (covered: boolean) => {
        tableCoveredRef.current = covered;
      },
      undone,
      undo,
      stageRecord: (data: OrderCardData) => {
        stagedRecord.current = data;
      },
      stageReadout: (readout: ActionReadout) => {
        stagedReadout.current = readout;
      },
      stageCard: (card: { kind: string; data: unknown }) => {
        stagedCard.current = card;
      },
      showOrders: (ids: string[]) => {
        /* Off the table's page this changes nothing: a data change never moves the reader, and its card links instead. */
        const orders = ids.filter((id) => !kindOfId(id));
        if (!bridge.current || !orders.length) return;
        applyToTable(bridge.current, nextView(bridge.current.view, onlyOrders(orders)));
      },
      /* The app's own way to the orders (the demo opens the Orders page first); on one page, the table here. */
      showChange: (ids: string[]) => {
        if (showChange) return showChange(ids);
        if (bridge.current) showOrdersIn(bridge.current, ids);
      },
      showRows: ({ table: tableId, filters, search }: ChartSpec["rows"], open?: OpenTarget) => {
        const change: TableChange = { ...NO_TABLE_CHANGE, filters, search, grouping: [] };
        const id = `table-change-${Date.now()}-${Math.random()}`;
        tableOfChange.current.set(id, tableId);
        const table = tableFor(tableId);
        if (table) {
          const before = table.view;
          applyToTable(table, nextView(before, change));
          /* Already showing them, nothing moved, so there is nothing to show or undo. */
          return viewChangeFacts(before, change).length ? { went: false, receipt: { kind: "table-view", data: { id, before, change } } } : { went: false };
        }
        if (!open || !openPage) return { went: false };
        const from = whereNow();
        const went = openPage(
          open.path,
          (drawn) => {
            befores.current.set(id, drawn.view);
            applyToTable(drawn, nextView(drawn.view, change));
          },
          tableId,
        );
        return { went: went === true, receipt: { kind: "table-view", data: { id, before: null, open, from, change } } };
      },
      openPage,
      whereNow,
      beforeOf: (id: string) => befores.current.get(id),
      undoControl,
    }),
    [undone, undo, bridge, tableFor, openPage, showChange, undoControl, whereNow],
  );

  return (
    <ChangesContext.Provider value={changes}>
      <ChatProvider transport={transport} renderers={allRenderers} followups={false} feedback={false} placements={APP_SHELL_CHAT_PLACEMENTS}>
        <CardPresses stage={stagePress}>{children}</CardPresses>
      </ChatProvider>
    </ChangesContext.Provider>
  );
}

/**
 * `storeCode`, on the Rift demo, reads the code of the demo store the page is
 * paired with (lib/demos/client.tsx); each request carries it, and the route reads
 * the orders' changes from that store. The template has none. `openPage`, also
 * the demo's, takes the reader to another of its pages: a "show" asked for off
 * the table's page goes there, and an off-screen change's card links to it.
 * `tables`, also the demo's, are its tables besides Orders: a change the route
 * names one of them for lands there, and each request carries their setups.
 * Inside, the parts on screen report themselves (engine/context.tsx), and each
 * request carries their ids, so the route knows what is in front of the reader.
 */
export function MerchantChatProvider({ bridge, tables, storeCode, assistant, demo, pageTitle, openPage, showChange, context, renderers, follow, tickedRows, children }: { bridge: BridgeRef; tables?: OtherTables; /** How this host names what the reader points at (chatFocus.tsx); the orders' own by default. */ follow?: React.ComponentProps<typeof ChatFocusProvider>["follow"]; /** Whether ticked rows are the focus. */ tickedRows?: boolean; storeCode?: () => string | null; assistant?: MerchantAssistantName; /** The demo the chat speaks in, by its registry id; the route reads its catalogue, tables and pages from it. */ demo?: string; pageTitle?: () => string; openPage?: OpenPage; showChange?: (ids: string[]) => void; /** More of the page's state for each request, laid over the rest: a demo whose records are not orders sends its own log and its card's marks here. Given the reader's messages so far, the one going now last. */ context?: (said: readonly string[]) => Record<string, unknown>; /** A demo's own cards, by kind, beside the ones every demo shares. */ renderers?: ChatRenderers; children: React.ReactNode }) {
  return (
    <AppContextProvider>
      <ChatFocusProvider bridge={bridge} tables={tables} follow={follow} tickedRows={tickedRows}>
        <ToastProvider position="bottom-right">
          <ChatWithToasts bridge={bridge} tables={tables} storeCode={storeCode} assistant={assistant} demo={demo} pageTitle={pageTitle} openPage={openPage} showChange={showChange} context={context} renderers={renderers}>{children}</ChatWithToasts>
        </ToastProvider>
      </ChatFocusProvider>
    </AppContextProvider>
  );
}

/** What every composer over this chat shares, the panel's and one a page seats itself (the Rift demo's Dashboard): the welcome's look and words, and the models. */
export const MERCHANT_WELCOME = {
  /* The site chat's welcome (SiteChat/welcome.ts): the mark over a centred
     column, the greeting as the title, one short line. */
  tagline: (greeting: string) => greeting,
  description: "What do you want to know about your orders?",
  placeholder: "Ask anything",
  models: MERCHANT_CHAT_MODELS,
  defaultModel: MERCHANT_DEFAULT_MODEL,
  contextClearLabel: "Back to the whole page",
};

/** The composer's context note, from the focus: what the next message is about, and the chip it is sent with. Names the page while nothing is focused. */
export function useMerchantChatContext(pageTitle?: string) {
  const { focus, setFocus, pageView } = useChatFocus();
  const { label, note, icon } = focusLabel(focus, pageView, pageTitle);
  return {
    label,
    note,
    icon,
    onClear: focus ? () => setFocus(null) : undefined,
    sent: focus ? () => <SentFocusChip focus={focus} /> : (false as const),
  };
}

/**
 * The widget's props, worked out from the focus: its welcome, the starters (written
 * for the focus by a model while the welcome screen shows, the page's pool
 * otherwise) and the composer's context note, which names the page (`pageTitle`,
 * "Sales" by default) while nothing is focused. The template and the Rift demo hand
 * these to the library's ChatLauncher, which sets the responsive props itself.
 * `poolKey` names the pool being drawn from, so a host with a pool per page (the
 * Rift demo) draws a different mix on each, and the welcome re-reveals on a move.
 * `records` names a demo whose records are not orders, so the chips about a highlight say so.
 * The model picker offers MERCHANT_CHAT_MODELS, the same allowlist the route serves.
 */
export function useMerchantChatWidgetProps(starters: Starter[], pageTitle?: string, brand?: { title: MerchantAssistantName; logo: React.ReactNode }, poolKey = "merchant-sales", records?: { demo: string; orders: boolean }) {
  const { starterSeed, open, turns } = useChatWidget();
  const { focus } = useChatFocus();
  const context = useMerchantChatContext(pageTitle);
  const generated = useFocusStarters(focus, open && turns.length === 0, records);
  const shownStarters = generated.starters ?? pickStarters(starters, starterSeed, poolKey);
  return {
    title: brand?.title ?? "Larkspur AI",
    /* The mark is the AI icon the page's Ask AI actions wear; the starters are a numbered list. */
    welcomeAlign: "center" as const,
    welcomeLogo: brand?.logo ?? <Icon name="auto_awesome" size="1200" tone="inherit" />,
    showGreeting: false,
    tagline: MERCHANT_WELCOME.tagline,
    welcomeDescription: MERCHANT_WELCOME.description,
    startersLayout: "list" as const,
    startersNumbered: true,
    placeholder: MERCHANT_WELCOME.placeholder,
    models: MERCHANT_WELCOME.models,
    defaultModel: MERCHANT_WELCOME.defaultModel,
    starters: shownStarters,
    startersKey: generated.key ? `${poolKey}-${generated.key}` : `${poolKey}-${starterSeed}`,
    startersPending: generated.pending,
    context,
    contextClearLabel: MERCHANT_WELCOME.contextClearLabel,
    disclaimer: "Answers may be wrong. Fictional orders only.",
  };
}

