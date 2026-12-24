/**
 * The studio's records as the current request sees them: the seed with the
 * changes the request carries (the page's log, sent with each chat request,
 * or a store's, for an agent) replayed over it. Rift AI's tools and the MCP
 * demo tools run inside `withStudioEvents`, so every table they read
 * (lib/model-tables.ts) counts what the visit changed, the way the Rift
 * demo's orders are read through `withLedgerEdits`. It also holds who is
 * asking: every read takes out what they may not see (lib/demos/studio/access.ts),
 * and a run inside another keeps the outer one's unless it names its own. Server only.
 */

import { AsyncLocalStorage } from "node:async_hooks";
import { utcToday } from "@/data/studio-ledger";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { demoById } from "@/data/demos";
import { accessOf, actorSettings, type AccessSettings } from "@/lib/demos/access";
import { DEFAULT_ACTOR, approvalKey, asksToRead, canRead, type Actor, type AppAccess } from "@/lib/demos/engine/permissions";
import { ledgerFor } from "./access";
import { studioLedgerAt } from "./records";
import { studioPartReading } from "./figures";

/** Who a request reads for: the person's settings, whether their assistant or an agent is asking, and any read they have just allowed once. */
export interface StudioViewer {
  settings?: AccessSettings;
  who: "person" | Actor;
  /** The reads the person has just allowed, for this request, by key (`approvalKey.read`). */
  passes?: readonly string[];
  /** The message is a press on a change's card, so it asks for nothing new. */
  pressed?: boolean;
  /** What the page says it always allows, by key: a paired store may not have a setting made by this press yet. Only for the reply's words, never for what may be done. */
  said?: readonly string[];
}

const request = new AsyncLocalStorage<{ events: readonly RecordEvent[]; viewer: StudioViewer }>();
const PERSON: StudioViewer = { who: "person" };

/** Runs `fn` with the studio's records read through these changes, as this viewer may see them. */
export const withStudioEvents = <T,>(events: readonly RecordEvent[], fn: () => T, viewer?: StudioViewer): T => request.run({ events, viewer: viewer ?? request.getStore()?.viewer ?? PERSON }, fn);

/** The changes the current request reads the studio through. */
export const currentStudioEvents = (): readonly RecordEvent[] => request.getStore()?.events ?? [];

export const currentStudioViewer = (): StudioViewer => request.getStore()?.viewer ?? PERSON;

/** What the current request's viewer may do. */
export const currentStudioAccess = (): AppAccess => accessOf("studio", currentStudioViewer().settings, currentStudioViewer().who);

/** What the person lets the one asking do; nobody's default for the person, who never asks. */
export const currentActorSettings = () => {
  const { settings, who } = currentStudioViewer();
  return who === "person" ? DEFAULT_ACTOR : actorSettings(settings, who);
};

/** A feature of the studio's registry row. */
export const studioFeature = (id: string) => demoById("studio")!.features.find((feature) => feature.id === id);

/** The studio's records as the current request may see them, as of the server's today. */
export const currentStudioLedger = () => ledgerFor(studioLedgerAt(utcToday(), currentStudioEvents()), currentStudioAccess());

/** What a chart or a band reads now, for the one asking: nothing when it is worked out from a feature they may not read, or must ask the person about first. */
export const currentStudioReading = (part: string): string | undefined =>
  studioPartReading(part, currentStudioLedger(), (id) => canRead(currentStudioAccess(), id) && (!asksToRead(currentActorSettings(), studioFeature(id)) || currentStudioViewer().passes?.includes(approvalKey.read(id)) === true));
