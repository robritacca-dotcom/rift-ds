"use client";

/**
 * The Rift demo's live assistant: the package's provider and widget over
 * /api/merchant-chat, which is the engine's handler given the Shop's server.
 * The engine draws every card for a record read, a change, an undo in words,
 * a chart, a page opened and a control set, and this file registers none of
 * them. What is here is the page's half of the Shop's own business: its
 * context (which of its parts are on screen, the focus as the Shop counts
 * it), the two cards its own presses open a reply with, and the way a change
 * made on the page from a card (a report saved, a request answered on
 * Activity) is said as the reader's message with the change's id, so the reply
 * is told what the press did from the store.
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
  DEFAULT_APP_CHANGE_COPY,
  DOCK_QUERY,
  OPEN_PAGE_ACTION,
  SET_CONTROL_ACTION,
  controlReceipts,
  isSitePath,
  PageOpenedCard,
  createFetchTransport,
  useChatWidget,
  useTurnAwaiting,
  pickStarters,
  type ChatTransport,
  type Starter,
} from "rift-ds/chat";
import { ActionCard, type ActionCardProps } from "rift-ds/components/ActionCard/ActionCard";
import { ActionReadout as ActionReadoutCard } from "rift-ds/components/ActionReadout/ActionReadout";
import { ToastProvider } from "rift-ds/components/Toast/Toast";
import { MOTION_TABLE_COMMAND_SKELETON_MS } from "rift-ds/tokens/motion";
import { chartRenderers } from "rift-ds/chat/charts";
import { nextView, type TableChange } from "@/lib/demos/engine/table-change";
import type { DataTableHandle, DataTableView as TableView } from "rift-ds/components/DataTable/DataTable";
import { ChatFocusProvider, SentFocusChip, flashRows, focusForEngine, focusForRequest, focusLabel, useFocusStarters, namedOrders, useChatFocus } from "./chatFocus";
import { newChangeId, useOrderEdits } from "./orderEdits";
import type { ParamValues } from "@/lib/demos/engine/params";
import { RIFT_ACTIONS, countOf, isOrderAction, planOrderSequence, permissionsFor, planTitle, whichRecords, readoutFor, recordWord, sequenceSteps, theseOrders, undoReadoutFor, type ActionPlan, type ActionReadout, type ActionStepReadout, type RiftActionId } from "@/lib/order-actions";
import { kindOfId } from "@/lib/demos/rift-catalogue";
import { PermissionGate, useAllowCard, useDemoPermissions, useMadeAtOnce } from "@/components/demos/permissionGate";
import { namesOf, standingApproval } from "@/lib/demos/engine/permissions";
import { CardAction, CardPresses, arrivedAt, createPressSlot, useSay, type Pressed } from "./cardPress";
import { ToActivityContext } from "./toActivity";
import { showOrdersIn, useOrderChangeToast } from "./orderToast";
import { AppContextProvider, useAppContextReader } from "@/lib/demos/engine/context";
import { controlFact, useControlChange } from "./controlChange";
import { createAgentMessageSlot, takeAgentMessage } from "@/lib/demos/agentMessage";
import { MERCHANT_CHAT_MODELS, MERCHANT_DEFAULT_MODEL } from "@/lib/chat-model";

/** Where a change lives when it is off the reader's screen: the page the route named, from the app's manifest. */
type OpenTarget = { title: string; path: string };

/**
 * Takes the reader to a page of the app and, once its orders table is there, runs
 * something on it: the demo's pages each draw different parts.
 */
/** Takes the reader to a page, then runs this on the named table once drawn: the orders table unless `table` names another. Answers true when the page in front changes, and not when a record opens beside it. */
export type OpenPage = (path: string, run?: (table: TableBridge) => void, table?: string) => boolean | void;

/**
 * The app's other tables besides the orders table (the Rift demo's Customers and
 * Products, lib/demos/tables.ts), by id: `get` a drawn one, and `drawn` lists them
 * for the request's context. A table change naming one lands on it, as on Orders.
 */
export type OtherTables = { get: (id: string) => TableBridge | null; drawn: () => [string, TableBridge][] };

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

/* The latest controls set in a conversation that the chat is told about. */
const MAX_LOGGED = 10;

/** What the chat needs of the table: set by OrdersTable's bridge while it is mounted. */
/* The orders table as the chat steers it: DataTable's public handle, the reach a consumer's own assistant gets. */
export type TableBridge = DataTableHandle;
type BridgeRef = React.RefObject<TableBridge | null>;


/* A change is undone from its receipt or its toast, so the two share the record. */
const ChangesContext = React.createContext<{
  /** Stages the readout an undo's reply opens with. */
  stageReadout: (readout: ActionReadout) => void;
  /** Stages any card a reply opens with, as a lead card under its status line: an app's own record of a change it confirmed or undid. */
  stageCard: (card: { kind: string; data: unknown }) => void;
  /** Turns the table to these orders alone, so a change shows its result rather than a filter it emptied. */
  showOrders: (ids: string[]) => void;
  /** A toast's Show: these orders on the Orders table, filtered and pulsed, taking the reader there where the app has pages. */
  showChange: (ids: string[]) => boolean | void;
  /** The page in front. */
  whereNow: () => OpenTarget;
  /** Takes the reader to a page, then runs this on its table; null where the app has one page. */
  openPage: OpenPage | null;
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
 * than over its composer, as the site's stylesheet does for its own.
 */
export function useToastsClearOfPanel() {
  const { open, view } = useChatWidget();
  const docked = useDocked();
  const clear = open && docked && view !== "full";
  React.useEffect(() => {
    if (!clear) return;
    const root = document.documentElement.style;
    root.setProperty("--ds-toast-inset-right", "calc(var(--layout-chat-width) + var(--layout-shell-inset) * 2)");
    return () => {
      root.removeProperty("--ds-toast-inset-right");
    };
  }, [clear]);
}

/** The assistant took the reader to a page: the engine's one-row receipt (ActionCard, compact, in the chat's own words), with the way back to the page they left at its end. */
function PageReceipt({ title, path, from }: OpenTarget & { from?: OpenTarget }) {
  const changes = useChanges();
  const back = from ?? null;
  const words = DEFAULT_APP_CHANGE_COPY;
  return (
    <PageOpenedCard
      title={title}
      path={path}
      back={
        changes?.openPage &&
        (back ? (
          <CardAction variant="tertiary" iconLeft="arrow_back" label={words.back(back.title)} says={words.sayBack(back.title)} press={() => changes.goTo(back)} />
        ) : (
          <CardAction iconLeft="arrow_forward" label={`Open ${title}`} says={`Open ${title}`} press={() => changes.goTo({ title, path })} />
        ))
      }
    />
  );
}

/** A readout card from a thread written before the proposal carried its own facts. */
const ReadoutBlock = ({ readout }: { readout: ActionReadout }) => (
  <ActionReadoutCard title={readout.title} facts={readout.facts.map(([label, value]) => ({ label, value }))} steps={drawnSteps(readout.steps)} />
);

const factsOf = (readout: ActionReadout) => readout.facts.map(([label, value]) => ({ label, value }));

/** What draws a change's card: the library's ActionCard, or a host's own layout of the same props. */
type Drawn = { draw?: React.ComponentType<ActionCardProps> };

export type OrderCardData = ActionPlan & { id: string; /** The reader always allows this action: the card makes the change as it arrives, then shows what changed. Decided as the card is sent, so a setting changed later never makes a change that was waiting. */ atOnce?: boolean; /** Where its foot offers to take the reader once it is made. */ open?: OpenTarget };

/** How a change on Rift AI's card was let through, where the page keeps permissions. */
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

/** An order change Rift AI proposes, behind what the reader blocked. */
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
  const { plan, run, valuesOf, setCard } = useOrderEdits();
  const say = useSay();
  const changes = useChanges();
  const { show: showOrderToast } = useOrderChangeToast();
  return ({ id, action, ids, params }: OrderCardData, { unsaid = false, always = false }: { unsaid?: boolean; /** Pressed as Always allow, which the reader's words then say. */ always?: boolean } = {}) => {
    const now = plan(action, ids, params);
    if (unsaid && !now.ids.length) return setCard(id, { status: "cancelled", moot: true });
    /* Read before the change lands: the readout says what the orders were and what they became. */
    const readout = readoutFor(now, now.ids.map((orderId) => valuesOf(orderId) ?? {}));
    const undo = run(now, "chat", approvedFor(action, params));
    setCard(id, { status: "confirmed", changes: [undo.change], undo, readout, answered: always ? "always" : "once" });
    changes?.showOrders(now.ids);
    if (!unsaid) {
      /* Always allow is kept for what asked, which an edit that sets a price is not alone in. */
      const asked = permissionsFor(action, params).filter((id) => !gate || !standingApproval(gate.assistant, RIFT_ACTIONS[id]));
      /* The confirmation is the reader's own message, sent with the change it made by its id on the server: the reply is told what the press did from the store, and opens with the engine's record of it. A typed "yes" carries none. */
      say(`${RIFT_ACTIONS[action].confirm(theseOrders(now.ids.length, action))}${always ? `, and always allow ${namesOf(asked, (one) => RIFT_ACTIONS[one as RiftActionId].label)}` : ""}`, { change: undo.change });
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
        say("Undo that change", { change: undo.change });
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
  const { plan, valuesOf, cards, setCard } = useOrderEdits();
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
        iconLeft="arrow_forward"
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
        /* The way out is an action too, so it is the reader's message and gets its reply. */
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
              /* Undo takes Confirm's path: the press is the reader's own message, sent with the change it took back, and the reply answers it under its own status line. */
              say("Undo that change", { change: confirmed.changes[0] });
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
  const { valuesOf, run, setCard } = useOrderEdits();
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
      say(`${words.join(", then ")}${always ? ", and always allow them" : ""}`, { change: undos[0].change });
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
        say("Undo those changes", { change: undos[0].change });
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
  const { valuesOf, cards, setCard } = useOrderEdits();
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
            <CardAction variant="primary" iconLeft="arrow_forward" label={`Go to ${open.title}`} says={`Take me to ${open.title}`} press={() => changes.goTo(open, () => changes.openPage?.(open.path, (table) => applyToTable(table, nextView(table.view, onlyOrders(all)))))} />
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
          say(mixed ? "No, leave everything as it is" : `No, leave ${theseOrders(all.length, steps[0].action)} as ${all.length === 1 ? "it is" : "they are"}`);
        }}
        onUndo={
          confirmed && !streaming && (toActivity?.undoable(confirmed.changes[0]) ?? true)
            ? () => {
                confirmed.undo();
                setCard(id, { status: "undone" });
                withdrawOrderToast(id);
                say("Undo those changes", { change: confirmed.changes[0] });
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

/* The cards the Shop's own presses open a reply with. Every card for a record read, a change, an undo in words, a chart, a page opened or a control set is the engine's, drawn with nothing registered here; its charts are drawn once the host passes the engine's own renderers (rift-ds/chat/charts). */
const RENDERERS: ChatRenderers = {
  "open-page": (data: unknown) => <PageReceipt {...(data as OpenTarget & { from?: OpenTarget })} />,
  "action-readout": (data: unknown) => <ReadoutBlock readout={data as ActionReadout} />,
};

/** The controls Rift AI set in a conversation, oldest first, for the context it reads next. */
function createControlLog() {
  let entries: { key: string; label: string; change: string; undone: boolean }[] = [];
  return {
    push: (entry: { key: string; label: string; change: string }) => {
      entries = [...entries, { ...entry, undone: false }];
    },
    recent: (count: number) => entries.slice(-count).map(({ label, change, undone }) => ({ label, change, undone })),
  };
}

function ChatWithToasts({ bridge, storeCode, demo, pageTitle, openPage = null, showChange, context, renderers, children }: { bridge: BridgeRef; storeCode?: () => string | null; demo?: string; pageTitle?: () => string; openPage?: OpenPage | null; showChange?: (ids: string[]) => boolean | void; context?: (said: readonly string[]) => Record<string, unknown>; renderers?: ChatRenderers; children: React.ReactNode }) {
  const allRenderers = React.useMemo(() => ({ ...chartRenderers, ...RENDERERS, ...renderers }), [renderers]);
  const { getFocus, getAlso } = useChatFocus();
  /* What is on the reader's screen when a message goes: the parts that report themselves (engine/context.tsx). */
  const readOnScreen = useAppContextReader();
  const { getEdits, settled } = useOrderEdits();
  /* Any control on screen, set by its registration with the same toast and Undo an agent's gets (controlChange.tsx). */
  const controlChange = useControlChange();
  /* The controls changed in this conversation, oldest first, so the assistant knows a value it reads now is one it set (and one undone). */
  const controlLog = React.useMemo(() => createControlLog(), []);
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

  const transport = React.useMemo<ChatTransport>(() => {
    /* The reader's messages in the request going now, for the host's part of its context. */
    const said: string[] = [];
    const inner = createFetchTransport("/api/merchant-chat", {
      /* The controls on screen, in the engine's own field, for its use_control and use_controls. */
      getControls: () => controlChange.list().map(({ id, label, does, accepts, value, settable, values }) => ({ id, label, does, accepts, value, settable, values })),
      /* What the reader points at, in the engine's own field: the rows they ticked or the record they have open, by id, so a change to "these" is aimed from the store (propose_change's `pointed`). */
      getFocus: () => focusForEngine(getFocus(), getAlso(), getEdits()),
      getContext: () => {
        /* What the Shop's own parts say of the page: the focus as the Shop counts it, the parts on screen, and the page. A table's view is its controls, which go in the engine's field above. The edits are sent for a visitor the server has not met, which takes them up once (lib/demos/shop/adopt.ts); for one it knows they are its own already. */
        const focus = getFocus();
        /* What else a panel beside the page shows, by its title. */
        const openItem = [focus, ...getAlso()].find((entry) => entry?.kind === "item");
        const also = getAlso().map(focusForRequest).filter((entry) => entry !== undefined);
        const host = context?.(said);
        /* A record pointed at from a sent chip, whose panel has since closed, is still the one meant. */
        const record = host?.record ?? (focus?.kind === "record" ? { kind: { orders: "order", customers: "customer", products: "product", storefronts: "storefront", accounts: "account" }[focus.page], id: focus.id } : undefined);
        return JSON.stringify({ focus: focusForRequest(focus), ...(also.length ? { also } : {}), edits: getEdits(), pressed: press.take() ?? undefined, store: storeCode?.() ?? undefined, demo, page: pageTitle?.(), onScreen: readOnScreen?.(), controls: controlChange.list().map(({ id, label, accepts, value, settable }) => ({ id, label, accepts, value, settable })), controlChanges: controlLog.recent(MAX_LOGGED), agentMessage: agentMessage.get() ?? undefined, ...(openItem?.kind === "item" ? { openItem: openItem.name } : {}), ...host, ...(record ? { record } : {}) });
      },
    });
    return async function* merchantTransport(messages, signal) {
      /* The chat reads the reader's records from the store their changes go to, so a change still on its way is waited for. */
      await settled();
      /* Only the newest message can be the agent's, and only with the words the page was handed. */
      const latest = messages.at(-1);
      said.splice(0, said.length, ...messages.flatMap((message) => (message.role === "user" ? [message.content] : [])));
      const fromAgent = latest?.role === "user" ? takeAgentMessage(latest.content) : null;
      agentMessage.set(fromAgent);
      /* An undo's reply opens with the readout of what went back, worked out on the page, as a lead card under the model's thinking line. A change made opens with the engine's own record of it. */
      const readout = stagedReadout.current;
      stagedReadout.current = null;
      if (readout) yield { type: "card", card: { kind: "action-readout", data: readout, lead: true } };
      const staged = stagedCard.current;
      stagedCard.current = null;
      if (staged) yield { type: "card", card: { ...staged, lead: true } };
      let words = "";
      try {
        for await (const event of inner(messages, signal)) {
          if (event.type === "delta") words += event.text;
          if (event.type === "card" && (event.card.data as { sets?: unknown } | null)?.sets) {
            /* The Shop's own card that also sets a control, a report it opens: set as any other, then drawn as its kind, which is the receipt. */
            const { control, value } = (event.card.data as { sets: { control: string; value: string } }).sets;
            const key = `control-${Date.now()}-${Math.random()}`;
            const result = controlChange.apply(control, value, { key, quiet: true });
            if (result.ok) controlLog.push({ key, label: result.control.label, change: controlFact(result).value });
          }
          yield event;
        }
      } finally {
        agentMessage.set(null);
        /* The agent reads the reply from the store, on the message it sent; a reply the store cannot take leaves the page as it is. */
        const code = fromAgent ? storeCode?.() : null;
        if (fromAgent && code && words.trim() && !signal.aborted) {
          void fetch("/api/demos/store", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "reply", code, id: fromAgent.id, text: words }) }).catch(() => {});
        }
        flashRows(namedOrders(words));
      }
    };
  }, [settled, getFocus, getAlso, getEdits, press, storeCode, demo, pageTitle, readOnScreen, controlChange, controlLog, context, agentMessage]);

  const whereNow = React.useCallback((): OpenTarget => ({ title: pageTitle?.() ?? "the page", path: window.location.pathname }), [pageTitle]);
  const changes = React.useMemo(
    () => ({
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
      openPage,
      whereNow,
    }),
    [bridge, openPage, showChange, whereNow],
  );

  /* What the engine's screen tools ask of the page (rift-ds/chat: open_page, use_control), done the demo's way: a page
     through the host's own router, and a control through its registration with the toast a person's own pick gets.
     The engine draws the receipt of each and its way back, whose press comes here again (`pressed`). */
  const pageActions = React.useMemo<NonNullable<React.ComponentProps<typeof ChatProvider>["pageActions"]>>(
    () => ({
      [OPEN_PAGE_ACTION]: (input) => {
        const path = (input as { path?: unknown } | null)?.path;
        /* A page of this site and nothing else: the path came over the network. */
        if (typeof path === "string" && isSitePath(path)) openPage?.(path);
      },
      [SET_CONTROL_ACTION]: (input, action) => {
        const { control, value } = (input ?? {}) as { control?: unknown; value?: unknown };
        if (typeof control !== "string" || typeof value !== "string") return;
        /* A press on a receipt's Undo sets it back with no toast of its own: the reply says it. */
        const result = action.pressed ? controlChange.undo(control, value) : controlChange.apply(control, value, { key: action.id });
        if (result.ok) controlLog.push({ key: action.id, label: result.control.label, change: controlFact(result).value });
        controlReceipts.set(action.id, result);
      },
    }),
    [openPage, controlChange, controlLog],
  );

  return (
    <ChangesContext.Provider value={changes}>
      <ChatProvider transport={transport} pageActions={pageActions} renderers={allRenderers} followups={false} feedback={false} placements={APP_SHELL_CHAT_PLACEMENTS}>
        <CardPresses stage={stagePress}>{children}</CardPresses>
      </ChatProvider>
    </ChangesContext.Provider>
  );
}

/**
 * `storeCode`, on the Rift demo, reads the code an agent joined the page's Shop
 * by, for a message an agent sent through the chat. `openPage`, also the
 * demo's, takes the reader to another of its pages through its own router.
 * `tables` are its tables besides Orders, whose ticked rows the chat follows.
 * Inside, the parts on screen report themselves (engine/context.tsx), and each
 * request carries their ids, so the route knows what is in front of the reader.
 */
export function MerchantChatProvider({ bridge, tables, storeCode, demo, pageTitle, openPage, showChange, context, renderers, follow, children }: { bridge: BridgeRef; tables?: OtherTables; /** How this host names what the reader points at (chatFocus.tsx); the orders' own by default. */ follow?: React.ComponentProps<typeof ChatFocusProvider>["follow"]; storeCode?: () => string | null; /** The demo the chat speaks in, by its registry id; the route reads its catalogue, tables and pages from it. */ demo?: string; pageTitle?: () => string; openPage?: OpenPage; showChange?: (ids: string[]) => void; /** More of the page's state for each request, laid over the rest: a demo whose records are not orders sends its own log and its card's marks here. Given the reader's messages so far, the one going now last. */ context?: (said: readonly string[]) => Record<string, unknown>; /** A demo's own cards, by kind, beside the ones every demo shares. */ renderers?: ChatRenderers; children: React.ReactNode }) {
  return (
    <AppContextProvider>
      <ChatFocusProvider bridge={bridge} tables={tables} follow={follow}>
        <ToastProvider position="bottom-right">
          <ChatWithToasts bridge={bridge} storeCode={storeCode} demo={demo} pageTitle={pageTitle} openPage={openPage} showChange={showChange} context={context} renderers={renderers}>{children}</ChatWithToasts>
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
 * "Sales" by default) while nothing is focused. The Rift demo hands
 * these to the library's ChatLauncher, which sets the responsive props itself.
 * `poolKey` names the pool being drawn from, so a host with a pool per page (the
 * Rift demo) draws a different mix on each, and the welcome re-reveals on a move.
 * The model picker offers MERCHANT_CHAT_MODELS, the same allowlist the route serves.
 */
export function useMerchantChatWidgetProps(starters: Starter[], pageTitle: string | undefined, brand: { logo: React.ReactNode }, poolKey: string) {
  const { starterSeed, open, turns } = useChatWidget();
  const { focus } = useChatFocus();
  const context = useMerchantChatContext(pageTitle);
  const generated = useFocusStarters(focus, open && turns.length === 0);
  const shownStarters = generated.starters ?? pickStarters(starters, starterSeed, poolKey);
  return {
    title: "Rift AI",
    /* The mark is the AI icon the page's Ask AI actions wear; the starters are a numbered list. */
    welcomeAlign: "center" as const,
    welcomeLogo: brand.logo,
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

