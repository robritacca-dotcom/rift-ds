/**
 * A demo's change log as the framework's activity lines (`AppLogEntry`,
 * rift-ds/app): what the Activity page lists, newest first, worked out from the
 * demo's own log of changes and worded by its own readouts. One function for
 * each demo, by its registry id. Client-safe.
 */

import type { AppLogEntry } from "rift-ds/app/server";
import { demoById } from "@/data/demos";
import { ledgerRows } from "@/data/order-ledger";
import { utcToday } from "@/data/studio-ledger";
import { ORDER_ACTIONS, readoutFor, replayChanges, undoReadoutFor, withEdit, type ActionReadout, type ChangeEvent, type OrderActionId } from "@/lib/order-actions";
import { activityOf } from "./engine/activity";
import type { RecordEvent } from "./engine/records";
import { studioLedgerAt } from "./studio/records";
import { activityIn } from "./studio/tables";

const ASSISTANT = "Rift AI";

let byId: Map<string, Record<string, unknown>> | null = null;
const baseValues = (id: string) => (byId ??= new Map(ledgerRows().map((row) => [row.id, row.values]))).get(id);

/* A line's words never change once written, and each reads the orders as they stood, so they are worked out once. */
const worded = new Map<string, ActionReadout>();
const MAX_WORDED = 1000;

function riftLog(events: readonly ChangeEvent[]): AppLogEntry[] {
  const person = demoById("rift")!.roles[0].person;
  const lines = activityOf(events as readonly RecordEvent[], { entities: ["orders"], valuesOf: (_entity, id) => baseValues(id), apply: (action, values) => ORDER_ACTIONS[action as OrderActionId].apply(values) });
  return lines
    .map((line): AppLogEntry => {
      const made = events.filter((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && (event.group ?? event.id) === line.change);
      const did = `${made.map((event) => `${event.ids.length.toLocaleString("en-US")} ${event.ids.length === 1 ? "order" : "orders"} ${ORDER_ACTIONS[event.action].done}`).join(", then ")}`;
      let readout = worded.get(line.id);
      if (!readout) {
        const ids = [...new Set(made.flatMap((event) => event.ids))];
        const at = (count: number) => {
          const { edits } = replayChanges(events.slice(0, count), baseValues);
          return ids.map((id) => withEdit(baseValues(id) ?? {}, edits[id]));
        };
        const steps = made.map((event) => [ORDER_ACTIONS[event.action].label, `${event.ids.length.toLocaleString("en-US")} ${event.ids.length === 1 ? "order" : "orders"}`] as [string, string]);
        readout = line.kind === "undo" ? undoReadoutFor(at(line.before), at(line.after)) : made.length === 1 ? readoutFor({ action: made[0].action, ids, skipped: {} }, at(line.before)) : { title: did, facts: steps };
        if (worded.size >= MAX_WORDED) worded.clear();
        worded.set(line.id, readout);
      }
      return {
        id: line.kind === "undo" ? line.id : line.change,
        action: line.action,
        title: line.kind === "undo" ? `Undid: ${did}` : did,
        at: new Date(line.at).toISOString(),
        person,
        source: line.source === "bar" ? "page" : line.source === "chat" ? "assistant" : "agent",
        ...(line.source === "bar" ? {} : { client: line.source === "chat" ? ASSISTANT : (line.client ?? "Your agent") }),
        ...(line.source !== "bar" && line.approved ? { permission: line.approved } : {}),
        facts: readout.facts.map(([label, value]) => ({ label, value })),
        ...(line.kind === "change" && !line.stands ? { undone: true } : {}),
        ...(line.kind === "undo" ? { undoes: line.change } : {}),
        category: "Orders",
        undoable: line.kind === "change" && line.stands,
      };
    })
    .reverse();
}

function studioLog(events: readonly RecordEvent[]): AppLogEntry[] {
  return activityIn(studioLedgerAt(utcToday(), events))
    .map((row): AppLogEntry => {
      const source = row.through === "The page" ? "page" : row.through === ASSISTANT ? "assistant" : "agent";
      return {
        id: row.state === "undo" ? row.id : row.name,
        action: row.action,
        title: row.change,
        at: row.at,
        person: row.person,
        source,
        ...(source === "page" ? {} : { client: row.through }),
        ...(row.allowed ? { permission: row.allowed === "Always allowed" ? "always" : "once" } : {}),
        facts: row.facts.map(([label, value]) => ({ label, value })),
        ...(row.state === "undone" ? { undone: true } : {}),
        ...(row.state === "undo" ? { undoes: row.name } : {}),
        category: row.area.includes(", ") ? "General" : row.area,
        undoable: row.state === "stands",
      };
    })
    .reverse();
}

const LOGS: Readonly<Record<string, (events: readonly RecordEvent[]) => AppLogEntry[]>> = { rift: (events) => riftLog(events as readonly ChangeEvent[]), studio: studioLog };

/** A demo's activity, newest first. A demo with no row here fails by name rather than reading another's. */
export function demoLog(id: string, events: readonly RecordEvent[]): AppLogEntry[] {
  if (!LOGS[id]) throw new Error(`The demo "${id}" has no activity lines in lib/demos/log.ts.`);
  return LOGS[id](events);
}
