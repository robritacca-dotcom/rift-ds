/**
 * Who may act on a demo store, kept by the app framework (rift-ds/app) inside the
 * store itself: the agents connected to it and what the person lets each do.
 *
 * An agent reaches a demo by the store's code, through the one MCP endpoint every
 * demo shares, and says its name (`agent_name`). The first call under a name
 * connects it, as `connect` does in any app, and the store keeps the key it was
 * given; every later call is checked with that key (`agentOn`), so an agent the
 * person disconnected is refused by the framework and not by a rule written
 * here. A demo has no sign-in, so a name is taken as given: it tells agents apart
 * for the person watching, over fictional data, and guards nothing more.
 *
 * Server-only: it reads the store.
 */

import type { AppActor, AppPerson, AppServer, AppStore } from "rift-ds/app/server";
import { demoById, demoByPrefix } from "@/data/demos";
import { createDemoServer, demoDefinition, settingsFrom } from "./app";
import { defaultSettings, type AccessSettings } from "./access";
import { DEFAULT_ACTOR, type ActorSettings } from "./engine/permissions";
import { DemoStoreError, codePrefix, readStore, updateStore, type DemoStoreRecord } from "./store";

/** What an agent that gave no name is called. */
export const UNNAMED_AGENT = "Your agent";
/** Where a removed agent's key was: it stays out until the person connects an agent again. */
const REMOVED = "removed";

/** The framework's store, kept on the demo store's own record, so it goes when that does and the page's poll sees it move. */
export function recordStore(code: string): AppStore {
  const kept = (record: DemoStoreRecord) => (record.app ??= { values: {}, lists: {} });
  const live = (record: DemoStoreRecord, key: string) => {
    const entry = record.app?.values[key];
    return entry && (entry.until === undefined || entry.until > Date.now()) ? entry : undefined;
  };
  return {
    get: async (keys) => {
      const record = await readStore(code);
      return keys.map((key) => live(record, key)?.value ?? null);
    },
    set: async (key, value, { ttlSeconds, ifAbsent } = {}) =>
      (
        await updateStore(code, (record) => {
          if (ifAbsent && live(record, key)) return { record, result: false };
          kept(record).values[key] = { value, ...(ttlSeconds ? { until: Date.now() + ttlSeconds * 1000 } : {}) };
          return { record, result: true };
        })
      ).result,
    remove: async (key) => {
      if (!(await readStore(code)).app?.values[key]) return;
      await updateStore(code, (record) => {
        delete kept(record).values[key];
        return { record, result: null };
      });
    },
    push: async (key, value, max) => {
      await updateStore(code, (record) => {
        const { lists } = kept(record);
        lists[key] = [value, ...(lists[key] ?? [])].slice(0, max);
        return { record, result: null };
      });
    },
    range: async (key, count) => ((await readStore(code)).app?.lists[key] ?? []).slice(0, count),
  };
}

const demoIdOf = (code: string) => demoByPrefix(codePrefix(code))!.id;

/** The person a store is for: its code stands in for a sign-in. */
export const personOf = (code: string): AppPerson => ({ id: code, name: demoById(demoIdOf(code))!.roles[0].person });

const keyIn = async (code: string, name: string, key: string) =>
  updateStore(code, (record) => {
    record.agentKeys = { ...record.agentKeys, [name]: key };
    return { record, result: null };
  });

/** A store's app server: what its page's Permissions and Activity read and set. */
export function demoServerFor(code: string): AppServer {
  const id = demoIdOf(code);
  const server = createDemoServer(id, {
    store: recordStore(code),
    person: personOf(code),
    events: async () => (await readStore(code)).events,
    undo: async (change) => {
      /* Loaded here, since the demos' own operations ask this file who is calling. */
      const { demoApp } = await import("./apps");
      await demoApp(id)!.store.pageUndo(code, { id: change, source: "bar" });
    },
  });
  return {
    ...server,
    /* Connected again from the page: the agent's calls are checked with the new key from now on. */
    connect: async (person, name, options) => {
      const made = await server.connect(person, name, options);
      const listed = (await server.state(person)).agents.find((agent) => agent.id === made.id);
      await keyIn(code, listed?.name ?? name, made.key);
      return made;
    },
    remove: async (person, agent) => {
      const listed = (await server.state(person)).agents.find((row) => row.id === agent);
      await server.remove(person, agent);
      if (listed) await keyIn(code, listed.name, REMOVED);
    },
  };
}

/** Lets agents the person removed ask to join again: pressed as Connect an agent. */
export const welcomeAgents = (code: string) =>
  updateStore(code, (record) => {
    record.agentKeys = Object.fromEntries(Object.entries(record.agentKeys ?? {}).filter(([, key]) => key !== REMOVED));
    return { record, result: null };
  });

/** An agent on a store: who it is, and the settings its calls are checked against. */
export interface DemoAgent {
  id: string;
  name: string;
  settings: AccessSettings;
}

/* One actor's settings as the demo's checks read them: the framework's permissions, under the store's access. */
async function actorOn(code: string, actor: AppActor): Promise<{ role: string; settings: ActorSettings }> {
  const [permissions, record] = [await demoServerFor(code).permissions(personOf(code), actor), await readStore(code)];
  const limit = record.access?.limits?.[actor];
  return { role: record.access?.role ?? defaultSettings(demoById(demoIdOf(code))!).role, settings: { ...settingsFrom(permissions, record.reads?.[actor]), ...(limit ? { limit } : {}) } };
}

/** The agent making a call, by the name it gave: connected on its first call, and refused once the person has disconnected it. */
export async function agentOn(code: string, client: string | undefined): Promise<DemoAgent> {
  const server = demoServerFor(code);
  const person = personOf(code);
  const held = await readStore(code);
  /* A call that leaves its name off is the last agent that gave one, so going quiet is never a way round a disconnect. */
  const name = client ?? held.agent?.client ?? UNNAMED_AGENT;
  let key = held.agentKeys?.[name];
  if (key === REMOVED) throw new DemoStoreError("The person removed you from this demo. They can let you back in with Connect an agent on the permissions page.", 403);
  if (!key) key = (await server.connect(person, name)).key;
  const known = await server.whoseKey(new Request("https://demo.local/", { headers: { authorization: `Bearer ${key}` } }));
  if (!known) throw new DemoStoreError("The person disconnected you from this demo, so you have no access to it. They can reconnect you on the permissions page. Do not keep trying unless they say they have.", 403);
  const { id } = known.agent;
  const { role, settings } = await actorOn(code, id);
  return { id, name, settings: { role, assistant: DEFAULT_ACTOR, agent: settings } };
}

/** What the person lets Rift AI do on a store, and who they are viewing as. */
export async function assistantSettings(code: string): Promise<AccessSettings> {
  const { role, settings } = await actorOn(code, "assistant");
  return { role, assistant: settings, agent: DEFAULT_ACTOR };
}

/** The assistant's permissions as a page set them before it opened a store: known actions only. */
export async function carryPermissions(code: string, sent: unknown) {
  const { always, ask, blocked } = (typeof sent === "object" && sent !== null ? sent : {}) as Record<string, unknown>;
  const known = new Set(demoDefinition(demoIdOf(code)).actions.map((action) => action.id));
  const ids = (list: unknown) => (Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === "string" && known.has(id)))] : []);
  const server = demoServerFor(code);
  const person = personOf(code);
  for (const id of ids(always)) await server.setPermission(person, "assistant", id, "always");
  for (const id of ids(ask)) await server.setPermission(person, "assistant", id, "ask");
  for (const id of ids(blocked)) await server.setPermission(person, "assistant", id, "blocked");
}

/** Puts every permission back to where it starts, for a demo started over. Agents stay connected. */
export async function resetPermissions(code: string) {
  const server = demoServerFor(code);
  const person = personOf(code);
  const { permissions } = await server.state(person);
  for (const actor of Object.keys(permissions)) await server.resetPermissions(person, actor);
  await updateStore(code, (record) => ({ record: { ...record, reads: undefined }, result: null }));
}
