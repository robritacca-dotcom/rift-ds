/**
 * The studio's records as the current request sees them: the seed with the
 * changes the request carries (the page's log, sent with each chat request,
 * or a store's, for an agent) replayed over it. Rift AI's tools and the MCP
 * demo tools run inside `withStudioEvents`, so every table they read
 * (lib/model-tables.ts) counts what the visit changed, the way the Rift
 * demo's orders are read through `withLedgerEdits`. Server only.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { utcToday } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { studioLedgerAt } from "./records";

const studioEvents = new AsyncLocalStorage<readonly RecordEvent[]>();

/** Runs `fn` with the studio's records read through these changes. */
export const withStudioEvents = <T,>(events: readonly RecordEvent[], fn: () => T): T => studioEvents.run(events, fn);

/** The changes the current request reads the studio through. */
export const currentStudioEvents = (): readonly RecordEvent[] => studioEvents.getStore() ?? [];

/** The studio's records as the current request sees them, as of the server's today. */
export const currentStudioLedger = () => studioLedgerAt(utcToday(), currentStudioEvents());
