/**
 * Fernwork Studio's operations over a demo store (lib/demos/store.ts), for every
 * caller that changes it: the page (app/api/demos/store), Rift AI's requests
 * (read through the store's log) and an agent over MCP (lib/demos/mcp.ts). The
 * Rift demo's are lib/demos/rift.ts; the two share the store, the guardrails and
 * the MCP tools, and differ only in their records.
 *
 * A store keeps the log, never values: each entry is an action, the invoices it
 * acted on and its params as the validator left them (ids, enum values,
 * decimal strings and dates), or a payment rebuilt from its invoice and params,
 * or the undo of one. Every reader replays it over the seed
 * (lib/demos/studio/records.ts).
 *
 * An agent's change is two calls, so the person always confirms what runs: a
 * preview plans it with the one dry run every caller shares (proposeStudio) and
 * holds the plan; apply takes only the plan's id, plans it again over the store
 * as it is now, and refuses if the invoices have moved since.
 */

import { randomUUID } from "node:crypto";
import { utcToday } from "@/data/studio-ledger";
import type { ChangeSource, RecordEvent } from "@/lib/demos/engine/records";
import { modelTable } from "@/lib/model-tables";
import { demoById } from "@/data/demos";
import { accessOf, actorSettings, type AccessSettings } from "@/lib/demos/access";
import { settleAsk } from "@/lib/demos/approvals";
import { agentOn, assistantSettings } from "@/lib/demos/agents";
import { allows, makesAtOnce, standingApproval, stepFor, type Approved } from "@/lib/demos/engine/permissions";
import { skippedText } from "rift-ds/chat/actions";
import type { DataTableFilter as Filter } from "rift-ds/components/DataTable/DataTable";
import { STUDIO_ACTIONS, isStudioAction, type StudioActionId } from "./actions";
import { actionRefusal } from "./access";
import { STUDIO_RECORD_KINDS } from "./kinds";
import { withStudioEvents } from "./current";
import { actionValues, proposeStudio, sanitiseStudioEvents, standingChanges, studioChangeLog, studioEventReadout, studioLedgerAt, studioLog, studioReadout, studioUndoReadout, undoStudioChange, type StudioReadout } from "./records";
import { DemoStoreError, PLAN_TTL_MS, readStore, sameValues, keepResult, updateStore, type DemoStoreRecord } from "../store";

const eventsOf = (record: DemoStoreRecord) => record.events as RecordEvent[];
const STUDIO = demoById("studio")!;

/** Refuses an action someone may not take, in words to pass on. */
function permit(settings: AccessSettings | undefined, who: "person" | "assistant" | "agent", action: StudioActionId) {
  const refusal = actionRefusal(settings, who, action);
  if (refusal) throw new DemoStoreError(refusal, 403);
}
/** The person a change is made by or for, as the store knows them. */
const userOf = (record: DemoStoreRecord) => record.access?.role ?? STUDIO.roles[0].id;

/** The store's log as the chat, the page and an agent read it. */
export const studioStoreLog = (record: DemoStoreRecord) =>
  studioLog(utcToday(), eventsOf(record)).map(({ id, action, count, source, client, undone }) => ({ id, action, count, source, ...(client ? { client } : {}), ...(undone ? { undone } : {}) }));

/** Reads a store for an agent: its latest changes in words, and its log again as the "edits" its reads go through. */
export async function describeStudioStore(code: string, settings?: AccessSettings) {
  const record = await readStore(code);
  const access = accessOf(STUDIO.id, settings, "agent");
  const seen = studioChangeLog(utcToday(), eventsOf(record)).filter((entry) => isStudioAction(entry.action) && allows(access, Object.fromEntries(Object.keys(STUDIO_ACTIONS[entry.action].needs).map((feature) => [feature, "read" as const]))));
  return { record, log: seen, edits: eventsOf(record) };
}

const readoutText = (value: StudioReadout) => ({ title: value.title, facts: Object.fromEntries(value.facts) });

/* ------------------------------------------------------------ the page */

const CHANGE_ID = /^[A-Za-z0-9-]{8,64}$/;
const pageSource = (value: unknown): ChangeSource => (value === "chat" ? "chat" : "bar");

/* The change is named by the id the page gave it; the rest of its events take fresh ones. */
const nameFirst = (id: string) => {
  let first = true;
  return () => (first ? ((first = false), id) : randomUUID());
};

/** A log the page made before it opened a store, rebuilt rather than trusted. */
export const sanitiseStudioPageEvents = (value: unknown) => sanitiseStudioEvents(value, utcToday());

/** A change made on the page, sent as what it means: planned again here over the store's log, under the id the page gave it. */
export async function studioPageChange(code: string, input: Record<string, unknown>) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That change has no valid id.");
  if (!isStudioAction(input.action)) throw new DemoStoreError("That action does not exist.");
  const ids = Array.isArray(input.ids) ? input.ids.filter((id): id is string => typeof id === "string") : [];
  const settings = await assistantSettings(code);
  return updateStore(code, (record) => {
    const events = eventsOf(record);
    if (events.some((event) => event.id === input.id)) return { record, result: null };
    const action = input.action as StudioActionId;
    const source = pageSource(input.source);
    permit(settings, source === "chat" ? "assistant" : "person", action);
    /* A card's change says how its function was let through; always is taken only when the settings say so. */
    const approved: Approved | undefined = source === "chat" ? (standingApproval(actorSettings(settings, "assistant"), STUDIO_ACTIONS[action]) ?? "once") : undefined;
    const proposal = proposeStudio(utcToday(), events, input.action as StudioActionId, ids, input.params, { source, at: Date.now(), newId: nameFirst(input.id as string), user: userOf(record), ...(approved ? { approved } : {}) });
    if (proposal.ok && proposal.events.length) record.events.push(...proposal.events);
    return { record, result: null };
  });
}

/** An undo made on the page, of the change with this id, whole, if it still stands and nothing stands on what it made. */
export async function studioPageUndo(code: string, input: Record<string, unknown>) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That undo names no valid change.");
  const settings = await assistantSettings(code);
  return updateStore(code, (record) => {
    const made = eventsOf(record).find((event) => event.id === input.id);
    if (made && made.kind !== "undo" && isStudioAction(made.action)) permit(settings, "person", made.action);
    const undone = undoStudioChange(utcToday(), eventsOf(record), input.id as string, { source: pageSource(input.source), at: Date.now(), newId: randomUUID, user: userOf(record) });
    if (undone.ok) record.events.push(...undone.events);
    return { record, result: null };
  });
}

/* ------------------------------------------------------------ an agent */

/** The invoices an agent means: ids it named, or every invoice matching filters and a search on the Invoices table. */
export type StudioTargets = { record_ids?: string[]; order_ids?: string[]; filters?: Omit<Filter, "id">[]; search?: string; selected?: boolean; params?: Record<string, unknown> };

/** The tables an action's records come from, with an id to show and the prefix every id of theirs takes. */
const TARGET_TABLES = STUDIO_RECORD_KINDS;
/* The tables an action acts on, by its entity: time entries live on the Timesheet. */
type StudioTargetTable = keyof typeof TARGET_TABLES;
const tableOfEntity = (entity: string) => (entity === "time" ? "timesheet" : entity) as StudioTargetTable;

/** Records in words: the one by its id, or how many of their own kind. */
const named = (ids: string[]) => {
  if (ids.length === 1) return ids[0];
  const kind = Object.entries(TARGET_TABLES).find(([, { prefix }]) => ids.every((id) => id.startsWith(prefix)));
  return `${ids.length} ${kind?.[0] ?? "records"}`;
};

/** Whether the change a held plan would make now is the one its preview showed: a workflow reads more than the records it names (a client's time), so its readout is compared whole. */
function sameReadout(events: RecordEvent[], held: { action: string; ids: string[]; seen: number; params?: Record<string, unknown> }, now: StudioReadout) {
  const row = STUDIO_ACTIONS[held.action as StudioActionId];
  if (!row.then && !row.find) return true;
  const then = proposeStudio(utcToday(), events.slice(0, held.seen), row.id, held.ids, held.params ?? {}, { source: "mcp", at: 0, newId: randomUUID });
  return then.ok && JSON.stringify(then.readout) === JSON.stringify(now);
}

/** Whether any record a held plan changes reads differently now than at its preview: a person's edit in between is never written over. */
function movedSince(events: RecordEvent[], held: { action: string; ids: string[]; seen: number }) {
  const row = STUDIO_ACTIONS[held.action as StudioActionId];
  if (row.standalone) return false;
  const today = utcToday();
  const recordsAt = (log: RecordEvent[]) => new Map((studioLedgerAt(today, log)[row.entity as "time"] as Parameters<typeof actionValues>[0][]).map((record) => [record.id, actionValues(record, today)]));
  const then = recordsAt(events.slice(0, held.seen));
  const now = recordsAt(events);
  return held.ids.some((id) => !sameValues(then.get(id) ?? {}, now.get(id) ?? {}));
}

function resolveTargets(events: RecordEvent[], action: StudioActionId, targets: StudioTargets, page: DemoStoreRecord["page"], settings: AccessSettings | undefined): string[] {
  /* The table of the records the action acts on: invoices, estimates, or the clients a new document is drafted for. */
  /* An action on no record (add an expense) takes none. */
  if (STUDIO_ACTIONS[action].standalone) return [];
  const table = tableOfEntity(STUDIO_ACTIONS[action].entity);
  const { example, prefix } = TARGET_TABLES[table];
  if (targets.order_ids?.length) throw new DemoStoreError(`Fernwork Studio has invoices, estimates and clients, not orders: name them in record_ids, as ${example}.`);
  if (targets.record_ids?.length) return [...new Set(targets.record_ids.filter((id) => typeof id === "string"))];
  if (targets.selected) {
    /* The rows the person ticked, as the page last reported them, of the action's own kind. */
    const ticked = (page?.selected ?? []).filter((id) => id.startsWith(prefix));
    if (!ticked.length) throw new DemoStoreError(`No ${table} are ticked on the person's page: name them in record_ids, or by filters and a search.`);
    return ticked;
  }
  const filters = targets.filters ?? [];
  /* A workflow that finds its own records is named by its params alone. */
  if (!filters.length && !targets.search && STUDIO_ACTIONS[action].find) return [];
  if (!filters.length && !targets.search) throw new DemoStoreError(`Name the ${table}: record_ids, or filters and a search on the ${table} table.`);
  return withStudioEvents(events, () => {
    const tools = modelTable(table).tools;
    const problems = tools.filterProblems(filters);
    if (problems.length) throw new DemoStoreError(problems.join(" "));
    return tools.matchingRows(filters, targets.search ?? "").map((row) => row.id);
  }, { settings, who: "agent" });
}

/** Plans an agent's change and holds it for apply. Changes nothing. */
export async function previewStudio(code: string, action: string, targets: StudioTargets, client?: string) {
  const agent = await agentOn(code, client);
  if (!isStudioAction(action)) throw new DemoStoreError(`No action ${action}.`);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const events = eventsOf(record);
    permit(agent.settings, "agent", action);
    const ids = resolveTargets(events, action, targets, record.page, agent.settings);
    if (!ids.length && !STUDIO_ACTIONS[action].standalone && !STUDIO_ACTIONS[action].find) return { record, result: { plan_id: null, applies_to: 0, left_alone: "none", next: "Nothing matched." } };
    const proposal = proposeStudio(utcToday(), events, action, ids, targets.params ?? {}, { source: "mcp", client: agent.name, at: Date.now(), newId: randomUUID });
    if (!proposal.ok) throw new DemoStoreError(proposal.problems.join(" "));
    const row = STUDIO_ACTIONS[action];
    const left = skippedText(proposal.skipped);
    if (!proposal.ids.length) return { record, result: { plan_id: null, applies_to: 0, left_alone: left || "none", next: `None of these can be ${row.done}.` } };
    const planId = randomUUID();
    record.plans[planId] = { action, ids: proposal.ids, skipped: proposal.skipped, params: proposal.params, at: Date.now(), seen: events.length, client: agent.name };
    return {
      record,
      result: {
        plan_id: planId,
        action: row.label,
        applies_to: proposal.ids.length,
        left_alone: left || "none",
        effect: row.effect?.(proposal.ids.length) ?? null,
        destructive: row.destructive,
        will: readoutText(proposal.readout),
        record_ids: proposal.ids.slice(0, 50),
        params: proposal.params,
        next: standingApproval(actorSettings(agent.settings, "agent"), row)
          ? "Nothing has changed yet. The person always allows this action, so do not ask them: call demo_apply with this plan_id now, then tell them what changed."
          : "Nothing has changed yet. Tell the person what will change, then call demo_apply with this plan_id: their page shows them the change to confirm, and the call waits for their answer.",
      },
    };
  });
  return result;
}

/** A held plan in a sentence, for a client's own confirm before demo_apply runs. */
export async function studioPlanSummary(code: string, planId: string): Promise<string | null> {
  const record = await readStore(code);
  const held = record.plans[planId];
  if (!held || Date.now() - held.at > PLAN_TTL_MS || !isStudioAction(held.action)) return null;
  const proposal = proposeStudio(utcToday(), eventsOf(record), held.action, held.ids, held.params ?? {}, { source: "mcp", at: Date.now(), newId: randomUUID });
  if (!proposal.ok) return null;
  const { facts } = proposal.readout;
  return `${STUDIO_ACTIONS[held.action].label}: ${named(proposal.ids)}${facts.length ? ` (${facts.map(([label, value]) => `${label}: ${value}`).join("; ")})` : ""}. Make this change in Fernwork Studio?`;
}

/**
 * Applies a previewed change, if the invoices are still as the preview found
 * them and the person lets the agent use this function: always allowed,
 * confirmed in the agent's own app (`confirmed`,
 * which the server saw itself), or answered on their page. Otherwise it changes
 * nothing and returns the ask now waiting for them.
 */
export async function applyStudio(code: string, planId: string, client: string | undefined, confirmed = false) {
  const agent = await agentOn(code, client);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    /* Asked again, as after a dropped connection: the first answer, and no second change. */
    const again = record.results?.[planId];
    if (again) return { record, result: again };
    const held = record.plans[planId];
    if (!held || Date.now() - held.at > PLAN_TTL_MS || !isStudioAction(held.action)) throw new DemoStoreError("That preview has expired or was already applied. Preview the change again.", 410);
    const events = eventsOf(record);
    permit(agent.settings, "agent", held.action);
    const standing = standingApproval(actorSettings(agent.settings, "agent"), STUDIO_ACTIONS[held.action]);
    const step = stepFor(actorSettings(agent.settings, "agent"), STUDIO_ACTIONS[held.action], { from: "agent", allowedOnce: confirmed });
    const before = studioLedgerAt(utcToday(), events);
    const proposal = proposeStudio(utcToday(), events, held.action, held.ids, held.params ?? {}, { source: "mcp", client: agent.name, at: Date.now(), newId: randomUUID, user: userOf(record), approved: standing ?? "once" });
    if (!proposal.ok || proposal.ids.length !== held.ids.length || movedSince(events, held) || !sameReadout(events, held, proposal.readout)) throw new DemoStoreError("These records changed since the preview, so nothing was applied. Preview the change again.", 409);
    if (step.step === "ask") {
      const settled = settleAsk(record, { kind: "act", action: held.action, plan: planId, client: agent.name, agent: agent.id });
      if ("waiting" in settled)
        return { record, result: { applied: false, needs_approval: true, ask_id: settled.waiting, next: "Nothing has changed. The person is being asked to confirm it on their page. Tell them, then call demo_apply again with the same plan_id." } };
      if (settled.answer === "no") {
        delete record.plans[planId];
        return { record, result: { applied: false, declined: true, next: "The person said no, so nothing changed. Do not ask again unless they bring it up." } };
      }
    }
    delete record.plans[planId];
    record.events.push(...proposal.events);
    const result = {
        applied: true,
        change_id: proposal.events[0].id,
        did: readoutText(studioReadout(held.action, proposal.ids, proposal.params, before, proposal.after, proposal.skipped, "did")),
        next: "It shows on the person's page now, where they can undo it. demo_undo with this change_id reverses it.",
      };
    keepResult(record, planId, result);
    return { record, result };
  });
  return result;
}

/** Undoes the change named, or the store's latest that still stands, whoever made it. Named and asked again, it answers the same and never takes back a second. It goes back whole (an accepted estimate and the invoice it drafted go back together). */
export async function undoStudio(code: string, client: string | undefined, change_id?: string) {
  const agent = await agentOn(code, client);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const again = change_id ? record.results?.[`undo:${change_id}`] : undefined;
    if (again) return { record, result: again };
    const events = eventsOf(record);
    /* A change of several events is named by its first, or by the group they share. */
    const named_ = change_id ? events.find((event) => event.id === change_id) : undefined;
    const standing = standingChanges(utcToday(), events);
    const latest = change_id ? standing.find((change) => change.id === change_id || (named_ && "group" in named_ && named_.group === change.id)) : standing.at(-1);
    if (!latest) throw new DemoStoreError(change_id ? "No change by that change_id still stands, so nothing was undone." : "There is no change to undo.", 409);
    if (isStudioAction(latest.action)) permit(agent.settings, "agent", latest.action);
    const undone = undoStudioChange(utcToday(), events, latest.id, { source: "mcp", client: agent.name, at: Date.now(), newId: randomUUID, user: userOf(record) });
    if (!undone.ok) throw new DemoStoreError(undone.problem, 409);
    const before = studioLedgerAt(utcToday(), events);
    record.events.push(...undone.events);
    const after = studioLedgerAt(utcToday(), eventsOf(record));
    const madeBy = latest.source === "mcp" ? (latest.client ?? "an agent") : latest.source === "chat" ? "the person, on Rift AI's card" : "the person, on the page";
    const change = studioEventReadout(utcToday(), events, latest.id)?.title || `${named(undone.ids)} ${STUDIO_ACTIONS[latest.action as StudioActionId]?.done ?? latest.action}`;
    const result = { undone: true, change, made_by: madeBy, now: readoutText(studioUndoReadout(undone.ids, before, after)) };
    keepResult(record, `undo:${change_id ?? latest.id}`, result);
    return { record, result };
  });
  return result;
}

/** The studio's several-step changes are its workflows, each one action; any other run of steps is taken one at a time. */
export async function previewStudioSequence(): Promise<never> {
  throw new DemoStoreError("Fernwork Studio takes one change at a time: preview each with action, and apply it before the next. Its workflows (chase-overdue, bill-time, invoice-deposit) are single actions that make several changes together.");
}

/** Whether a held plan is one the agent may make with nothing asked. */
export async function studioPlanMakesAtOnce(code: string, planId: string, client?: string): Promise<boolean> {
  const held = (await readStore(code)).plans[planId];
  if (!held || !isStudioAction(held.action)) return false;
  return makesAtOnce(actorSettings((await agentOn(code, client)).settings, "agent"), STUDIO_ACTIONS[held.action], { from: "agent" });
}
