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
import { answeredByClient, settleAsk } from "./approvals";
import { blockedBy, makesAtOnce, standingApproval, type ActorSettings, type Approved } from "./engine/permissions";
import { CHAT_MESSAGE_CONTROL, sanitiseControls, type ControlRequest } from "./controls";
import { randomUUID } from "node:crypto";
import { ROW_COUNT } from "@/data/order-ledger";
import { PLACES, cannotAdd, OWN, isOwnKind, ownAsked, ownToAdd, isMade, kindOfId, namedIds, placeProblem, recordIdNamed, recordNow, savingParams, seededValues, type FlatEdits, type TabledKind } from "./rift-catalogue";
import { addActionOf } from "./rift-record-actions";
import { NO_PLAN_ROOM } from "./rift-plans";
import { modelTable } from "@/lib/model-tables";
import { validateParams, type ParamValues } from "./engine/params";
import {
  RIFT_ACTIONS,
  RIFT_ACTION_IDS,
  applyChange,
  countOf,
  entityOf,
  isRiftAction,
  permissionsFor,
  planAction,
  planOrderSequence,
  readoutFor,
  sequenceBefore,
  sequenceReadouts,
  stepText,
  replayChanges,
  skippedText,
  undoReadoutFor,
  type ActionPlan,
  type ActionReadout,
  type ChangeEvent,
  type ChangeLogEntry,
  type RiftActionId,
  type OrderEdits,
} from "@/lib/order-actions";
import { riftRecordId } from "./rift-records";
import { currentLedgerEdits, filterProblems, ledgerColumnsForAgents, matchingRows, withLedgerEdits } from "@/lib/order-ledger-tools";
import { DemoStoreError, MAX_EXCHANGES, MAX_REPLY_CHARS, PLAN_TTL_MS, codePrefix, readStore, sameValues, keepResult, updateStore, type DemoStoreRecord, type PageState, type ShowRequest } from "./store";
import type { DataTableFilter as Filter } from "rift-ds/components/DataTable/DataTable";
import type { TableChange } from "@/lib/demos/engine/table-change";

/** The store's edits, as replayChanges rebuilds them. */
export type StoreEdits = OrderEdits;

/** The id of the one demo today; its prefix is the registry's. */
export const RIFT_DEMO_ID = "rift";

/** Any record's seeded values, before any change. */
export const baseValues = seededValues;

const ORDER_ID = /^ORD-\d{7}$/;
export const isOrder = (value: unknown): value is string => typeof value === "string" && ORDER_ID.test(value) && Boolean(baseValues(value));

/** Whether an id is a record an action is on: an order for an order's, a product for a product's. */
const isOn = (action: RiftActionId) => (value: unknown): value is string => (entityOf(action) === "orders" ? isOrder(value) : typeof value === "string" && kindOfId(value) === entityOf(action));

/** What an action was given, checked by its own params; refused in words. */
function paramsFor(action: RiftActionId, params: unknown, edits: OrderEdits = {}): ParamValues | undefined {
  const checked = validateParams(RIFT_ACTIONS[action].params, namedIds(RIFT_ACTIONS[action].params, params, edits as FlatEdits));
  if (!checked.ok) throw new DemoStoreError(checked.problems.join(" "));
  if (action.startsWith("edit-") && !Object.keys(checked.params).length) throw new DemoStoreError(`Say what changes: ${Object.keys(RIFT_ACTIONS[action].params ?? {}).join(", ")}.`);
  return Object.keys(checked.params).length ? checked.params : undefined;
}

/** Refuses, in words, a change that names an account or a storefront the business does not have as things stand, gives a report or a customer a name that is taken, or a plan that cannot stand. */
function inPlace(action: RiftActionId, params: ParamValues | undefined, edits: OrderEdits, ids: readonly string[]) {
  const problem = placeProblem(action, params, edits, ids);
  if (problem) throw new DemoStoreError(problem);
}

/** The store's log as the Rift demo keeps it: changes to its orders, products, customers and storefronts, and their undos, the records engine's events over one map of ids. */
const changesOf = (record: DemoStoreRecord) => record.events as ChangeEvent[];

/** The store's edits and the log the chat reads, rebuilt from its changes. */
export function storeEdits(record: DemoStoreRecord): { edits: OrderEdits; log: ChangeLogEntry[] } {
  const { edits, log } = replayChanges(changesOf(record), baseValues);
  return { edits, log };
}

const valuesIn = (edits: OrderEdits) => (id: string) => recordNow(id, edits as FlatEdits);

/** What an action would do to these orders over these edits. */
function planOver(edits: OrderEdits, action: RiftActionId, ids: string[], params?: ParamValues): ActionPlan {
  const valuesOf = valuesIn(edits);
  return planAction(action, ids.flatMap((id) => {
    const values = valuesOf(id);
    return values ? [{ id, values }] : [];
  }), params);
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
function permitted(settings: ActorSettings, action: RiftActionId, params: ParamValues | undefined, who: string, once = false): Approved {
  const all = permissionsFor(action, params);
  const blocked = all.find((id) => blockedBy(settings, RIFT_ACTIONS[id]));
  if (blocked) throw new DemoStoreError(`${RIFT_ACTIONS[blocked].label} is blocked for ${who} on the AI permissions page. Only the person can allow it there.`, 403);
  const asks = all.find((id) => !standingApproval(settings, RIFT_ACTIONS[id]));
  if (asks && !once) throw new DemoStoreError(`${who} needs the person's permission to use ${RIFT_ACTIONS[asks].label} first.`, 403);
  return asks ? "once" : "always";
}

/** Refuses an agent an action the person blocked it from. */
function notBlocked(agent: DemoAgent, action: RiftActionId, params?: ParamValues) {
  const blocked = permissionsFor(action, params).find((id) => blockedBy(agent.settings.agent, RIFT_ACTIONS[id]));
  if (blocked) throw new DemoStoreError(`${RIFT_ACTIONS[blocked].label} is blocked for you on the AI permissions page. Only the person can allow it there.`, 403);
}

/* What a preview tells the agent to do next: the page confirms each change on Ask first, so the agent asks for none itself. */
const applyNext = (agent: DemoAgent, actions: readonly RiftActionId[], makes: string) =>
  actions.every((action) => standingApproval(agent.settings.agent, RIFT_ACTIONS[action]))
    ? `Nothing has changed yet. The person always allows ${actions.length === 1 ? "this action" : "these actions"}, so do not ask them: ${makes} now, then tell them what changed.`
    : `Nothing has changed yet. Tell the person what will change, then ${makes}: their page shows them the change to confirm, and the call waits for their answer.`;

/* Every action whose permission a held plan takes, each once. */
const heldPermissions = (held: DemoStoreRecord["plans"][string]) => [...new Set((held.steps ?? [held]).flatMap((step) => permissionsFor(step.action as RiftActionId, step.params)))];

/** Whether a held plan is one the agent may make with nothing asked. */
export async function planMakesAtOnce(code: string, planId: string, client?: string): Promise<boolean> {
  const held = (await readStore(code)).plans[planId];
  if (!held) return false;
  const agent = await agentOn(code, client);
  return heldPermissions(held).every((action) => makesAtOnce(agent.settings.agent, RIFT_ACTIONS[action], { from: "agent" }));
}

/** Changes the page made before it opened a store, as it sent them: kept only where every part is real. */
export function sanitiseEvents(value: unknown): ChangeEvent[] {
  if (!Array.isArray(value)) return [];
  const known = new Set<string>();
  return value.slice(0, MAX_EVENTS_IN).flatMap((entry): ChangeEvent[] => {
    const event = (entry ?? {}) as Record<string, unknown>;
    if (typeof event.id !== "string" || !CHANGE_ID.test(event.id)) return [];
    const source = SOURCES.has(event.source as string) ? (event.source as "bar" | "chat") : "bar";
    if (event.kind === "change" && isRiftAction(event.action) && Array.isArray(event.ids)) {
      const ids = [...new Set(event.ids.slice(0, ROW_COUNT).filter(isOn(event.action)))];
      const checked = validateParams(RIFT_ACTIONS[event.action].params, event.params);
      if (!ids.length || !checked.ok) return [];
      known.add(event.id);
      return [{ kind: "change", id: event.id, action: event.action, ids, ...(Object.keys(checked.params).length ? { params: checked.params } : {}), ...(typeof event.group === "string" && CHANGE_ID.test(event.group) ? { group: event.group } : {}), source, at: Date.now() }];
    }
    if (event.kind === "undo" && typeof event.change === "string" && known.has(event.change)) {
      return [{ kind: "undo", id: event.id, change: event.change, source, at: Date.now() }];
    }
    return [];
  });
}

/** A change made on the page: planned again here, so only orders it applies to are written. */
export async function pageChange(code: string, input: { id: unknown; action: unknown; ids: unknown; params?: unknown; source: unknown; once?: unknown; /** The sequence it is a step of, so they are taken back together. */ group?: unknown }) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That change has no valid id.");
  if (!isRiftAction(input.action)) throw new DemoStoreError("That action does not exist.");
  const action = input.action;
  const params = paramsFor(action, input.params);
  const ids = Array.isArray(input.ids) ? [...new Set(input.ids.slice(0, ROW_COUNT).filter(isOn(action)))] : [];
  const source = input.source === "chat" ? "chat" : "bar";
  /* The person's own press needs no permission; one made through Rift AI goes by what they let it do. */
  const approved = source === "chat" ? permitted(actorSettings(await assistantSettings(code), "assistant"), action, params, "Rift AI", input.once === true) : undefined;
  return updateStore(code, (record) => {
    if (record.events.some((event) => event.id === input.id)) return { record, result: null };
    const { edits } = storeEdits(record);
    inPlace(action, params, edits, ids);
    const plan = planOver(edits, action, ids, params);
    if (!plan.ids.length) return { record, result: null };
    record.events.push({ kind: "change", id: input.id as string, action, ids: plan.ids, ...(params ? { params } : {}), source, at: Date.now(), ...(approved ? { approved } : {}), ...(typeof input.group === "string" && CHANGE_ID.test(input.group) ? { group: input.group } : {}) });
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
    path: typeof input.path === "string" && input.path.startsWith("/demo") ? input.path.slice(0, 100) : "/demo/dashboard",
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

export type Targets = { order_ids?: string[]; /** Products, customers or storefronts, by id or by name. */ record_ids?: string[]; /** What the action takes beyond its records. */ params?: ParamValues; filters?: Omit<Filter, "id">[]; search?: string; selected?: boolean };

/* What an agent means and what it gives, over the records as they stand. A customer or a product to add is named, not found: its name is a param, wherever the agent put it. */
function meant(record: DemoStoreRecord, edits: OrderEdits, targets: Targets, action: RiftActionId): { ids: string[]; params?: ParamValues } {
  const own = entityOf(action);
  if (isOwnKind(own) && action === addActionOf(own)) {
    if ((targets.record_ids?.length ?? 0) > 1) throw new DemoStoreError(`Add one ${OWN[own].one} at a time, or each as a step of one sequence.`);
    const adding = ownToAdd(own, paramsFor(action, ownAsked(own, targets.record_ids ?? [], targets.params)), edits as FlatEdits);
    if ("problem" in adding) throw new DemoStoreError(adding.problem, 409);
    return { ids: [adding.id], ...(Object.keys(adding.params).length ? { params: adding.params } : {}) };
  }
  const given = paramsFor(action, targets.params, edits);
  const ids = resolveTargets(record, edits, targets, action);
  return { ids, params: savingParams(action, given, edits, ids) };
}

/** The records an agent means: ids or names it gave, every one matching filters and a search on that kind's table, or, for orders, the ones ticked on the page. */
function resolveTargets(record: DemoStoreRecord, edits: OrderEdits, targets: Targets, action: RiftActionId): string[] {
  const entity = entityOf(action);
  const filters = targets.filters ?? [];
  if (entity === "orders") {
    if (targets.selected) return record.page?.selected ?? [];
    const named = targets.order_ids?.length ? targets.order_ids : targets.record_ids;
    if (named?.length) return [...new Set(named.filter(isOrder))];
    const problems = filterProblems(filters);
    if (problems.length) throw new DemoStoreError(problems.join(" "));
    if (!filters.length && !targets.search) throw new DemoStoreError("Name the orders: order_ids, filters or a search, or selected for the ones ticked on the page.");
    return withLedgerEdits(edits, () => matchingRows(filters, targets.search ?? "").map((row) => row.id));
  }
  if (targets.record_ids?.length) {
    const found = targets.record_ids.map((name) => ({ name, id: recordIdNamed(entity, name, edits) }));
    const unknown = found.flatMap(({ name, id }) => (id ? [] : [name]));
    if (unknown.length && action === "add-plan") throw new DemoStoreError(found.some(({ name }) => name.trim().toLowerCase() === PLACES.plans.fresh.toLowerCase()) ? NO_PLAN_ROOM : `Name the record "${PLACES.plans.fresh}": a plan is named from what it is about and its day.`, 409);
    if (unknown.length && action === "add-report") throw new DemoStoreError("There is no room for another saved report. Delete one first (delete-report).", 409);
    if (unknown.length && !isOwnKind(entity) && action === addActionOf(entity)) throw new DemoStoreError(`${cannotAdd(entity, unknown, edits)} Ask the person which.`);
    if (unknown.length) throw new DemoStoreError(`No ${entity} by ${unknown.join(", ")}. Name them as demo_query lists them.`);
    return [...new Set(found.map(({ id }) => id!))];
  }
  if (entity === "reports") throw new DemoStoreError('Name the reports in record_ids: a saved one by its name, or "New report" to save one.');
  if (isMade(entity)) throw new DemoStoreError(`Name the plans in record_ids: one by its name, or "${PLACES.plans.fresh}" to add one.`);
  if (!filters.length && !targets.search) throw new DemoStoreError(`Name the ${entity} in record_ids, by filters or by a search.`);
  return withLedgerEdits(edits, () => rowsMatching(entity, filters, targets.search ?? ""));
}

/** The ids of a kind's records its table shows under these filters and this search, read through the edits in force. */
export function rowsMatching(kind: TabledKind, filters: Omit<Filter, "id">[], search: string): string[] {
  const { tools } = modelTable(kind);
  const problems = tools.filterProblems(filters);
  if (problems.length) throw new DemoStoreError(problems.join(" "));
  return tools.matchingRows(filters, search).map((row) => riftRecordId(kind, row.id, currentLedgerEdits() as FlatEdits));
}

/** Records an agent's call on the store, keeping the last name it gave when this call gave none. */
export async function noteAgentCall(code: string, client: string | undefined, failed: boolean) {
  await updateStore(code, (record) => {
    record.agent = { at: Date.now(), ...((client ?? record.agent?.client) ? { client: client ?? record.agent?.client } : {}), ...(failed ? { failed: true } : {}) };
    return { record, result: null };
  });
}

/** Plans an agent's change and holds it for apply. Changes nothing. */
export async function previewAction(code: string, action: RiftActionId, targets: Targets, client?: string) {
  if (!isRiftAction(action)) throw new DemoStoreError(`No action ${action}. The actions are ${RIFT_ACTION_IDS.join(", ")}.`);
  const agent = await agentOn(code, client);
  notBlocked(agent, action, targets.params as ParamValues | undefined);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const { edits } = storeEdits(record);
    const { ids, params } = meant(record, edits, targets, action);
    inPlace(action, params, edits, ids);
    const plan = planOver(edits, action, ids, params);
    const skipped = skippedText(plan.skipped);
    if (!plan.ids.length) {
      return { record, result: { plan_id: null, applies_to: 0, left_alone: skipped || "none", next: ids.length ? `None of these can be ${RIFT_ACTIONS[action].done}.` : `No ${entityOf(action)} matched.` } };
    }
    const planId = randomUUID();
    record.plans[planId] = { action, ids: plan.ids, ...(params ? { params } : {}), skipped: plan.skipped, at: Date.now(), seen: record.events.length, client: agent.name };
    return {
      record,
      result: {
        plan_id: planId,
        action: RIFT_ACTIONS[action].label,
        applies_to: plan.ids.length,
        left_alone: skipped || "none",
        effect: RIFT_ACTIONS[action].effect?.(plan.ids.length) ?? null,
        destructive: Boolean(RIFT_ACTIONS[action].destructive),
        will: readoutText(readout(edits, plan, "will")),
        ...(entityOf(action) === "orders" ? { order_ids: plan.ids.slice(0, 50) } : { record_ids: plan.ids.slice(0, 50) }),
        next: applyNext(agent, permissionsFor(action, params), "call demo_apply with this plan_id"),
      },
    };
  });
  return result;
}

/** One step of an agent's sequence: an action and the orders it means. */
export type SequenceTargets = Targets & { action: RiftActionId };

/** The most steps an agent's sequence may have, as the page's chat allows. */
export const MAX_SEQUENCE_STEPS = 4;

/** Plans an agent's sequence over the store's orders, each step over the orders as the ones before leave them, and holds it for apply. Changes nothing. */
export async function previewSequence(code: string, steps: SequenceTargets[], client?: string) {
  if (steps.length < 2 || steps.length > MAX_SEQUENCE_STEPS) throw new DemoStoreError(`A sequence has 2 to ${MAX_SEQUENCE_STEPS} steps. For one change, give action instead of steps.`);
  for (const step of steps) if (!isRiftAction(step.action)) throw new DemoStoreError(`No action ${step.action}. The actions are ${RIFT_ACTION_IDS.join(", ")}.`);
  const agent = await agentOn(code, client);
  steps.forEach((step) => notBlocked(agent, step.action, step.params));
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const { edits } = storeEdits(record);
    /* Each step names, checks and changes its records as the steps before it leave them. */
    let after = edits;
    const plans = steps.map((step) => {
      const { ids, params } = meant(record, after, step, step.action);
      inPlace(step.action, params, after, ids);
      const plan = planOver(after, step.action, ids, params);
      after = applyChange(plan, baseValues, after).edits;
      return plan;
    });
    const readouts = sequenceReadouts(plans, valuesIn(edits), "will");
    const described = plans.map((plan, at) => ({ action: RIFT_ACTIONS[plan.action].label, applies_to: plan.ids.length, left_alone: skippedText(plan.skipped) || "none", ...(plan.ids.length ? { will: readoutText(readouts[at]) } : {}) }));
    if (!plans.some((plan) => plan.ids.length)) return { record, result: { plan_id: null, steps: described, next: "None of the steps would change anything." } };
    const planId = randomUUID();
    const all = [...new Set(plans.flatMap((plan) => plan.ids))];
    record.plans[planId] = { action: plans[0].action, ids: all, skipped: {}, at: Date.now(), seen: record.events.length, client: agent.name, steps: plans.map(({ action, ids, params }) => ({ action, ids, ...(params ? { params } : {}) })) };
    return {
      record,
      result: {
        plan_id: planId,
        steps: described,
        destructive: plans.some((plan) => RIFT_ACTIONS[plan.action].destructive),
        next: `${applyNext(agent, steps.flatMap((step) => permissionsFor(step.action, step.params)), "call demo_apply with this plan_id to make every step in order")} demo_undo takes them all back.`,
      },
    };
  });
  return result;
}

/* A sequence planned over the store's edits: the library's planSequence through the catalogue. */
function sequenceOver(edits: OrderEdits, steps: { action: RiftActionId; ids: string[]; params?: ParamValues }[]): ActionPlan[] {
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
  if (held.steps) {
    const plans = sequenceOver(edits, held.steps.map((step) => ({ action: step.action as RiftActionId, ids: step.ids, ...(step.params ? { params: step.params } : {}) })));
    const readouts = sequenceReadouts(plans, valuesIn(edits), "will");
    const before = sequenceBefore(plans, valuesIn(edits));
    return `${plans.map((plan, at) => `${RIFT_ACTIONS[plan.action].label}: ${stepText(plan, readouts[at], before[at])}`).join(", then ")}. Make these changes in the Rift demo?`;
  }
  const plan = planOver(edits, held.action as RiftActionId, held.ids, held.params);
  const { facts } = readout(edits, plan, "will");
  return `${RIFT_ACTIONS[plan.action].label}: ${countOf(plan.action, plan.ids.length)}${facts.length ? ` (${facts.map(([label, value]) => `${label}: ${value}`).join("; ")})` : ""}. Make this change in the Rift demo?`;
}

/** Whether any order a held plan changes reads differently now than at its preview: an action that would still fit it is not the change the person agreed to. */
function movedSince(record: DemoStoreRecord, held: { ids: string[]; seen: number }) {
  const then = storeEdits({ ...record, events: record.events.slice(0, held.seen) }).edits;
  const now = storeEdits(record).edits;
  return held.ids.some((id) => !sameValues({ ...baseValues(id), ...then[id] }, { ...baseValues(id), ...now[id] }));
}

/* The actions of a held plan the person still has to allow. */
const askingOf = (agent: DemoAgent, held: DemoStoreRecord["plans"][string]) => heldPermissions(held).filter((id) => !standingApproval(agent.settings.agent, RIFT_ACTIONS[id]) && !held.allowed?.includes(id));
const onlyInApp = (actions: readonly RiftActionId[]) => actions.some((id) => RIFT_ACTIONS[id].approveIn === "app");
const askFor = (agent: DemoAgent, planId: string, held: DemoStoreRecord["plans"][string], asking: RiftActionId[]) => ({ kind: "act" as const, action: held.steps ? asking[0] : held.action, actions: asking, plan: planId, client: agent.name, agent: agent.id });

/**
 * Whether an agent's own client may ask the person about a held plan. The request
 * goes to the page as well, so it is there to answer if they walk away from the
 * agent; false when only the page may answer it, or already has.
 */
export async function planAsksInClient(code: string, planId: string, client?: string): Promise<boolean> {
  const agent = await agentOn(code, client);
  const { result } = await updateStore<boolean>(code, (record) => {
    const held = record.plans[planId];
    const asking = held ? askingOf(agent, held) : [];
    if (!held || !asking.length || onlyInApp(asking) || Object.values(record.asks ?? {}).some((ask) => ask.plan === planId && ask.answer && !ask.ended)) return { record, result: false };
    settleAsk(record, askFor(agent, planId, held, asking));
    return { record, result: true };
  });
  return result;
}

/** The person said no in the agent's own client: the page's request ends with it. The preview still stands. */
export async function planDeclinedInClient(code: string, planId: string): Promise<void> {
  await updateStore(code, (record) => {
    answeredByClient(record, planId, "no");
    return { record, result: null };
  });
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
    const actions = heldPermissions(held);
    for (const action of actions) notBlocked(agent, action);
    /* What is on Ask first is asked on the person's page, a sequence as one question for all of it, unless they agreed in the agent's own app just now. */
    const settle = () => {
      const asking = askingOf(agent, held);
      if (!asking.length) return null;
      /* An action its app lets be approved only on the page is asked there whatever the client says. */
      const inClient = confirmed && !onlyInApp(asking);
      if (inClient && !answeredByClient(record, planId, "yes")) return null;
      const settled = inClient ? ({ answer: "no" } as const) : settleAsk(record, askFor(agent, planId, held, asking));
      if ("waiting" in settled)
        return { applied: false, needs_approval: true, ask_id: settled.waiting, next: `Nothing has changed. The person is being asked to allow it on their page${onlyInApp(asking) ? ", the only place this can be approved" : ""}, and it waits under Needs you in Activity there if they are away. Tell them, then call demo_apply again with the same plan_id.` };
      if (settled.answer === "no") {
        delete record.plans[planId];
        return { applied: false, declined: true, next: "The person said no, so nothing changed. Do not ask again unless they bring it up." };
      }
      held.allowed = [...(held.allowed ?? []), ...asking];
      return null;
    };
    const approvedFor = ({ action, params }: ActionPlan): Approved => (permissionsFor(action, params).every((id) => standingApproval(agent.settings.agent, RIFT_ACTIONS[id])) ? "always" : "once");
    if (held.steps) {
      /* A sequence applies whole or not at all: every step must still change the orders it did at the preview. */
      const plans = sequenceOver(edits, held.steps.map((step) => ({ action: step.action as RiftActionId, ids: step.ids, ...(step.params ? { params: step.params } : {}) })));
      if (movedSince(record, held) || plans.some((plan, index) => plan.ids.length !== held.steps![index].ids.length)) {
        delete record.plans[planId];
        throw new DemoStoreError("These records changed since the preview, so nothing was applied. Preview the sequence again.", 409);
      }
      const stopped = settle();
      if (stopped) return { record, result: stopped };
      const group = randomUUID();
      const did = plans.filter((plan) => plan.ids.length).map((plan) => {
        record.events.push({ kind: "change", id: randomUUID(), approved: approvedFor(plan), action: plan.action, ids: plan.ids, ...(plan.params ? { params: plan.params } : {}), source: "mcp", client: agent.name, at: Date.now(), group });
        return `${countOf(plan.action, plan.ids.length)} ${RIFT_ACTIONS[plan.action].done}`;
      });
      delete record.plans[planId];
      const result = { applied: true, change_id: group, did, next: "It shows on the page now, where the person can undo it. demo_undo with this change_id reverses every step." };
      keepResult(record, planId, result);
      return { record, result };
    }
    const plan = planOver(edits, held.action as RiftActionId, held.ids, held.params);
    if (movedSince(record, held) || plan.ids.length !== held.ids.length) {
      delete record.plans[planId];
      throw new DemoStoreError("These records changed since the preview, so nothing was applied. Preview the change again.", 409);
    }
    const stopped = settle();
    if (stopped) return { record, result: stopped };
    const id = randomUUID();
    record.events.push({ kind: "change", id, approved: approvedFor(plan), action: plan.action, ids: plan.ids, ...(plan.params ? { params: plan.params } : {}), source: "mcp", client: agent.name, at: Date.now() });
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
    for (const event of undone) notBlocked(agent, event.action, event.params);
    const ids = [...new Set(undone.flatMap((event) => Object.keys(applied.get(event.id)!.written)))];
    const before = ids.map((id) => valuesIn(edits)(id) ?? {});
    const kept = record.events.length;
    for (const event of undone) record.events.push({ kind: "undo", id: randomUUID(), change: event.id, source: "mcp", client: agent.name, at: Date.now() });
    const after = replayChanges(changesOf(record), baseValues).edits;
    if (ids.every((id) => sameValues(valuesIn(edits)(id) ?? {}, valuesIn(after)(id) ?? {}))) {
      record.events.length = kept;
      throw new DemoStoreError("Everything it changed has been changed again since, so undoing it would put nothing back. Undo the later change first.", 409);
    }
    const madeBy = latest.source === "mcp" ? (latest.client ?? "an agent") : latest.source === "chat" ? "the page's chat" : "the person, on the page";
    const change = undone.map((event) => `${countOf(event.action, event.ids.length)} ${RIFT_ACTIONS[event.action].done}`).reverse().join(", then ");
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
