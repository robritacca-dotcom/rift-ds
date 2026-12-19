/**
 * The activity log: every change a visit has made, as a person reads it back.
 * It is worked out from the records engine's own log (engine/records.ts), the
 * one path every change takes whoever makes it, so an action is recorded the
 * day it exists, with nothing written for it, and none can be made without
 * leaving its line. An entry says when, which action, who it was made for (the
 * user), and through what (the page, the app's assistant, or an agent by name).
 * It is added to and never edited: an undo is an entry of its own, and the one
 * it took back stays, marked as no longer standing.
 *
 * `before` and `after` are where in the log the change sits, so an app can read
 * its records on either side and say what moved, in its own words.
 *
 * Incubated in the package's shape: pure, and it imports only the engine.
 */

import type { Approved } from "./permissions";
import { replayRecords, type ChangeSource, type RecordEvent, type RecordModel } from "./records";

export interface ActivityEntry {
  /** The entry's own id. */
  id: string;
  kind: "change" | "undo";
  /** The id that names the change: the one made, or the one taken back. */
  change: string;
  action: string;
  at: number;
  /** The person it was made by or for, by id; absent where an app has only one. */
  user?: string;
  source: ChangeSource;
  /** The agent's name, for a change made over MCP. */
  client?: string;
  /** How an assistant's or an agent's change was let through. */
  approved?: Approved;
  /** Whether the change still stands. An undo's own entry always does. */
  stands: boolean;
  /** How many events the log held before it and after it. */
  before: number;
  after: number;
}

/** Every change and undo in a log, oldest first, the events of one change as one entry. */
export function activityOf(events: readonly RecordEvent[], model: RecordModel): ActivityEntry[] {
  const { applied } = replayRecords(events, model);
  const made = new Map<string, Exclude<RecordEvent, { kind: "undo" }>>();
  const nameOf = (event: { id: string; group?: string }) => event.group ?? event.id;
  const entries: ActivityEntry[] = [];
  events.forEach((event, index) => {
    const target = event.kind === "undo" ? made.get(event.change) : event;
    if (!target) return;
    if (event.kind !== "undo") made.set(event.id, event);
    const change = nameOf(target);
    const last = entries.at(-1);
    /* The events of one change, or the undos that take one back, sit together in the log. */
    if (last && last.kind === (event.kind === "undo" ? "undo" : "change") && last.change === change && last.after === index) {
      last.after = index + 1;
      return;
    }
    entries.push({
      id: event.id,
      kind: event.kind === "undo" ? "undo" : "change",
      change,
      action: target.action,
      at: event.at,
      ...(event.user ? { user: event.user } : {}),
      source: event.source,
      ...(event.client ? { client: event.client } : {}),
      ...(event.kind !== "undo" && event.approved ? { approved: event.approved } : {}),
      /* By its first event: a group may be named by an id of its own. */
      stands: event.kind === "undo" || applied.has(event.id),
      before: index,
      after: index + 1,
    });
  });
  return entries;
}
