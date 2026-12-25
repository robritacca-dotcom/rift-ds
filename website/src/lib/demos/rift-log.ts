/**
 * The Rift demo's change log as the framework's activity lines (`AppLogEntry`,
 * rift-ds/app), newest first: what the bell's panel and the Activity page list,
 * worded by the changes' own readouts. Apart from log.ts, which knows every
 * demo's, so the bell on each page loads no other demo's records. Client-safe.
 */

import type { AppLogEntry } from "rift-ds/app/server";
import { demoById } from "@/data/demos";
import { RIFT_ACTIONS, countOf, entityOf, orderFacts, readoutFor, replayChanges, undoReadoutFor, type ActionReadout, type ChangeEvent, type RiftActionId } from "@/lib/order-actions";
import { activityOf } from "./engine/activity";
import type { RecordEvent } from "./engine/records";
import { recordNow, seededValues, type FlatEdits, type RiftEntity } from "./rift-catalogue";

const ASSISTANT = "Rift AI";

/* A line's words never change once written, and each reads the orders as they stood, so they are worked out once. */
const worded = new Map<string, ActionReadout>();
const MAX_WORDED = 1000;

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
/** The line an undo writes, from the change's own sentence. */
export const undidLine = (summary: string) => `Undid: ${lowerFirst(summary)}`;

const AREAS: Readonly<Record<RiftEntity, string>> = { orders: "Orders", products: "Products", customers: "Customers", storefronts: "Storefronts", accounts: "Accounts", reports: "Reports", plans: "Calendar" };
/* The feature a change was to, by the Permissions page's own names; a sequence over several is named by its first. */
export const areaOf = (actions: readonly RiftActionId[]) => AREAS[entityOf(actions[0])];

/** A line of the log. Changes made in one go are one line, whose `steps` say what each did. */
export type RiftLogEntry = AppLogEntry & { steps?: { title: string; facts: { label: string; value: string }[] }[] };

export function riftLog(events: readonly ChangeEvent[]): RiftLogEntry[] {
  const person = demoById("rift")!.roles[0].person;
  const lines = activityOf(events as readonly RecordEvent[], { entities: ["orders"], valuesOf: (_entity, id) => seededValues(id), apply: (action, values, params) => RIFT_ACTIONS[action as RiftActionId].apply(values, params) });
  return lines
    .map((line): RiftLogEntry => {
      const made = events.filter((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && (event.group ?? event.id) === line.change);
      let readout = worded.get(line.id);
      if (!readout) {
        const ids = [...new Set(made.flatMap((event) => event.ids))];
        const at = (count: number, of = ids) => {
          const { edits } = replayChanges(events.slice(0, count), seededValues);
          return of.map((id) => recordNow(id, edits as FlatEdits) ?? {});
        };
        /* Each step read over the records as the ones before it left them, so a line says what each did. */
        const did = made.map((event) => readoutFor({ action: event.action, ids: event.ids, skipped: {}, ...(event.params ? { params: event.params } : {}) }, at(events.indexOf(event), event.ids)));
        const summary = did.map((step, index) => (index ? lowerFirst(step.summary) : step.summary)).join(", then ");
        const orders = orderFacts(at(line.before).filter((values) => "orderId" in values));
        const steps = made.map((event) => [RIFT_ACTIONS[event.action].label, countOf(event.action, event.ids.length)] as [string, string]);
        const facts = line.kind === "undo" ? undoReadoutFor(at(line.before), at(line.after)).facts : made.length === 1 ? did[0].facts : steps;
        readout = { title: summary, summary, facts: [...facts, ...orders], ...(line.kind === "change" && did.length > 1 ? { steps: did.map(({ summary: title, facts }) => ({ title, facts })) } : {}) };
        if (worded.size >= MAX_WORDED) worded.clear();
        worded.set(line.id, readout);
      }
      return {
        id: line.kind === "undo" ? line.id : line.change,
        action: line.action,
        title: line.kind === "undo" ? undidLine(readout.summary) : readout.summary,
        at: new Date(line.at).toISOString(),
        person,
        source: line.source === "bar" ? "page" : line.source === "chat" ? "assistant" : "agent",
        ...(line.source === "bar" ? {} : { client: line.source === "chat" ? ASSISTANT : (line.client ?? "Your agent") }),
        ...(line.source !== "bar" && line.approved ? { permission: line.approved } : {}),
        facts: readout.facts.map(([label, value]) => ({ label, value })),
        ...(readout.steps ? { steps: readout.steps.map(({ title, facts }) => ({ title, facts: facts.map(([label, value]) => ({ label, value })) })) } : {}),
        ...(line.kind === "change" && !line.stands ? { undone: true } : {}),
        ...(line.kind === "undo" ? { undoes: line.change } : {}),
        category: areaOf(made.map((event) => event.action)),
        undoable: line.kind === "change" && line.stands,
      };
    })
    .reverse();
}

/** How long a change made in the visit can be undone from a list: after a day the business has moved on. */
export const UNDO_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * The changes an Undo still makes sense for, by the id their line has: made within
 * the last day, still standing, and with nothing newer that stands on any record
 * they touched. An older one is history: taking it back would undo less than it
 * says, or cut across what was done since.
 */
export function undoableChanges(events: readonly ChangeEvent[], now: number): ReadonlySet<string> {
  return new Set([...undoStates(events, now)].flatMap(([line, { undo }]) => (undo === "yes" ? [line] : [])));
}

/** Every change that stands, by the id its line has: whether an Undo still makes sense, and the later changes in its way when it does not. */
export function undoStates(events: readonly ChangeEvent[], now: number): ReadonlyMap<string, { undo: "yes" | "too-old" | "changed-since"; after: string[] }> {
  const undone = new Set(events.flatMap((event) => (event.kind === "undo" ? [event.change] : [])));
  const lines = new Map<string, { at: number; after: Set<string> }>();
  const touchedSince = new Map<string, string[]>();
  for (const event of [...events].reverse()) {
    if (event.kind !== "change") continue;
    const line = event.group ?? event.id;
    if (undone.has(event.id) || undone.has(line)) continue;
    const held = lines.get(line) ?? { at: event.at, after: new Set<string>() };
    held.at = Math.min(held.at, event.at);
    for (const id of event.ids) {
      const since = touchedSince.get(id) ?? [];
      for (const later of since) if (later !== line) held.after.add(later);
      if (!since.includes(line)) touchedSince.set(id, [...since, line]);
    }
    lines.set(line, held);
  }
  return new Map([...lines].map(([line, { at, after }]) => [line, { undo: now - at >= UNDO_WINDOW_MS ? "too-old" : after.size ? "changed-since" : "yes", after: [...after] }]));
}
