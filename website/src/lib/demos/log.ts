/**
 * A demo's change log as the framework's activity lines (`AppLogEntry`,
 * rift-ds/app): what the Activity page lists, newest first, worked out from the
 * demo's own log of changes and worded by its own readouts. One function for
 * each demo, by its registry id. Client-safe.
 */

import type { AppLogEntry } from "rift-ds/app/server";
import type { ChangeEvent } from "@/lib/order-actions";
import type { RecordEvent } from "./engine/records";
import { riftHistory } from "./rift-history";
import { riftLog } from "./rift-log";

const LOGS: Readonly<Record<string, (events: readonly RecordEvent[]) => AppLogEntry[]>> = { rift: (events) => riftLog(events as readonly ChangeEvent[]) };

/** A demo's activity, newest first. A demo with no row here fails by name rather than reading another's. */
export function demoLog(id: string, events: readonly RecordEvent[]): AppLogEntry[] {
  if (!LOGS[id]) throw new Error(`The demo "${id}" has no activity lines in lib/demos/log.ts.`);
  return LOGS[id](events);
}

/** The changes a demo opens with, from before the visit, newest first: seeded, so they are listed under its log and never undone. Empty for a demo that seeds none. */
export const demoHistory = (id: string): AppLogEntry[] => (id === "rift" ? riftHistory().map(({ entry }) => entry) : []);
