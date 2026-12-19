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

import { agentOn, assistantSettings, type DemoAgent } from "./agents";
import { actorSettings } from "./access";
import { settleAsk } from "./approvals";
import { blockedBy, standingApproval, type ActorSettings, type Approved } from "./engine/permissions";
import { CHAT_MESSAGE_CONTROL, sanitiseControls, type ControlRequest } from "./controls";
import { randomUUID } from "node:crypto";
import { ROW_COUNT, ledgerRows } from "@/data/order-ledger";
import {
  ORDER_ACTIONS,
  ORDER_ACTION_IDS,
  planAction,
  planOrderSequence,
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
import { DemoStoreError, MAX_EXCHANGES, MAX_REPLY_CHARS, PLAN_TTL_MS, codePrefix, readStore, sameValues, keepResult, updateStore, type DemoStoreRecord, type PageState, type ShowRequest } from "./store";
import type { DataTableFilter as Filter } from "rift-ds/components/DataTable/DataTable";
import type { TableChange } from "@/lib/demos/engine/table-change";

type Values = Record<string, unknown>;

/** The store's edits, as replayChanges rebuilds them. */
export type StoreEdits = OrderEdits;

/** The id of the one demo today; its prefix is the registry's. */
export const RIFT_DEMO_ID = "rift";

let byId: Map<string, Values> | null = null;
/** An order's seeded values, before any change. */
export const baseValues = (id: string): Values | undefined => (byId ??= new Map(ledgerRows().map((row) => [row.id, row.values]))).get(id);

const ORDER_ID = /^ORD-\d{7}$/;
export const isOrder = (value: unknown): value is string => typeof value === "string" && ORDER_ID.test(value) && Boolean(baseValues(value));

/** The store's log as the Rift demo keeps it: order changes and their undos, the records engine's events over one entity. */
const changesOf = (record: DemoStoreRecord) => record.events as ChangeEvent[];

/** The store's edits and the log the chat reads, rebuilt from its changes. */
export function storeEdits(record: DemoStoreRecord): { edits: OrderEdits; log: ChangeLogEntry[] } {
  const { edits, log } = replayChanges(changesOf(record), baseValues);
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

/**
 * How an action is let through for whoever acts for the person, or a refusal in
 * words: blocked, or not allowed yet and not let through just now (`once`).
 */
function permitted(settings: ActorSettings, action: OrderActionId, who: string, once = false): Approved {
  const standing = standingApproval(settings, ORDER_ACTIONS[action]);
  if (!once && blockedBy(settings, ORDER_ACTIONS[action])) throw new DemoStoreError(`${ORDER_ACTIONS[action].label} is blocked for ${who} on the Permissions page. Only the person can allow it there.`, 403);
  if (!standing && !once) throw new DemoStoreError(`${who} needs the person's permission to use ${ORDER_ACTIONS[action].label} first.`, 403);
  return standing ?? "once";
}

/** Refuses an agent an action the person blocked it from. */
function notBlocked(agent: DemoAgent, action: OrderActionId) {
  if (blockedBy(agent.settings.agent, ORDER_ACTIONS[action])) throw new DemoStoreError(`${ORDER_ACTIONS[action].label} is blocked for you on the Permissions page. Only the person can allow it there.`, 403);
}

/** The first of these actions the agent has to ask for, null when it may use them all. */
const firstToAsk = (agent: DemoAgent, actions: readonly OrderActionId[]) => [...new Set(actions)].find((action) => !standingApproval(agent.settings.agent, ORDER_ACTIONS[action])) ?? null;
const askNext = (agent: DemoAgent, actions: readonly OrderActionId[]) => {
  const first = firstToAsk(agent, actions);
  return first ? ` They have not yet let you use ${ORDER_ACTIONS[first].label}, so their page asks them when you call demo_apply, and the call waits for their answer.` : "";
};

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
export async function pageChange(code: string, input: { id: unknown; action: unknown; ids: unknown; source: unknown; once?: unknown }) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That change has no valid id.");
  if (!ORDER_ACTION_IDS.includes(input.action as OrderActionId)) throw new DemoStoreError("That action does not exist.");
  const action = input.action as OrderActionId;
  const ids = Array.isArray(input.ids) ? [...new Set(input.ids.slice(0, ROW_COUNT).filter(isOrder))] : [];
  const source = input.source === "chat" ? "chat" : "bar";
  /* The person's own press needs no permission; one made through Rift AI goes by what they let it do. */
  const approved = source === "chat" ? permitted(actorSettings(await assistantSettings(code), "assistant"), action, "Rift AI", input.once === true) : undefined;
  return updateStore(code, (record) => {
    if (record.events.some((event) => event.id === input.id)) return { record, result: null };
    const plan = planOver(storeEdits(record).edits, action, ids);
    if (!plan.ids.length) return { record, result: null };
    record.events.push({ kind: "change", id: input.id as string, action, ids: plan.ids, source, at: Date.now(), ...(approved ? { approved } : {}) });
    return { record, result: null };
  });
}

/** An undo made on the page, of the change with this id. */
export async function pageUndo(code: string, input: { id: unknown; source: unknown }) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That undo names no valid change.");
  const source = input.source === "chat" ? "chat" : "bar";
  return updateStore(code, (record) => {
    const { applied } = replayChanges(changesOf(record), baseValues);
    /* A sequence is named by its group and goes back whole, its latest step first. */
    const steps = changesOf(record).filter((event) => event.kind === "change" && applied.has(event.id) && (event.id === input.id || event.group === input.id)).reverse();
    for (const step of steps) record.events.push({ kind: "undo", id: randomUUID(), change: step.id, source, at: Date.now() });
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
  /* The ticked rows are the demo's own records: orders on the Rift demo, invoices and estimates in Fernwork Studio, by their ids' shape. */
  const isRecord = codePrefix(code) === "RIFT" ? isOrder : (value: unknown): value is string => typeof value === "string" && /^(INV|EST)-\d{4}$/.test(value);
  const selected = Array.isArray(input.selected) ? input.selected.slice(0, MAX_SELECTED).filter(isRecord) : [];
  const filters = pickedFilters(Array.isArray(input.filters) ? input.filters.slice(0, MAX_FILTERS) : []);
  const clean = filterProblems(filters as Omit<Filter, "id">[]).length ? [] : filters;
  const page: PageState = {
    path: typeof input.path === "string" && input.path.startsWith("/demo") ? input.path.slice(0, 100) : "/demo",
    selected,
    filters: clean,
    matching: typeof input.matching === "number" ? Math.max(0, Math.min(ROW_COUNT, Math.floor(input.matching))) : 0,
    ...(sanitiseControls(input.controls) ? { controls: sanitiseControls(input.controls)! } : {}),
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
  return updateStore(code, (record) => ({ record: { ...record, events: [], plans: {}, show: null, asks: undefined }, result: null }));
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

/** Records an agent's call on the store, keeping the last name it gave when this call gave none. */
export async function noteAgentCall(code: string, client: string | undefined, failed: boolean) {
  await updateStore(code, (record) => {
    record.agent = { at: Date.now(), ...((client ?? record.agent?.client) ? { client: client ?? record.agent?.client } : {}), ...(failed ? { failed: true } : {}) };
    return { record, result: null };
  });
}

/** Plans an agent's change and holds it for apply. Changes nothing. */
export async function previewAction(code: string, action: OrderActionId, targets: Targets, client?: string) {
  if (!ORDER_ACTION_IDS.includes(action)) throw new DemoStoreError(`No action ${action}. The actions are ${ORDER_ACTION_IDS.join(", ")}.`);
  const agent = await agentOn(code, client);
  notBlocked(agent, action);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const { edits } = storeEdits(record);
    const ids = resolveTargets(record, edits, targets);
    const plan = planOver(edits, action, ids);
    const skipped = skippedText(plan.skipped);
    if (!plan.ids.length) {
      return { record, result: { plan_id: null, applies_to: 0, left_alone: skipped || "none", next: ids.length ? `None of these orders can be ${ORDER_ACTIONS[action].done}.` : "No orders matched." } };
    }
    const planId = randomUUID();
    record.plans[planId] = { action, ids: plan.ids, skipped: plan.skipped, at: Date.now(), seen: record.events.length, client: agent.name };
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
        next: `Nothing has changed. Show the person what will change; demo_apply with this plan_id makes it once they agree.${askNext(agent, [action])}`,
      },
    };
  });
  return result;
}

/** One step of an agent's sequence: an action and the orders it means. */
export type SequenceTargets = Targets & { action: OrderActionId };

/** The most steps an agent's sequence may have, as the page's chat allows. */
export const MAX_SEQUENCE_STEPS = 4;

/** Plans an agent's sequence over the store's orders, each step over the orders as the ones before leave them, and holds it for apply. Changes nothing. */
export async function previewSequence(code: string, steps: SequenceTargets[], client?: string) {
  if (steps.length < 2 || steps.length > MAX_SEQUENCE_STEPS) throw new DemoStoreError(`A sequence has 2 to ${MAX_SEQUENCE_STEPS} steps. For one change, give action instead of steps.`);
  for (const step of steps) if (!ORDER_ACTION_IDS.includes(step.action)) throw new DemoStoreError(`No action ${step.action}. The actions are ${ORDER_ACTION_IDS.join(", ")}.`);
  const agent = await agentOn(code, client);
  for (const step of steps) notBlocked(agent, step.action);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const { edits } = storeEdits(record);
    const plans = sequenceOver(edits, steps.map((step) => ({ action: step.action, ids: resolveTargets(record, edits, step) })));
    const described = plans.map((plan) => ({ action: ORDER_ACTIONS[plan.action].label, applies_to: plan.ids.length, left_alone: skippedText(plan.skipped) || "none" }));
    if (!plans.some((plan) => plan.ids.length)) return { record, result: { plan_id: null, steps: described, next: "None of the steps would change any order." } };
    const planId = randomUUID();
    const all = [...new Set(plans.flatMap((plan) => plan.ids))];
    record.plans[planId] = { action: plans[0].action, ids: all, skipped: {}, at: Date.now(), seen: record.events.length, client: agent.name, steps: plans.map(({ action, ids }) => ({ action, ids })) };
    return {
      record,
      result: {
        plan_id: planId,
        steps: described,
        destructive: plans.some((plan) => ORDER_ACTIONS[plan.action].destructive),
        next: `Nothing has changed. Show the person each step, in order; demo_apply with this plan_id makes them all once they agree, and demo_undo takes them all back.${askNext(agent, steps.map((step) => step.action))}`,
      },
    };
  });
  return result;
}

/* A sequence planned over the store's edits: the library's planSequence through the catalogue. */
function sequenceOver(edits: OrderEdits, steps: { action: OrderActionId; ids: string[] }[]): ActionPlan[] {
  const valuesOf = valuesIn(edits);
  const orders = [...new Set(steps.flatMap((step) => step.ids))].flatMap((id) => {
    const values = valuesOf(id);
    return values ? [{ id, values }] : [];
  });
  return planOrderSequence(steps, orders);
}

/**
 * What a held plan would do, in a sentence a person reads before they confirm it
 * in their own client (demo_apply's native confirm): the plan's own readout, or
 * each step of a sequence. Changes nothing; null for a plan that has expired or gone.
 */
export async function planSummary(code: string, planId: string): Promise<string | null> {
  const record = await readStore(code);
  const held = record.plans[planId];
  if (!held || Date.now() - held.at > PLAN_TTL_MS) return null;
  const { edits } = storeEdits(record);
  const count = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "order" : "orders"}`;
  if (held.steps) {
    const plans = sequenceOver(edits, held.steps.map((step) => ({ action: step.action as OrderActionId, ids: step.ids })));
    return `${plans.map((plan) => `${ORDER_ACTIONS[plan.action].label}: ${count(plan.ids.length)}`).join(", then ")}. Make these changes in the Rift demo?`;
  }
  const plan = planOver(edits, held.action as OrderActionId, held.ids);
  const { facts } = readout(edits, plan, "will");
  return `${ORDER_ACTIONS[plan.action].label}: ${count(plan.ids.length)}${facts.length ? ` (${facts.map(([label, value]) => `${label}: ${value}`).join("; ")})` : ""}. Make this change in the Rift demo?`;
}

/** Whether any order a held plan changes reads differently now than at its preview: an action that would still fit it is not the change the person agreed to. */
function movedSince(record: DemoStoreRecord, held: { ids: string[]; seen: number }) {
  const then = storeEdits({ ...record, events: record.events.slice(0, held.seen) }).edits;
  const now = storeEdits(record).edits;
  return held.ids.some((id) => !sameValues({ ...baseValues(id), ...then[id] }, { ...baseValues(id), ...now[id] }));
}

/** Applies a previewed change, if the orders are still as the preview found them. */
export async function applyPlan(code: string, planId: string, client: string | undefined, confirmed = false) {
  const agent = await agentOn(code, client);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    /* Asked again, as after a dropped connection: the first answer, and no second change. */
    const again = record.results?.[planId];
    if (again) return { record, result: again };
    const held = record.plans[planId];
    if (!held || Date.now() - held.at > PLAN_TTL_MS) throw new DemoStoreError("That preview has expired or was already applied. Preview the change again.", 410);
    const { edits } = storeEdits(record);
    const actions = [...new Set((held.steps?.map((step) => step.action) ?? [held.action]) as OrderActionId[])];
    for (const action of actions) notBlocked(agent, action);
    /* Each function not always allowed is asked for on the person's page, one at a time, unless they agreed in the agent's own app just now. */
    const settle = () => {
      if (confirmed) return null;
      for (const action of actions.filter((id) => !standingApproval(agent.settings.agent, ORDER_ACTIONS[id]) && !held.allowed?.includes(id))) {
        const settled = settleAsk(record, { kind: "act", action, plan: planId, client: agent.name, agent: agent.id });
        if ("waiting" in settled)
          return { applied: false, needs_approval: true, ask_id: settled.waiting, next: "Nothing has changed. The person is being asked on their page whether you may. Tell them, then call demo_apply again with the same plan_id." };
        if (settled.answer === "no") {
          delete record.plans[planId];
          return { applied: false, declined: true, next: "The person said no, so nothing changed. Do not ask again unless they bring it up." };
        }
        held.allowed = [...(held.allowed ?? []), action];
      }
      return null;
    };
    const approvedFor = (action: OrderActionId): Approved => standingApproval(agent.settings.agent, ORDER_ACTIONS[action]) ?? "once";
    if (held.steps) {
      /* A sequence applies whole or not at all: every step must still change the orders it did at the preview. */
      const plans = sequenceOver(edits, held.steps.map((step) => ({ action: step.action as OrderActionId, ids: step.ids })));
      if (movedSince(record, held) || plans.some((plan, index) => plan.ids.length !== held.steps![index].ids.length)) {
        delete record.plans[planId];
        throw new DemoStoreError("These orders changed since the preview, so nothing was applied. Preview the sequence again.", 409);
      }
      const stopped = settle();
      if (stopped) return { record, result: stopped };
      const group = randomUUID();
      const did = plans.filter((plan) => plan.ids.length).map((plan) => {
        record.events.push({ kind: "change", id: randomUUID(), approved: approvedFor(plan.action), action: plan.action, ids: plan.ids, source: "mcp", client: agent.name, at: Date.now(), group });
        return `${plan.ids.length} ${plan.ids.length === 1 ? "order" : "orders"} ${ORDER_ACTIONS[plan.action].done}`;
      });
      delete record.plans[planId];
      const result = { applied: true, change_id: group, did, next: "It shows on the page now, where the person can undo it. demo_undo with this change_id reverses every step." };
      keepResult(record, planId, result);
      return { record, result };
    }
    const plan = planOver(edits, held.action as OrderActionId, held.ids);
    if (movedSince(record, held) || plan.ids.length !== held.ids.length) {
      delete record.plans[planId];
      throw new DemoStoreError("These orders changed since the preview, so nothing was applied. Preview the change again.", 409);
    }
    const stopped = settle();
    if (stopped) return { record, result: stopped };
    const id = randomUUID();
    record.events.push({ kind: "change", id, approved: approvedFor(plan.action), action: plan.action, ids: plan.ids, source: "mcp", client: agent.name, at: Date.now() });
    delete record.plans[planId];
    const result = { applied: true, change_id: id, did: readoutText(readout(edits, plan, "did")), next: "It shows on the page now, where the person can undo it. demo_undo with this change_id reverses it." };
    keepResult(record, planId, result);
    return { record, result };
  });
  return result;
}

/** Undoes the change named, or the store's latest that still stands, whoever made it. Named and asked again, it answers the same and never takes back a second. */
export async function undoLatest(code: string, client: string | undefined, change_id?: string) {
  const agent = await agentOn(code, client);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const again = change_id ? record.results?.[`undo:${change_id}`] : undefined;
    if (again) return { record, result: again };
    const { applied, edits } = replayChanges(changesOf(record), baseValues);
    const latest = [...changesOf(record)].reverse().find((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && applied.has(event.id) && (!change_id || event.id === change_id || event.group === change_id));
    if (!latest) throw new DemoStoreError(change_id ? "No change by that change_id still stands, so nothing was undone." : "There is no change to undo.", 409);
    /* A step of a sequence takes the whole sequence back with it, latest step first. */
    const undone = latest.group
      ? changesOf(record).filter((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && event.group === latest.group && applied.has(event.id)).reverse()
      : [latest];
    for (const event of undone) notBlocked(agent, event.action);
    const ids = [...new Set(undone.flatMap((event) => Object.keys(applied.get(event.id)!.written)))];
    const before = ids.map((id) => valuesIn(edits)(id) ?? {});
    for (const event of undone) record.events.push({ kind: "undo", id: randomUUID(), change: event.id, source: "mcp", client: agent.name, at: Date.now() });
    const after = replayChanges(changesOf(record), baseValues).edits;
    const madeBy = latest.source === "mcp" ? (latest.client ?? "an agent") : latest.source === "chat" ? "the page's chat" : "the person, from the selection bar";
    const change = undone.map((event) => `${event.ids.length} ${event.ids.length === 1 ? "order" : "orders"} ${ORDER_ACTIONS[event.action].done}`).reverse().join(", then ");
    const result = { undone: true, change, made_by: madeBy, now: readoutText(undoReadoutFor(before, ids.map((id) => valuesIn(after)(id) ?? {}))) };
    keepResult(record, `undo:${latest.group ?? latest.id}`, result);
    return { record, result };
  });
  return result;
}

/** Asks the page to show a view of its table; the page applies it once. */
export async function requestView(code: string, view: TableChange, client: string | undefined, table = "orders", controls: ControlRequest[] = []) {
  const show: ShowRequest = { id: randomUUID(), table, view, ...(controls.length ? { controls } : {}), ...(client ? { client } : {}), at: Date.now() };
  /* A message to the page's assistant is kept by the request's id, so its reply can land beside it. */
  const message = controls.find((request) => request.control === CHAT_MESSAGE_CONTROL)?.value.trim();
  await updateStore(code, (record) => ({
    record: { ...record, show, ...(message ? { conversation: [...(record.conversation ?? []), { id: show.id, ...(client ? { client } : {}), message, at: show.at }].slice(-MAX_EXCHANGES) } : {}) },
    result: null,
  }));
  return { requested: true, id: show.id, next: "The page applies it within a few seconds, if it is open." };
}

/** The page's assistant answered an agent's message: the reply is kept on that message, once, for the agent to read. */
export async function pageReply(code: string, id: unknown, text: unknown) {
  if (typeof id !== "string" || typeof text !== "string" || !text.trim()) throw new DemoStoreError("A reply needs the message's id and its text.");
  return updateStore(code, (record) => {
    const conversation = (record.conversation ?? []).map((exchange) => (exchange.id === id && exchange.reply === undefined ? { ...exchange, reply: text.trim().slice(0, MAX_REPLY_CHARS), repliedAt: Date.now() } : exchange));
    return { record: { ...record, conversation }, result: null };
  });
}

/** Reads a store for an agent: its log and what the page last reported. */
export async function describeStore(code: string) {
  const record = await readStore(code);
  const { log, edits } = storeEdits(record);
  return { record, log, edits };
}
