/**
 * Each demo as an app of the framework (rift-ds/app), the way a consumer's is:
 * declared from what the demo already says of itself (its registry row's
 * features and its catalogue's actions), with its agents, its permissions and its
 * Activity and Permissions pages following from that.
 *
 * The demo keeps its own database: a log of changes replayed over seeded records
 * (lib/demos/engine/records.ts), which holds twenty thousand orders' worth of a
 * change as ids alone. So it makes its own changes, and the framework is handed
 * its log. What the framework holds is who may do what: the assistant's
 * permissions, and each connected agent's.
 *
 * `createDemoServer` runs in the browser, over memory: for a visitor whose Shop
 * has not answered yet, and for a frame that asks for a sample visit
 * (components/demos/permissions.tsx, lib/demos/sample-visit.ts). The Shop a
 * visitor keeps is served by its own server (lib/demos/shop/server.ts).
 * Client-safe.
 */

import { defineApp, defineEntity, defineFeature, type AppDefinition, type AppEntity } from "rift-ds/app";
import { createAppServer, type AppLogEntry, type AppPermissionRow, type AppPerson, type AppServer, type AppStore } from "rift-ds/app/server";
import type { ActionPermissions } from "rift-ds/chat/actions";
import { demoById } from "@/data/demos";
import { actionRows } from "./action-rows";
import { demoHistory, demoLog } from "./log";
import { approvalKey, type ActorSettings } from "./engine/permissions";
import type { RecordEvent } from "./engine/records";

const GENERAL = "general";
const definitions = new Map<string, AppDefinition>();

/** A demo's app definition, by its registry id. */
export function demoDefinition(id: string): AppDefinition {
  let made = definitions.get(id);
  if (made) return made;
  const demo = demoById(id)!;
  const rows = Object.entries(actionRows(id)).map(([action, row]) => ({ ...row, id: action }));
  const entities = new Map([...new Set(rows.map((row) => row.entity))].map((kind) => [kind, defineEntity(kind, { one: kind.replace(/s$/, ""), many: kind })]));
  /* An action that changes one feature belongs to it; one that changes several is General. */
  const featureOf = (needs: Readonly<Record<string, string>>) => {
    const changed = Object.entries(needs).flatMap(([feature, level]) => (level === "write" ? [feature] : []));
    return changed.length === 1 ? changed[0] : GENERAL;
  };
  const kept = (feature: string): AppEntity[] => (entities.has(feature) ? [entities.get(feature)!] : []);
  const actionsOf = (feature: string) =>
    rows
      .filter((row) => featureOf(row.needs) === feature)
      .map((row) => entities.get(row.entity)!.action({ id: row.id, label: row.label, description: row.description.slice(0, 512), done: row.done, icon: row.icon, destructive: row.destructive, impact: row.impact, uses: row.uses, ...(row.effect ? { effect: row.effect } : {}) }));
  const known = new Set(demo.features.map((feature) => feature.id));
  const general = { actions: actionsOf(GENERAL), records: [...entities.keys()].filter((kind) => !known.has(kind)).flatMap(kept) };
  made = defineApp({
    name: demo.label,
    assistant: "Rift AI",
    features: [
      ...(general.actions.length || general.records.length ? [defineFeature({ id: GENERAL, label: "General", ...general })] : []),
      ...demo.features.map((feature) => defineFeature({ id: feature.id, label: feature.label, about: feature.about, records: kept(feature.id), actions: actionsOf(feature.id) })),
    ],
  });
  definitions.set(id, made);
  return made;
}

/** What an actor may do, from the framework's permissions, as the demo's own checks read it. */
export const settingsFrom = ({ always = [], ask = [], blocked = [] }: ActionPermissions, reads: readonly string[] = []): ActorSettings => ({
  always: [...always.map(approvalKey.act), ...reads.map(approvalKey.read)],
  ask: ask.map(approvalKey.act),
  block: blocked.map(approvalKey.act),
});

/** The same from a page's permission rows. A row blocked with another action has no setting of its own. */
export const settingsFromRows = (rows: readonly AppPermissionRow[] = []): ActorSettings => {
  const own = (permission: AppPermissionRow["permission"]) => rows.filter((row) => row.permission === permission && !row.locked).map((row) => row.id);
  return settingsFrom({ always: own("always"), ask: own("ask"), blocked: own("blocked") });
};

export interface DemoServerOptions {
  store: AppStore;
  person: AppPerson;
  /** The demo's log of changes, as it stands. */
  events: () => Promise<readonly RecordEvent[]> | readonly RecordEvent[];
  /** Takes back a change by its id, the demo's own way. */
  undo: (id: string) => Promise<void> | void;
}

/** A demo's server half: the framework's, with its log and its undo the demo's own. */
export function createDemoServer(id: string, { store, person, events, undo }: DemoServerOptions): AppServer {
  const base = createAppServer({
    app: demoDefinition(id),
    data: {
      read: () => [],
      write: () => {
        throw new Error("A demo makes its changes through its own log.");
      },
    },
    store,
    person: () => person,
    /* The demo's records keep a today of their own, so nobody's zone is read or kept. */
    timeZone: "UTC",
  });
  const log = async (_person: AppPerson, count = 200) => [...demoLog(id, await events()), ...demoHistory(id)].slice(0, count);
  return {
    ...base,
    log,
    state: async (asking) => {
      const state = await base.state(asking);
      return { ...state, log: await log(asking), asks: [] };
    },
    undo: async (asking, entry): Promise<AppLogEntry> => {
      await undo(entry);
      const lines = await log(asking);
      const line = lines.find((row) => row.undoes === entry);
      if (!line) throw new Error("That change could not be undone: something made since stands on it.");
      return line;
    },
  };
}
