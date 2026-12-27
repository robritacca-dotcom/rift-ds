/**
 * The changes a reader can make to the demo's orders, defined once for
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
import { defineAppAction, type ActionQuestion, type AppActionRow } from "@/lib/demos/engine/actions";
import type { ParamValues } from "@/lib/demos/engine/params";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { replayRecords, takenBack } from "@/lib/demos/engine/records";
import { calledIn, cleanEdit, isMade, isOwn, kindOfId, slugOf, type FlatEdits, type RiftEntity } from "@/lib/demos/rift-catalogue";
import { RECORD_ACTIONS, KIND_WORDS, changeNamed, factsAsked, fieldFacts, isRecordAction, possessive, recordFacts, recordSummary, recordsNamed, type RecordActionId } from "@/lib/demos/rift-record-actions";

/** The fields an order action may write, and only these. The index is a product's, a customer's or a storefront's own fields (lib/demos/rift-catalogue.ts), which the Rift demo keeps in the same map, by an id no order has. */
export type OrderEdit = { status?: string; payment?: string; shippedOn?: string; refund?: number; [field: string]: unknown };
export type OrderEdits = Record<string, OrderEdit>;

type Values = Record<string, unknown>;

export type OrderActionId = "fulfil" | "cancel" | "refund";

/** An order action: an app action row (lib/demos/engine/actions.ts, over the library's), over an order's values, writing an OrderEdit. */
export type OrderAction = AppActionRow<Values, OrderEdit> & { id: OrderActionId; asks: readonly ActionQuestion[] };

/* What an order action needs is which orders, and only ones it would change are worth offering. */
const askWhichOrders = (open: string): readonly ActionQuestion[] => [{ ask: "Which orders?", from: `two to four real sets it applies to, counted first (${open}), in a few words each`, other: true }];

const NOT_YET_SHIPPED = new Set(["Placed", "Picking"]);

export const ORDER_ACTIONS: Record<OrderActionId, OrderAction> = {
  fulfil: defineAppAction<Values, OrderEdit>({
    id: "fulfil",
    asks: askWhichOrders("Placed or Picking"),
    description: "Marks orders that are Placed or Picking as Shipped, with today as the ship date. Skips cancelled orders and ones already shipped.",
    label: "Mark fulfilled",
    done: "marked fulfilled",
    confirm: (these) => `Yes, mark ${these} fulfilled`,
    verb: "Mark fulfilled",
    effect: (count) => (count === 1 ? "It moves to Shipped today." : "They move to Shipped today."),
    icon: "local_shipping",
    entity: "orders",
    needs: { orders: "write" },
    impact: "medium",
    risk: "safe",
    undo: "revert",
    skip: (values) =>
      values.status === "Cancelled" ? "cancelled" : NOT_YET_SHIPPED.has(String(values.status)) ? null : "already shipped",
    apply: () => ({ status: "Shipped", shippedOn: LEDGER_TODAY }),
  }) as OrderAction,
  cancel: defineAppAction<Values, OrderEdit>({
    id: "cancel",
    asks: askWhichOrders("Placed or Picking"),
    description: "Cancels orders that are Placed or Picking. A paid order is also refunded for its full amount. Skips orders already cancelled or shipped.",
    label: "Cancel orders",
    done: "cancelled",
    /* Cancelling refunds what was paid, so blocking refunds blocks this. */
    uses: ["refund"],
    confirm: (these) => `Yes, cancel ${these}`,
    verb: "Cancel",
    effect: (count) => (count === 1 ? "If it was paid, it is refunded." : "Any that were paid are refunded."),
    icon: "cancel",
    entity: "orders",
    needs: { orders: "write" },
    impact: "high",
    risk: "destructive",
    undo: "revert",
    skip: (values) =>
      values.status === "Cancelled" ? "already cancelled" : NOT_YET_SHIPPED.has(String(values.status)) ? null : "already shipped",
    apply: (values) => ({ status: "Cancelled", ...(values.payment === "Paid" ? { payment: "Refunded", refund: Number(values.netRevenue) || 0 } : {}) }),
  }) as OrderAction,
  refund: defineAppAction<Values, OrderEdit>({
    id: "refund",
    asks: askWhichOrders("Payment is Paid"),
    description: "Marks a paid order's payment as Refunded, for the order's full net revenue. Leaves the status as it is. Skips orders not paid or already refunded.",
    label: "Refund",
    done: "refunded",
    confirm: (these) => `Yes, refund ${these}`,
    verb: "Refund",
    effect: (count) => (count === 1 ? "Its payment is marked refunded, for the order's full amount." : "Each payment is marked refunded, for the order's full amount."),
    /* Money going back, never the undo arrow: on a card that also offers Undo, that arrow would read as a change already made. */
    icon: "currency_exchange",
    entity: "orders",
    needs: { orders: "write" },
    impact: "high",
    approveIn: "app",
    risk: "destructive",
    undo: "revert",
    skip: (values) => (values.payment === "Refunded" ? "already refunded" : values.payment === "Paid" ? null : "not paid"),
    apply: (values) => ({ payment: "Refunded", refund: Number(values.netRevenue) || 0 }),
  }) as OrderAction,
};

export const ORDER_ACTION_IDS = Object.keys(ORDER_ACTIONS) as OrderActionId[];

/** Every change the Rift demo can make: an order's, and those on its products, customers and storefronts (lib/demos/rift-record-actions.ts). */
export type RiftActionId = OrderActionId | RecordActionId;
export type RiftAction = AppActionRow<Values, OrderEdit> & { id: RiftActionId };
export const RIFT_ACTIONS: Record<RiftActionId, RiftAction> = { ...ORDER_ACTIONS, ...(RECORD_ACTIONS as unknown as Record<RecordActionId, RiftAction>) };
export const RIFT_ACTION_IDS = Object.keys(RIFT_ACTIONS) as RiftActionId[];
export const isRiftAction = (id: unknown): id is RiftActionId => typeof id === "string" && Object.hasOwn(RIFT_ACTIONS, id);
export const isOrderAction = (id: unknown): id is OrderActionId => typeof id === "string" && Object.hasOwn(ORDER_ACTIONS, id);

/** Every action whose permission a change takes: its own, and any other its params make it (an edit that sets a price is also a price change). */
export const permissionsFor = (action: RiftActionId, params?: ParamValues): RiftActionId[] => [action, ...((RIFT_ACTIONS[action].also?.(params ?? {}) ?? []) as RiftActionId[])];

/** The kind of record an action is on. */
export const entityOf = (action: RiftActionId) => RIFT_ACTIONS[action].entity as RiftEntity;

/** The word for the records an action is on: "order", "products". */
export function recordWord(action: string | undefined, count: number): string {
  const kind = isRecordAction(action) ? RECORD_ACTIONS[action].entity : null;
  const words = kind ? KIND_WORDS[kind] : { one: "order", many: "orders" };
  return count === 1 ? words.one : words.many;
}
/** The same with its count: "1 order", "12 products". */
export const countOf = (action: string | undefined, count: number) => `${count.toLocaleString("en-US")} ${recordWord(action, count)}`;

/* An action with its params given: what it writes, and nothing to do to a record already as they say. */
const withParams = (id: RiftActionId, params?: ParamValues) => {
  const action = RIFT_ACTIONS[id];
  if (!action.params || !params) return action;
  const apply = (values: Values) => action.apply(values, params);
  return {
    ...action,
    apply,
    skip: (values: Values) => action.skip(values) ?? (Object.entries(apply(values)).every(([field, value]) => JSON.stringify(values[field]) === JSON.stringify(value)) ? "already so" : null),
  };
};

/** An order's values with its edit laid over them. */
export const withEdit = <V extends Values>(values: V, edit: OrderEdit | undefined): V => (edit ? ({ ...values, ...edit } as V) : values);

/** The library's dry run (rift-ds/chat/actions), keyed by an order action's id. */
export type ActionPlan = Omit<ChatActionPlan, "action"> & { action: RiftActionId; /** What the action was given beyond its records, validated. */ params?: ParamValues };

/** What an action would do to some orders: the ones it changes, and how many it skips for each reason. Changes nothing. */
export const planAction = (action: RiftActionId, orders: { id: string; values: Values }[], params?: ParamValues): ActionPlan => ({
  ...(planChatAction(withParams(action, params), orders) as ActionPlan),
  ...(params && Object.keys(params).length ? { params } : {}),
});

/** One step of a sequence of order changes: an action and the orders it is meant for. */
export type OrderSequenceStep = { action: RiftActionId; ids: string[]; params?: ParamValues };

/**
 * What a sequence of changes would do, step by step, each planned over the orders
 * as the steps before it would leave them (the library's planSequence). Changes nothing.
 */
export const planOrderSequence = (steps: OrderSequenceStep[], orders: { id: string; values: Values }[]): ActionPlan[] =>
  planSequence(steps.map((step) => ({ action: withParams(step.action, step.params), ids: step.ids })), orders).steps.map((plan, index) => ({ ...plan, ...(steps[index].params ? { params: steps[index].params } : {}) })) as ActionPlan[];

/** What each step of a sequence does to its own records, as the steps before it leave them. */
export function sequenceReadouts(plans: readonly ActionPlan[], valuesOf: (id: string) => Values | undefined, tense: "will" | "did" = "did"): ActionReadout[] {
  const before = sequenceBefore(plans, valuesOf);
  return plans.map((plan, at) => readoutFor(plan, before[at], tense));
}

/** The records each step of a sequence is on, as the steps before it leave them: a customer one step adds is named in the next step's plan about them. */
export function sequenceBefore(plans: readonly ActionPlan[], valuesOf: (id: string) => Values | undefined): Values[][] {
  let edits: OrderEdits = {};
  return plans.map((plan) => {
    const added = isRecordAction(plan.action) && RECORD_ACTIONS[plan.action].entity === "plans" ? calledIn(edits as FlatEdits) : undefined;
    const before = plan.ids.map((id) => {
      const values = withEdit(valuesOf(id) ?? {}, edits[id]);
      return added ? { ...values, called: { ...(values.called as object | undefined), ...added } } : values;
    });
    edits = applyChange(plan, valuesOf, edits).edits;
    return before;
  });
}

/* The most facts one step of a card gives, so a card of several steps stays one to read at a glance. */
const STEP_FACTS = 3;
/** A step in a line, for a sequence's card: what it is on, and for a record each thing it changes, old to new. */
export function stepText(plan: ActionPlan, readout: ActionReadout, before: readonly Values[]): string {
  const left = skippedText(plan.skipped);
  if (!plan.ids.length) return `Changes nothing${left ? `, leaves ${left}` : ""}`;
  const names = isRecordAction(plan.action) ? changeNamed(plan.action, before, plan.params) : countOf(plan.action, plan.ids.length);
  const changed = isRecordAction(plan.action) && !RIFT_ACTIONS[plan.action].destructive ? readout.facts.filter(([label, value]) => label !== "Left alone" && value.includes("→")) : [];
  return `${names}${changed.length ? `: ${changed.slice(0, STEP_FACTS).map(([label, value]) => `${label} ${value}`).join("; ")}${changed.length > STEP_FACTS ? `; and ${changed.length - STEP_FACTS} more` : ""}` : ""}${left ? `, leaves ${left}` : ""}`;
}

/**
 * A sequence as its card stacks it: for each step the change in its own words
 * ("Refund ORD-1019956", then "ORD-1019956 refunded" once made) over the first few
 * things it does and what it leaves alone. The one wording for Rift AI's card and
 * the dialog an agent's request opens.
 */
export function sequenceSteps(plans: readonly ActionPlan[], valuesOf: (id: string) => Values | undefined, tense: "will" | "did"): ActionStepReadout[] {
  const befores = sequenceBefore(plans, valuesOf);
  return plans.map((plan, at) => {
    if (!plan.ids.length) return { title: `${RIFT_ACTIONS[plan.action].label}: nothing to change`, facts: [["Left alone", skippedText(plan.skipped) || "Everything"]] };
    const before = befores[at];
    const { title, facts } = readoutFor(plan, before, tense);
    const words = RIFT_ACTIONS[plan.action].confirm(whichRecords(plan, before)).replace(/^Yes, /, "");
    const isLeft = ([label]: [string, string]) => label === "Left alone";
    return { title: tense === "did" ? (isOrderAction(plan.action) && plan.ids.length === 1 ? `${plan.ids[0]} ${RIFT_ACTIONS[plan.action].done}` : title) : `${words[0].toUpperCase()}${words.slice(1)}`, facts: [...facts.filter((fact) => !isLeft(fact)).slice(0, isRecordAction(plan.action) ? Math.max(STEP_FACTS, factsAsked(plan.action, before, plan.params)) : STEP_FACTS), ...facts.filter(isLeft)] };
  });
}

/** The edits a plan makes, over the edits already made. */
export function editsFor(plan: ActionPlan, valuesOf: (id: string) => Values | undefined, current: OrderEdits): OrderEdits {
  const next: OrderEdits = {};
  for (const id of plan.ids) {
    const values = valuesOf(id);
    if (values) next[id] = { ...current[id], ...RIFT_ACTIONS[plan.action].apply(values, plan.params) };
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
 * (components/demos/orders/orderEdits.tsx) and a server-held store
 * (lib/demos) make a change, and undo it, the same way.
 */
export function applyChange(plan: ActionPlan, valuesOf: (id: string) => Values | undefined, current: OrderEdits): AppliedChange {
  const written = editsFor(plan, (id) => withEdit(valuesOf(id) ?? {}, current[id]), current);
  const before: Record<string, OrderEdit | null> = {};
  for (const id of Object.keys(written)) before[id] = current[id] ?? null;
  return { edits: { ...current, ...written }, written, before };
}

/* An order's fields move together (a refund is a payment and a sum), and a saved report's or a plan's name is written from the rest, so only its place in the list stands alone. Any other record's fields each do. */
const ownField = (id: string, field: string) => {
  const kind = id.startsWith("ORD-") ? undefined : kindOfId(id);
  return isMade(kind) ? field === "listed" : Boolean(kind);
};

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
    const was = takenBack(edits[id], wrote, change.before[id] ?? null, (field) => ownField(id, field));
    if (was === undefined) continue;
    if (was) edits[id] = was as OrderEdit;
    else delete edits[id];
    restored.push(id);
  }
  return { edits, restored };
}

/** One entry in a held change log: a change (an action over orders) or the undo of one, in the order they were made. */
export type ChangeEvent =
  | { kind: "change"; id: string; action: RiftActionId; ids: string[]; /** What the action was given, as validated. */ params?: ParamValues; source: ChangeLogEntry["source"]; client?: string; at: number; /** How an assistant's or an agent's change was let through. */ approved?: "once" | "always"; /** The sequence it was a step of: its steps are undone together. */ group?: string }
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
    ownField,
    valuesOf: (_entity, id) => valuesOf(id),
    apply: (action, values, params) => RIFT_ACTIONS[action as RiftActionId].apply(values, params),
  });
  const edits = (state.edits.orders ?? {}) as OrderEdits;
  const changes = new Map<string, AppliedChange>();
  for (const [id, change] of applied) if (change.kind === "change") changes.set(id, { edits, written: change.written as OrderEdits, before: change.before as Record<string, OrderEdit | null> });
  return { edits, log: log.map(({ id, action, count, source, client, undone }) => ({ id, action: action as RiftActionId, count, source, ...(client ? { client } : {}), ...(undone ? { undone } : {}) })), applied: changes };
}

/** "this order" or "these 23 products", for a confirmation in the reader's words: the records of the action given, orders when none is. */
export const theseOrders = (count: number, action?: string) => (count === 1 ? `this ${recordWord(action, 1)}` : `these ${countOf(action, count)}`);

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
    if (typeof edit !== "object" || edit === null) continue;
    const record = isOrder(id) ? undefined : kindOfId(id);
    if (record) {
      const kept = cleanEdit(record, edit as Values, id);
      if (Object.keys(kept).length) clean[id] = kept;
      continue;
    }
    if (!isOrder(id)) continue;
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
  /** The same change as a sentence that says what, how much and to whom: "Refunded $4,510 across 2 apparel orders". A log's line. */
  summary: string;
  facts: [label: string, value: string][];
  /** Several changes made together, each with its own words and facts, in the order they are made. */
  steps?: ActionStepReadout[];
}

/** One change of several, as its section of the card says it. */
export type ActionStepReadout = { title: string; facts: [label: string, value: string][] };

const money = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/* "Placed 40 · Picking 29": the most common values first. */
function tally(values: Values[], key: string, limit = 3) {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(String(value[key]), (counts.get(String(value[key])) ?? 0) + 1);
  const sorted = [...counts].sort((a, b) => b[1] - a[1]);
  const shown = sorted.slice(0, limit).map(([name, count]) => `${name} ${count.toLocaleString("en-US")}`);
  return sorted.length > limit ? `${shown.join(" · ")} · ${sorted.length - limit} more` : shown.join(" · ");
}

const listed = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/* Which orders: one by what it was for and whose it was, several by what they hold ("6 apparel and grocery orders"). */
function whichOrders(orders: readonly Values[]) {
  if (orders.length === 1) return `${possessive(String(orders[0].customer))} order of ${String(orders[0].product)}`;
  const categories = [...new Set(orders.map((values) => String(values.category).toLowerCase()))];
  return `${orders.length.toLocaleString("en-US")} ${categories.length <= 2 ? `${listed(categories)} ` : ""}orders${categories.length > 2 ? ` across ${categories.length} categories` : ""}`;
}

/** An order change as a sentence, with what it was worth. */
function orderSummary(action: OrderActionId, before: readonly Values[], refunded: number): string {
  const worth = money(before.reduce((total, values) => total + (Number(values.netRevenue) || 0), 0));
  const which = whichOrders(before);
  if (action === "refund") return before.length === 1 ? `Refunded ${money(refunded)} to ${String(before[0].customer)} for ${String(before[0].product)}` : `Refunded ${money(refunded)} across ${which}`;
  if (action === "cancel") return `Cancelled ${which}, worth ${worth}${refunded > 0 ? `, and refunded ${refunded === Number(before[0].netRevenue) && before.length === 1 ? "it" : money(refunded)}` : ""}`;
  return `Shipped ${which}, worth ${worth}`;
}

/** What a change touches, by name where that is one record: "ORD-1019956", "Work boots", "3 orders". */
export function whichRecords(plan: Pick<ActionPlan, "action" | "ids" | "params">, before: readonly Values[]): string {
  if (isRecordAction(plan.action)) return before.length ? changeNamed(plan.action, before, plan.params) : countOf(plan.action, plan.ids.length);
  return plan.ids.length === 1 ? plan.ids[0] : countOf(plan.action, plan.ids.length);
}

/** The change on a card's title: "Refund: 3 orders", or the record itself when there is one: "Edit product: Work boots". */
export function planTitle(plan: Pick<ActionPlan, "action" | "ids" | "params">, before: readonly Values[]): string {
  const which = isRecordAction(plan.action) && before.length ? changeNamed(plan.action, before, plan.params) : countOf(plan.action, plan.ids.length);
  return `${RIFT_ACTIONS[plan.action].label}: ${which}`;
}

/** Past this many, a log's detail counts the rest of the orders. */
const ORDERS_NAMED = 10;
/** Each order a change touched, for the detail behind a log's line: whose, what for and how much. */
export const orderFacts = (orders: readonly Values[]): [string, string][] => [
  ...orders.slice(0, ORDERS_NAMED).map((values): [string, string] => [String(values.orderId), `${String(values.customer)}, ${String(values.product)}, ${money(Number(values.netRevenue) || 0)}`]),
  ...(orders.length > ORDERS_NAMED ? ([["And", `${(orders.length - ORDERS_NAMED).toLocaleString("en-US")} more orders`]] as [string, string][]) : []),
];

/** `will` words the facts for a proposal not yet confirmed, `did` for the record of one that was. */
export function readoutFor(plan: ActionPlan, before: Values[], tense: "will" | "did" = "did"): ActionReadout {
  const action = RIFT_ACTIONS[plan.action];
  const after = before.map((values) => withEdit(values, action.apply(values, plan.params)));
  const count = plan.ids.length;
  if (isRecordAction(plan.action)) {
    const left = skippedText(plan.skipped);
    return {
      title: plan.action === "edit-report" && plan.params?.name && before.length === 1 ? `${String(before[0].name)} renamed` : `${changeNamed(plan.action, before, plan.params)} ${action.done}`,
      summary: recordSummary(plan.action, before, after, plan.params),
      facts: [...recordFacts(plan.action, before, after, plan.params), ...(left ? ([["Left alone", left]] as [string, string][]) : [])],
    };
  }
  const refunded = after.reduce((total, values, index) => total + (Number(values.refund) || 0) - (Number(before[index].refund) || 0), 0);
  const refundedOrders = after.filter((values, index) => values.payment === "Refunded" && before[index].payment !== "Refunded").length;
  const statusChanged = after.some((values, index) => values.status !== before[index].status);
  /* A payment moved to anything but Refunded (which the refund fact says) is its own fact, so an action over payment shows what it does. */
  const paymentChanged = after.some((values, index) => values.payment !== before[index].payment && values.payment !== "Refunded");
  const skipped = skippedText(plan.skipped);
  return {
    title: `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} ${action.done}`,
    summary: orderSummary(plan.action, before, refunded),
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

/* A saved report, a plan or a customer or product a person added carries its id, since its name is its own; anything else's id is its name. */
const kindOfRecord = (values: Values) => kindOfId(String(values.id ?? slugOf(String(values.name)))) ?? "products";

/** The record of an undo: the same orders, from what the change left them as (`before`) back to what they are now (`after`). */
export function undoReadoutFor(before: Values[], after: Values[]): ActionReadout {
  /* A record of the catalogue has a name and an order an id: a sequence may have touched both, so each part is read its own way. */
  const isRecord = (values: Values) => !("orderId" in values) && "name" in values;
  if (before.some(isRecord)) {
    const at = before.flatMap((values, index) => (isRecord(values) ? [index] : []));
    const kind = kindOfRecord(before[at[0]]);
    const ofKind = at.filter((index) => kindOfRecord(before[index]) === kind);
    const [was, now] = [ofKind.map((index) => before[index]), ofKind.map((index) => after[index])];
    const others = before.flatMap((_values, index) => (ofKind.includes(index) ? [] : [index]));
    const listing = was.some((values, index) => Boolean(values.listed) !== Boolean(now[index].listed));
    const title = listing ? `${recordsNamed(kind, was)} ${now[0].listed ? "restored" : "taken out again"}` : `${recordsNamed(kind, was)} put back`;
    const rest = others.length ? undoReadoutFor(others.map((index) => before[index]), others.map((index) => after[index])) : null;
    return { title: rest ? `${title}, ${rest.title}` : title, summary: rest ? `${title}, ${rest.title}` : title, facts: [...(listing && (isMade(kind) || was.some(({ id }) => isOwn(id))) ? [] : fieldFacts(kind, was, now)), ...(rest?.facts ?? [])] };
  }
  const count = before.length;
  const reversed = before.reduce((total, values, index) => total + (Number(values.refund) || 0) - (Number(after[index].refund) || 0), 0);
  const reversedOrders = before.filter((values, index) => values.payment === "Refunded" && after[index].payment !== "Refunded").length;
  const statusChanged = after.some((values, index) => values.status !== before[index].status);
  return {
    title: `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} restored`,
    summary: `${count.toLocaleString("en-US")} ${count === 1 ? "order" : "orders"} restored`,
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
  action: RiftActionId;
  count: number;
  /** Where it was made: the selection bar, a card the chat proposed, or an agent over MCP. */
  source: "bar" | "chat" | "mcp";
  /** The MCP client that made it, as it named itself ("Claude"), for a change from an agent. */
  client?: string;
  undone?: boolean;
}
