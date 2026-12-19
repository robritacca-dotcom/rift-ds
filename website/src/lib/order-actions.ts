/**
 * The changes a reader can make to the merchant sales orders, defined once for
 * the selection bar and the assistant alike, so "mark these fulfilled" in the
 * chat and the bar's button do the same thing to the same orders. Each action
 * says which orders it applies to, why it skips the rest, and what it writes.
 *
 * Nothing here stores anything. The ledger is seeded and shared, so a change is
 * an edit layered over it for the page visit (`OrderEdits`, keyed by order id),
 * which the page draws and every chat request carries; the server checks the
 * edits it is sent (`sanitiseEdits`) the way it checks the focus, and reads the
 * ledger through them. A reload starts the demo over.
 */

import { planAction as planChatAction, planSequence, skippedText, type ActionPlan as ChatActionPlan } from "rift-ds/chat/actions";
import { defineAppAction, type AppActionRow } from "@/lib/demos/engine/actions";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { replayRecords } from "@/lib/demos/engine/records";

/** The fields an action may write, and only these. */
export type OrderEdit = { status?: string; payment?: string; shippedOn?: string; refund?: number };
export type OrderEdits = Record<string, OrderEdit>;

type Values = Record<string, unknown>;

export type OrderActionId = "fulfil" | "cancel" | "refund";

/** An order action: an app action row (lib/demos/engine/actions.ts, over the library's), over an order's values, writing an OrderEdit. */
export type OrderAction = AppActionRow<Values, OrderEdit> & { id: OrderActionId };

const NOT_YET_SHIPPED = new Set(["Placed", "Picking"]);

export const ORDER_ACTIONS: Record<OrderActionId, OrderAction> = {
  fulfil: defineAppAction<Values, OrderEdit>({
    id: "fulfil",
    description: "Marks orders that are Placed or Picking as Shipped, with today as the ship date. Skips cancelled orders and ones already shipped.",
    label: "Mark fulfilled",
    done: "marked fulfilled",
    confirm: (these) => `Yes, mark ${these} fulfilled`,
    verb: "Mark fulfilled",
    effect: (count) => (count === 1 ? "It moves to Shipped today." : "They move to Shipped today."),
    icon: "local_shipping",
    entity: "orders",
    needs: { orders: "write" },
    consequence: "major",
    risk: "safe",
    undo: "revert",
    skip: (values) =>
      values.status === "Cancelled" ? "cancelled" : NOT_YET_SHIPPED.has(String(values.status)) ? null : "already shipped",
    apply: () => ({ status: "Shipped", shippedOn: LEDGER_TODAY }),
  }) as OrderAction,
  cancel: defineAppAction<Values, OrderEdit>({
    id: "cancel",
    description: "Cancels orders that are Placed or Picking. A paid order is also refunded for its full amount. Skips orders already cancelled or shipped.",
    label: "Cancel orders",
    done: "cancelled",
    confirm: (these) => `Yes, cancel ${these}`,
    verb: "Cancel",
    effect: (count) => (count === 1 ? "If it was paid, it is refunded." : "Any that were paid are refunded."),
    icon: "cancel",
    entity: "orders",
    needs: { orders: "write" },
    consequence: "major",
    risk: "destructive",
    undo: "revert",
    skip: (values) =>
      values.status === "Cancelled" ? "already cancelled" : NOT_YET_SHIPPED.has(String(values.status)) ? null : "already shipped",
    apply: (values) => ({ status: "Cancelled", ...(values.payment === "Paid" ? { payment: "Refunded", refund: Number(values.netRevenue) || 0 } : {}) }),
  }) as OrderAction,
  refund: defineAppAction<Values, OrderEdit>({
    id: "refund",
    description: "Marks a paid order's payment as Refunded, for the order's full net revenue. Leaves the status as it is. Skips orders not paid or already refunded.",
    label: "Refund",
    done: "refunded",
    confirm: (these) => `Yes, refund ${these}`,
    verb: "Refund",
    effect: (count) => (count === 1 ? "Its payment is marked refunded, for the order's full amount." : "Each payment is marked refunded, for the order's full amount."),
    icon: "undo",
    entity: "orders",
    needs: { orders: "write" },
    consequence: "major",
    risk: "destructive",
    undo: "revert",
    skip: (values) => (values.payment === "Refunded" ? "already refunded" : values.payment === "Paid" ? null : "not paid"),
    apply: (values) => ({ payment: "Refunded", refund: Number(values.netRevenue) || 0 }),
  }) as OrderAction,
};

export const ORDER_ACTION_IDS = Object.keys(ORDER_ACTIONS) as OrderActionId[];

/** An order's values with its edit laid over them. */
export const withEdit = <V extends Values>(values: V, edit: OrderEdit | undefined): V => (edit ? ({ ...values, ...edit } as V) : values);

/** The library's dry run (rift-ds/chat/actions), keyed by an order action's id. */
export type ActionPlan = Omit<ChatActionPlan, "action"> & { action: OrderActionId };

/** What an action would do to some orders: the ones it changes, and how many it skips for each reason. Changes nothing. */
export const planAction = (action: OrderActionId, orders: { id: string; values: Values }[]): ActionPlan =>
  planChatAction(ORDER_ACTIONS[action], orders) as ActionPlan;

/** One step of a sequence of order changes: an action and the orders it is meant for. */
export type OrderSequenceStep = { action: OrderActionId; ids: string[] };

/**
 * What a sequence of changes would do, step by step, each planned over the orders
 * as the steps before it would leave them (the library's planSequence). Changes nothing.
 */
export const planOrderSequence = (steps: OrderSequenceStep[], orders: { id: string; values: Values }[]): ActionPlan[] =>
  planSequence(steps.map((step) => ({ action: ORDER_ACTIONS[step.action], ids: step.ids })), orders).steps as ActionPlan[];

/** The edits a plan makes, over the edits already made. */
export function editsFor(plan: ActionPlan, valuesOf: (id: string) => Values | undefined, current: OrderEdits): OrderEdits {
  const next: OrderEdits = {};
  for (const id of plan.ids) {
    const values = valuesOf(id);
    if (values) next[id] = { ...current[id], ...ORDER_ACTIONS[plan.action].apply(values) };
  }
  return next;
}

/** A change made to the edits: what it wrote to each order it touched, and what each held before (null for an order it was the first to change). */
export interface AppliedChange {
  edits: OrderEdits;
  written: OrderEdits;
  before: Record<string, OrderEdit | null>;
}

/**
 * Makes a planned change to the edits, without touching them: the new edits, and
 * what the change wrote and found, which is all its undo needs. Pure, so the page
 * (components/templates/MerchantSales/orderEdits.tsx) and a server-held store
 * (lib/demos) make a change, and undo it, the same way.
 */
export function applyChange(plan: ActionPlan, valuesOf: (id: string) => Values | undefined, current: OrderEdits): AppliedChange {
  const written = editsFor(plan, (id) => withEdit(valuesOf(id) ?? {}, current[id]), current);
  const before: Record<string, OrderEdit | null> = {};
  for (const id of Object.keys(written)) before[id] = current[id] ?? null;
  return { edits: { ...current, ...written }, written, before };
}

/**
 * Undoes a change: puts back the orders it touched that still hold what it wrote.
 * One a later change has changed again belongs to that change now, so undoing this
 * one leaves it be, rather than quietly reverting the later change too. Returns the
 * new edits and the ids it put back.
 */
export function revertChange(current: OrderEdits, change: Pick<AppliedChange, "written" | "before">): { edits: OrderEdits; restored: string[] } {
  const edits = { ...current };
  const restored: string[] = [];
  for (const [id, wrote] of Object.entries(change.written)) {
    if (JSON.stringify(edits[id]) !== JSON.stringify(wrote)) continue;
    const was = change.before[id];
    if (was) edits[id] = was;
    else delete edits[id];
    restored.push(id);
  }
  return { edits, restored };
}

/** One entry in a held change log: a change (an action over orders) or the undo of one, in the order they were made. */
export type ChangeEvent =
  | { kind: "change"; id: string; action: OrderActionId; ids: string[]; source: ChangeLogEntry["source"]; client?: string; at: number; /** How an assistant's or an agent's change was let through. */ approved?: "once" | "always"; /** The sequence it was a step of: its steps are undone together. */ group?: string }
  | { kind: "undo"; id: string; change: string; source: ChangeLogEntry["source"]; client?: string; at: number };

/**
 * The edits a log of changes and undos leaves, made again in order from the seeded
 * values: the demo engine's replay (lib/demos/engine/records.ts) over one entity,
 * the orders, each change writing what its action writes and each undo putting
 * back what the change still owns, so the result is the one the page saw. A store
 * keeps only the log (ids, never values), and the page and the server both rebuild
 * from it. Also returns the log as the chat reads it, and what each standing
 * change wrote, for an undo's readout.
 */
export function replayChanges(events: ChangeEvent[], valuesOf: (id: string) => Values | undefined): { edits: OrderEdits; log: ChangeLogEntry[]; applied: Map<string, AppliedChange> } {
  const { state, log, applied } = replayRecords(events, {
    entities: ["orders"],
    valuesOf: (_entity, id) => valuesOf(id),
    apply: (action, values) => ORDER_ACTIONS[action as OrderActionId].apply(values),
  });
  const edits = (state.edits.orders ?? {}) as OrderEdits;
  const changes = new Map<string, AppliedChange>();
  for (const [id, change] of applied) if (change.kind === "change") changes.set(id, { edits, written: change.written as OrderEdits, before: change.before as Record<string, OrderEdit | null> });
  return { edits, log: log.map(({ id, action, count, source, client, undone }) => ({ id, action: action as OrderActionId, count, source, ...(client ? { client } : {}), ...(undone ? { undone } : {}) })), applied: changes };
}

/** "this order" or "these 23 orders", for a confirmation in the reader's words. */
export const theseOrders = (count: number) => (count === 1 ? "this order" : `these ${count.toLocaleString("en-US")} orders`);

/* The skipped orders in words: the library's, so the bar, the card and the route all say it one way. */
export { skippedText };

const STATUSES = new Set(["Placed", "Picking", "Shipped", "Delivered", "Delayed", "Returned", "Cancelled"]);
const PAYMENTS = new Set(["Paid", "Pending", "Overdue", "Refunded", "Failed"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_EDITS = 20_000;

/** The edits as the browser sent them, kept only where the order is real and each field holds a value an action could write. */
export function sanitiseEdits(value: unknown, isOrder: (id: string) => boolean): OrderEdits {
  if (typeof value !== "object" || value === null) return {};
  const clean: OrderEdits = {};
  for (const [id, edit] of Object.entries(value as Record<string, unknown>).slice(0, MAX_EDITS)) {
    if (!isOrder(id) || typeof edit !== "object" || edit === null) continue;
    const { status, payment, shippedOn, refund } = edit as Record<string, unknown>;
    const kept: OrderEdit = {
      ...(typeof status === "string" && STATUSES.has(status) ? { status } : {}),
      ...(typeof payment === "string" && PAYMENTS.has(payment) ? { payment } : {}),
      ...(typeof shippedOn === "string" && DATE.test(shippedOn) ? { shippedOn } : {}),
      ...(typeof refund === "number" && Number.isFinite(refund) && refund >= 0 ? { refund } : {}),
    };
    if (Object.keys(kept).length) clean[id] = kept;
  }
  return clean;
}

/** What a change will do or did, read from the orders as they are before it: a proposal's facts (`will`) and its confirmed record's (`did`). */
export interface ActionReadout {
  title: string;
  facts: [label: string, value: string][];
}

const money = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* "Placed 40 · Picking 29": the most common values first. */
function tally(values: Values[], key: string, limit = 3) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(String(value[key]), (counts.get(String(value[key])) ?? 0) + 1);
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  const shown = sorted.slice(0, limit).map(([name, count]) => `${name} ${count.toLocaleString("en-US")}`);
  return sorted.length > limit ? `${shown.join(" · ")} · ${sorted.length - limit} more` : shown.join(" · ");
}

/** `will` words the facts for a proposal not yet confirmed, `did` for the record of one that was. */
export function readoutFor(plan: ActionPlan, before: Values[], tense: "will" | "did" = "did"): ActionReadout {
  const action = ORDER_ACTIONS[plan.action];
  const after = before.map((values) => withEdit(values, action.apply(values)));
  const count = plan.ids.length;
  const refunded = after.reduce((total, values, index) => total + (Number(values.refund) || 0) - (Number(before[index].refund) || 0), 0);
  const refundedOrders = after.filter((values, index) => values.payment === "Refunded" && before[index].payment !== "Refunded").length;
  const statusChanged = after.some((values, index) => values.status !== before[index].status);
  /* A payment moved to anything but Refunded (which the refund fact says) is its own fact, so an action over payment shows what it does. */
  const paymentChanged = after.some((values, index) => values.payment !== before[index].payment && values.payment !== "Refunded");
  const skipped = skippedText(plan.skipped);
  return {
    title: `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} ${action.done}`,
    facts: [
      ...(statusChanged ? ([["Status", `${tally(before, "status")} → ${tally(after, "status")}`]] as [string, string][]) : []),
      ...(paymentChanged ? ([["Payment", `${tally(before, "payment")} → ${tally(after, "payment")}`]] as [string, string][]) : []),
      ...(refundedOrders ? ([[tense === "did" ? "Refunded" : "Refund", `${money(refunded)} across ${refundedOrders.toLocaleString("en-US")} ${refundedOrders === 1 ? "order" : "orders"}`]] as [string, string][]) : []),
      ["Order value", money(before.reduce((total, values) => total + (Number(values.netRevenue) || 0), 0))],
      ["Categories", tally(before, "category")],
      ["Customers", new Set(before.map((values) => values.customer)).size.toLocaleString("en-US")],
      ...(skipped ? ([["Left alone", skipped]] as [string, string][]) : []),
    ],
  };
}

/** The record of an undo: the same orders, from what the change left them as (`before`) back to what they are now (`after`). */
export function undoReadoutFor(before: Values[], after: Values[]): ActionReadout {
  const count = before.length;
  const reversed = before.reduce((total, values, index) => total + (Number(values.refund) || 0) - (Number(after[index].refund) || 0), 0);
  const reversedOrders = before.filter((values, index) => values.payment === "Refunded" && after[index].payment !== "Refunded").length;
  const statusChanged = after.some((values, index) => values.status !== before[index].status);
  return {
    title: `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} restored`,
    facts: [
      ...(statusChanged ? ([["Status", `${tally(before, "status")} → ${tally(after, "status")}`]] as [string, string][]) : []),
      ...(reversedOrders ? ([["Refund reversed", `${money(reversed)} across ${reversedOrders.toLocaleString("en-US")} ${reversedOrders === 1 ? "order" : "orders"}`]] as [string, string][]) : []),
      ["Order value", money(after.reduce((total, values) => total + (Number(values.netRevenue) || 0), 0))],
      ["Categories", tally(after, "category")],
      ["Customers", new Set(after.map((values) => values.customer)).size.toLocaleString("en-US")],
    ],
  };
}

/** One entry in the visit's change log, which every chat request carries so the assistant knows what has already been done. */
export interface ChangeLogEntry {
  /** The change's id, where it has one: the page gives each change one, and its undo names it. */
  id?: string;
  action: OrderActionId;
  count: number;
  /** Where it was made: the selection bar, a card the chat proposed, or an agent over MCP. */
  source: "bar" | "chat" | "mcp";
  /** The MCP client that made it, as it named itself ("Claude"), for a change from an agent. */
  client?: string;
  undone?: boolean;
}
