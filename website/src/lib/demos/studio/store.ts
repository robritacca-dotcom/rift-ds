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
import { replayRecords, type ChangeSource, type RecordEvent } from "@/lib/demos/engine/records";
import { modelTable } from "@/lib/model-tables";
import { skippedText } from "rift-ds/chat/actions";
import type { DataTableFilter as Filter } from "rift-ds/components/DataTable/DataTable";
import { STUDIO_ACTIONS, isStudioAction, type StudioActionId } from "./actions";
import { withStudioEvents } from "./current";
import { proposeStudio, sanitiseStudioEvents, studioLedgerAt, studioLog, studioModel, studioReadout, studioUndoReadout, touchedBy, type StudioReadout } from "./records";
import { studioLedger } from "@/data/studio-ledger";
import { DemoStoreError, PLAN_TTL_MS, readStore, updateStore, type DemoStoreRecord } from "../store";

const eventsOf = (record: DemoStoreRecord) => record.events as RecordEvent[];

/** The store's log as the chat, the page and an agent read it. */
export const studioStoreLog = (record: DemoStoreRecord) =>
  studioLog(utcToday(), eventsOf(record)).map(({ id, action, count, source, client, undone }) => ({ id, action, count, source, ...(client ? { client } : {}), ...(undone ? { undone } : {}) }));

/** Reads a store for an agent: its log, and its log again as the "edits" its reads go through. */
export async function describeStudioStore(code: string) {
  const record = await readStore(code);
  return { record, log: studioStoreLog(record), edits: eventsOf(record) };
}

const readoutText = (value: StudioReadout) => ({ title: value.title, facts: Object.fromEntries(value.facts) });
const named = (ids: string[]) => (ids.length === 1 ? ids[0] : `${ids.length} invoices`);

/* ------------------------------------------------------------ the page */

const CHANGE_ID = /^[A-Za-z0-9-]{8,64}$/;
const pageSource = (value: unknown): ChangeSource => (value === "chat" ? "chat" : "bar");

/** A log the page made before it opened a store, rebuilt rather than trusted. */
export const sanitiseStudioPageEvents = (value: unknown) => sanitiseStudioEvents(value, utcToday());

/** A change made on the page, sent as what it means: planned again here over the store's log, under the id the page gave it. */
export async function studioPageChange(code: string, input: Record<string, unknown>) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That change has no valid id.");
  if (!isStudioAction(input.action)) throw new DemoStoreError("That action does not exist.");
  const ids = Array.isArray(input.ids) ? input.ids.filter((id): id is string => typeof id === "string") : [];
  return updateStore(code, (record) => {
    const events = eventsOf(record);
    if (events.some((event) => event.id === input.id)) return { record, result: null };
    const proposal = proposeStudio(utcToday(), events, input.action as StudioActionId, ids, input.params, { source: pageSource(input.source), at: Date.now(), newId: () => input.id as string });
    if (proposal.ok && proposal.events.length) record.events.push(...proposal.events);
    return { record, result: null };
  });
}

/** An undo made on the page, of the change with this id, if it still stands. */
export async function studioPageUndo(code: string, input: Record<string, unknown>) {
  if (typeof input.id !== "string" || !CHANGE_ID.test(input.id)) throw new DemoStoreError("That undo names no valid change.");
  return updateStore(code, (record) => {
    const { applied } = replayRecords(eventsOf(record), studioModel(studioLedger(utcToday())));
    if (applied.has(input.id as string)) record.events.push({ kind: "undo", id: randomUUID(), change: input.id as string, source: pageSource(input.source), at: Date.now() });
    return { record, result: null };
  });
}

/* ------------------------------------------------------------ an agent */

/** The invoices an agent means: ids it named, or every invoice matching filters and a search on the Invoices table. */
export type StudioTargets = { record_ids?: string[]; order_ids?: string[]; filters?: Omit<Filter, "id">[]; search?: string; selected?: boolean; params?: Record<string, unknown> };

function resolveTargets(events: RecordEvent[], targets: StudioTargets): string[] {
  if (targets.order_ids?.length) throw new DemoStoreError("Fernwork Studio has invoices, not orders: name them in record_ids, as INV-0142.");
  if (targets.record_ids?.length) return [...new Set(targets.record_ids.filter((id) => typeof id === "string"))];
  if (targets.selected) throw new DemoStoreError("The studio's tables have no ticked rows: name the invoices in record_ids, or by filters and a search.");
  const filters = targets.filters ?? [];
  if (!filters.length && !targets.search) throw new DemoStoreError("Name the invoices: record_ids, or filters and a search on the invoices table.");
  const tools = modelTable("invoices").tools;
  const problems = tools.filterProblems(filters);
  if (problems.length) throw new DemoStoreError(problems.join(" "));
  return withStudioEvents(events, () => tools.matchingRows(filters, targets.search ?? "").map((row) => row.id));
}

/** Plans an agent's change and holds it for apply. Changes nothing. */
export async function previewStudio(code: string, action: string, targets: StudioTargets, client?: string) {
  if (!isStudioAction(action)) throw new DemoStoreError(`No action ${action}.`);
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const events = eventsOf(record);
    const ids = resolveTargets(events, targets);
    if (!ids.length) return { record, result: { plan_id: null, applies_to: 0, left_alone: "none", next: "No invoices matched." } };
    const proposal = proposeStudio(utcToday(), events, action, ids, targets.params ?? {}, { source: "mcp", ...(client ? { client } : {}), at: Date.now(), newId: randomUUID });
    if (!proposal.ok) throw new DemoStoreError(proposal.problems.join(" "));
    const row = STUDIO_ACTIONS[action];
    const left = skippedText(proposal.skipped);
    if (!proposal.ids.length) return { record, result: { plan_id: null, applies_to: 0, left_alone: left || "none", next: `None of these invoices can be ${row.done}.` } };
    const planId = randomUUID();
    record.plans[planId] = { action, ids: proposal.ids, skipped: proposal.skipped, params: proposal.params, at: Date.now(), ...(client ? { client } : {}) };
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
        invoice_ids: proposal.ids.slice(0, 50),
        params: proposal.params,
        next: "Nothing has changed. Show the person what will change; demo_apply with this plan_id makes it once they agree.",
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

/** Applies a previewed change, if the invoices are still as the preview found them. */
export async function applyStudio(code: string, planId: string, client: string | undefined) {
  const { result } = await updateStore<Record<string, unknown>>(code, (record) => {
    const held = record.plans[planId];
    if (!held || Date.now() - held.at > PLAN_TTL_MS || !isStudioAction(held.action)) throw new DemoStoreError("That preview has expired or was already applied. Preview the change again.", 410);
    const events = eventsOf(record);
    const before = studioLedgerAt(utcToday(), events);
    const proposal = proposeStudio(utcToday(), events, held.action, held.ids, held.params ?? {}, { source: "mcp", ...(client ? { client } : {}), at: Date.now(), newId: randomUUID });
    delete record.plans[planId];
    if (!proposal.ok || proposal.ids.length !== held.ids.length) throw new DemoStoreError("These invoices changed since the preview, so nothing was applied. Preview the change again.", 409);
    record.events.push(...proposal.events);
    return {
      record,
      result: {
        applied: true,
        change_id: proposal.events[0].id,
        did: readoutText(studioReadout(held.action, proposal.ids, proposal.params, before, proposal.after, proposal.skipped, "did")),
        next: "It shows on the person's page now, where they can undo it. demo_undo reverses it.",
      },
    };
  });
  return result;
}

/** Undoes the store's latest change that still stands, whoever made it; a step of a sequence takes its whole sequence back. */
export async function undoStudio(code: string, client: string | undefined) {
  const { result } = await updateStore(code, (record) => {
    const events = eventsOf(record);
    const { applied } = replayRecords(events, studioModel(studioLedger(utcToday())));
    type Made = Exclude<RecordEvent, { kind: "undo" }>;
    const standing = (event: RecordEvent): event is Made => event.kind !== "undo" && applied.has(event.id);
    const latest = [...events].reverse().find(standing);
    if (!latest) throw new DemoStoreError("There is no change to undo.", 409);
    const undone: Made[] = latest.group ? events.filter(standing).filter((event) => event.group === latest.group).reverse() : [latest];
    const ids = [...new Set(undone.flatMap(touchedBy))];
    const before = studioLedgerAt(utcToday(), events);
    for (const event of undone) record.events.push({ kind: "undo", id: randomUUID(), change: event.id, source: "mcp", ...(client ? { client } : {}), at: Date.now() });
    const after = studioLedgerAt(utcToday(), eventsOf(record));
    const madeBy = latest.source === "mcp" ? (latest.client ?? "an agent") : latest.source === "chat" ? "the person, on Rift AI's card" : "the person, on the page";
    const change = undone.map((event) => `${named(touchedBy(event))} ${STUDIO_ACTIONS[event.action as StudioActionId]?.done ?? event.action}`).reverse().join(", then ");
    return { record, result: { undone: true, change, made_by: madeBy, now: readoutText(studioUndoReadout(ids, before, after)) } };
  });
  return result;
}

/** Several changes in one plan come with the studio's workflows (plans/studio-demo.md, Phase 3); until then, one at a time. */
export async function previewStudioSequence(): Promise<never> {
  throw new DemoStoreError("Fernwork Studio takes one change at a time for now: preview each with action, and apply it before the next.");
}
