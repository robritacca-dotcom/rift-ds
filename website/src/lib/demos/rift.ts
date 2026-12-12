/**
 * The Rift demo's operations over a store (lib/demos/store.ts), for every caller
 * that acts on it: the page's own changes (app/api/demos/store), its chat
 * (app/api/merchant-chat, given the store's code) and an agent over MCP
 * (app/api/mcp's demo_* tools). Nothing here is new behaviour: the orders, the
 * actions, their dry run and their readouts are the merchant sales ones
 * (data/order-ledger.ts, lib/order-actions.ts, lib/order-ledger-tools.ts), read
 * through the store's edits, which `replayChanges` rebuilds from its log.
 *
 * An agent's change is two calls, so the person always confirms what runs: a
 * preview plans the change and holds the plan under an id, with the readout of
 * what it will do; apply takes only that id. At apply the plan is made again over
 * the orders as they are now, and refused if they have moved since the preview,
 * so what was confirmed is what runs.
 */

import { randomUUID } from "node:crypto";
import { ROW_COUNT, ledgerRows } from "@/data/order-ledger";
import {
  ORDER_ACTIONS,
  ORDER_ACTION_IDS,
  planAction,
  readoutFor,
  replayChanges,
  skippedText,
  undoReadoutFor,
  withEdit,
  type ActionPlan,
  type ActionReadout,
  type ChangeEvent,
  type ChangeLogEntry,
  type OrderActionId,
  type OrderEdits,
} from "@/lib/order-actions";
import { filterProblems, ledgerColumnsForAgents, matchingRows, withLedgerEdits } from "@/lib/order-ledger-tools";
import { DemoStoreError, PLAN_TTL_MS, readStore, updateStore, type DemoStoreRecord, type PageState, type ShowRequest } from "./store";
import type { DataTableFilter as Filter } from "rift-ds/components/DataTable/DataTable";
import type { LedgerViewChange } from "@/lib/order-ledger-view";

type Values = Record<string, unknown>;

/** The id of the one demo today; its prefix is the registry's. */
export const RIFT_DEMO_ID = "rift";

let byId: Map<string, Values> | null = null;
/** An order's seeded values, before any change. */
export const baseValues = (id: string): Values | undefined => (byId ??= new Map(ledgerRows().map((row) => [row.id, row.values]))).get(id);

const ORDER_ID = /^ORD-\d{7}$/;
export const isOrder = (value: unknown): value is string => typeof value === "string" && ORDER_ID.test(value) && Boolean(baseValues(value));

/** The store's edits and the log the chat reads, rebuilt from its changes. */
export function storeEdits(record: DemoStoreRecord): { edits: OrderEdits; log: ChangeLogEntry[] } {
  const { edits, log } = replayChanges(record.events, baseValues);
  return { edits, log };
}

const valuesIn = (edits: OrderEdits) => (id: string) => {
  const values = baseValues(id);
  return values && withEdit(values, edits[id]);
};

/** What an action would do to these orders over these edits. */
function planOver(edits: OrderEdits, action: OrderActionId, ids: string[]): ActionPlan {
  const valuesOf = valuesIn(edits);
  return planAction(action, ids.flatMap((id) => {
    const values = valuesOf(id);
    return values ? [{ id, values }] : [];
  }));
}

const readout = (edits: OrderEdits, plan: ActionPlan, tense: "will" | "did") =>
  readoutFor(plan, plan.ids.map((id) => valuesIn(edits)(id) ?? {}), tense);

/** A readout as plain lines, for an agent. */
export const readoutText = (value: ActionReadout) => ({ title: value.title, facts: Object.fromEntries(value.facts) });

/* ------------------------------------------------------------ the page */

const SOURCES = new Set(["bar", "chat"]);
const CHANGE_ID = /^[A-Za-z0-9-]{8,64}$/;
const MAX_EVENTS_IN = 200;

/** Changes the page made before it opened a store, as it sent them: kept only where every part is real. */
export function sanitiseEvents(value: unknown): ChangeEvent[] {
  if (!Array.isArray(value)) return [];
  const known = new Set<string>();
  return value.slice(0, MAX_EVENTS_IN).flatMap((entry): ChangeEvent[] => {
    const event = (entry ?? {}) as Record<string, unknown>;
    if (typeof event.id !== "string" || !CHANGE_ID.test(event.id)) return [];
    const source = SOURCES.has(event.source as string) ? (event.source as "bar" | "chat") : "bar";
    if (event.kind === "change" && ORDER_ACTION_IDS.includes(event.action as OrderActionId) && Array.isArray(event.ids)) {
      const ids = [...new Set(event.ids.slice(0, ROW_COUNT).filter(isOrder))];
      if (!ids.length) return [];
      known.add(event.id);
      return [{ kind: "change", id: event.id, action: event.action as OrderActionId, ids, source, at: Date.now() }];
    }
    if (event.kind === "undo" && typeof event.change === "string" && known.has(event.change)) {
      return [{ kind: "undo", id: event.id, change: event.change, source, at: Date.now() }];
    }
    return [];
  });
}

/** A change made on the page: planned again here, so only orders it applies to are written. */
export async function pageChange(code: string, input: { id: unknown; action: unknown; ids: unknown; source: unknown }) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That change has no valid id.");
  if (!ORDER_ACTION_IDS.includes(input.action as OrderActionId)) throw new DemoStoreError("That action does not exist.");
  const action = input.action as OrderActionId;
  const ids = Array.isArray(input.ids) ? [...new Set(input.ids.slice(0, ROW_COUNT).filter(isOrder))] : [];
  const source = input.source === "chat" ? "chat" : "bar";
  return updateStore(code, (record) => {
    if (record.events.some((event) => event.id === input.id)) return { record, result: null };
    const plan = planOver(storeEdits(record).edits, action, ids);
    if (!plan.ids.length) return { record, result: null };
    record.events.push({ kind: "change", id: input.id as string, action, ids: plan.ids, source, at: Date.now() });
    return { record, result: null };
  });
}

/** An undo made on the page, of the change with this id. */
export async function pageUndo(code: string, input: { id: unknown; source: unknown }) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That undo names no valid change.");
  const source = input.source === "chat" ? "chat" : "bar";
  return updateStore(code, (record) => {
    const { applied } = replayChanges(record.events, baseValues);
    if (!applied.has(input.id as string)) return { record, result: null };
    record.events.push({ kind: "undo", id: randomUUID(), change: input.id as string, source, at: Date.now() });
    return { record, result: null };
  });
}

const MAX_SELECTED = 500;
const MAX_FILTERS = 20;

const PICKED_COLUMNS = new Map(ledgerColumnsForAgents().map((col) => [col.key, col]));
const MEASURED_TYPES = new Set(["number", "currency", "date"]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The filters a store may keep: only those picked, never typed. A filter on a
 * column with choices keeps values from its list; one on a number, money or
 * date column keeps numbers or ISO dates; a filter on a free-text column is
 * dropped, since its value is words a visitor typed.
 */
function pickedFilters(filters: unknown[]): unknown[] {
  return filters.filter((entry) => {
    const filter = entry as { column?: unknown; value?: unknown };
    const col = typeof filter.column === "string" ? PICKED_COLUMNS.get(filter.column) : undefined;
    if (!col) return false;
    const values = filter.value == null ? [] : Array.isArray(filter.value) ? filter.value : [filter.value];
    /* Order ids are what the store keeps anyway (the demo's search shows an order this way). */
    if (col.key === "orderId") return values.length > 0 && values.every(isOrder);
    if ("choices" in col && col.choices) return values.every((value) => typeof value === "string" && col.choices!.includes(value));
    if (MEASURED_TYPES.has(col.type)) return values.every((value) => typeof value === "number" || (typeof value === "string" && (DATE.test(value) || value.trim() !== "" && !Number.isNaN(Number(value)))));
    return false;
  });
}

/**
 * What the page says it shows, cut to size: the agent reads it to know what
 * "these" means. Never words a visitor typed: no table search, and only the
 * filters picked from a column's choices or measures (pickedFilters).
 */
export async function pageReport(code: string, input: Record<string, unknown>) {
  const selected = Array.isArray(input.selected) ? input.selected.slice(0, MAX_SELECTED).filter(isOrder) : [];
  const filters = pickedFilters(Array.isArray(input.filters) ? input.filters.slice(0, MAX_FILTERS) : []);
  const clean = filterProblems(filters as Omit<Filter, "id">[]).length ? [] : filters;
  const page: PageState = {
    path: typeof input.path === "string" && input.path.startsWith("/demo") ? input.path.slice(0, 100) : "/demo",
    selected,
    filters: clean,
    matching: typeof input.matching === "number" ? Math.max(0, Math.min(ROW_COUNT, Math.floor(input.matching))) : 0,
    at: Date.now(),
  };
  return updateStore(code, (record) => ({ record: { ...record, page }, result: null }));
}

/** The page took the view an agent asked for; it is cleared so it is applied once. */
export async function pageShown(code: string, id: unknown) {
  return updateStore(code, (record) => (record.show && record.show.id === id ? { record: { ...record, show: null }, result: null } : { record, result: null }));
}

/** Starts the store over: every change gone, the code still the same. */
export async function resetStore(code: string) {
  return updateStore(code, (record) => ({ record: { ...record, events: [], plans: {}, show: null }, result: null }));
}

/* ------------------------------------------------------------ an agent */

export type Targets = { order_ids?: string[]; filters?: Omit<Filter, "id">[]; search?: string; selected?: boolean };

/** The orders an agent means: ids it named, every order matching filters and a search, or the ones ticked on the page. */
function resolveTargets(record: DemoStoreRecord, edits: OrderEdits, targets: Targets): string[] {
  if (targets.selected) return record.page?.selected ?? [];
  if (targets.order_ids?.length) return [...new Set(targets.order_ids.filter(isOrder))];
  const filters = targets.filters ?? [];
  const problems = filterProblems(filters);
  if (problems.length) throw new DemoStoreError(problems.join(" "));
  if (!filters.length && !targets.search) throw new DemoStoreError("Name the orders: order_ids, filters or a search, or selected for the ones ticked on the page.");
  return withLedgerEdits(edits, () => matchingRows(filters, targets.search ?? "").map((row) => row.id));
}

/** Plans an agent's change and holds it for apply. Changes nothing. */
export async function previewAction(code: string, action: OrderActionId, targets: Targets) {
  if (!ORDER_ACTION_IDS.includes(action)) throw new DemoStoreError(`No action ${action}. The actions are ${ORDER_ACTION_IDS.join(", ")}.`);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const { edits } = storeEdits(record);
    const ids = resolveTargets(record, edits, targets);
    const plan = planOver(edits, action, ids);
    const skipped = skippedText(plan.skipped);
    if (!plan.ids.length) {
      return { record, result: { plan_id: null, applies_to: 0, left_alone: skipped || "none", next: ids.length ? `None of these orders can be ${ORDER_ACTIONS[action].done}.` : "No orders matched." } };
    }
    const planId = randomUUID();
    record.plans[planId] = { action, ids: plan.ids, skipped: plan.skipped, at: Date.now() };
    return {
      record,
      result: {
        plan_id: planId,
        action: ORDER_ACTIONS[action].label,
        applies_to: plan.ids.length,
        left_alone: skipped || "none",
        effect: ORDER_ACTIONS[action].effect?.(plan.ids.length) ?? null,
        destructive: Boolean(ORDER_ACTIONS[action].destructive),
        will: readoutText(readout(edits, plan, "will")),
        order_ids: plan.ids.slice(0, 50),
        next: "Nothing has changed. Show the person what will change; demo_apply with this plan_id makes it once they agree.",
      },
    };
  });
  return result;
}

/** Applies a previewed change, if the orders are still as the preview found them. */
export async function applyPlan(code: string, planId: string, client: string | undefined) {
  const { result } = await updateStore(code, (record) => {
    const held = record.plans[planId];
    if (!held || Date.now() - held.at > PLAN_TTL_MS) throw new DemoStoreError("That preview has expired or was already applied. Preview the change again.", 410);
    const { edits } = storeEdits(record);
    const plan = planOver(edits, held.action as OrderActionId, held.ids);
    if (plan.ids.length !== held.ids.length) {
      delete record.plans[planId];
      throw new DemoStoreError("These orders changed since the preview, so nothing was applied. Preview the change again.", 409);
    }
    const id = randomUUID();
    record.events.push({ kind: "change", id, action: plan.action, ids: plan.ids, source: "mcp", ...(client ? { client } : {}), at: Date.now() });
    delete record.plans[planId];
    return { record, result: { applied: true, change_id: id, did: readoutText(readout(edits, plan, "did")), next: "It shows on the page now, where the person can undo it. demo_undo reverses it." } };
  });
  return result;
}

/** Undoes the store's latest change that still stands, whoever made it. */
export async function undoLatest(code: string, client: string | undefined) {
  const { result } = await updateStore(code, (record) => {
    const { applied, edits } = replayChanges(record.events, baseValues);
    const latest = [...record.events].reverse().find((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && applied.has(event.id));
    if (!latest) throw new DemoStoreError("There is no change to undo.", 409);
    const change = applied.get(latest.id)!;
    const ids = Object.keys(change.written);
    const before = ids.map((id) => valuesIn(edits)(id) ?? {});
    record.events.push({ kind: "undo", id: randomUUID(), change: latest.id, source: "mcp", ...(client ? { client } : {}), at: Date.now() });
    const after = replayChanges(record.events, baseValues).edits;
    const madeBy = latest.source === "mcp" ? (latest.client ?? "an agent") : latest.source === "chat" ? "the page's chat" : "the person, from the selection bar";
    return { record, result: { undone: true, change: `${ids.length} ${ids.length === 1 ? "order" : "orders"} ${ORDER_ACTIONS[latest.action].done}`, made_by: madeBy, now: readoutText(undoReadoutFor(before, ids.map((id) => valuesIn(after)(id) ?? {}))) } };
  });
  return result;
}

/** Asks the page to show a view of its table; the page applies it once. */
export async function requestView(code: string, view: LedgerViewChange, client: string | undefined) {
  const show: ShowRequest = { id: randomUUID(), view, ...(client ? { client } : {}), at: Date.now() };
  await updateStore(code, (record) => ({ record: { ...record, show }, result: null }));
  return { requested: true, next: "The page applies it within a few seconds, if it is open." };
}

/** Reads a store for an agent: its log and what the page last reported. */
export async function describeStore(code: string) {
  const record = await readStore(code);
  const { log, edits } = storeEdits(record);
  return { record, log, edits };
}
