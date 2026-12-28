/**
 * Where one visitor's records are kept, for a demo built on rift-ds/app
 * (Family's household, Hospital's department): what they changed, over the seeded
 * ledger, and what the app remembers of them (their permissions, their log,
 * their agents' keys). On the live site that is Redis, since a serverless
 * function keeps no memory from one request to the next, and every key ends a
 * day after its last use, as the Shop's stores do. In development with no
 * Redis it is the process's own memory.
 */
import { Redis } from "@upstash/redis";
import { createMemoryStore, type AppData, type AppPerson, type AppStore } from "rift-ds/app/server";
import type { ActionRecord, AppDefinition, RecordChange } from "rift-ds/app";

const DAY = 60 * 60 * 24;
type Values = Record<string, unknown>;

/** The Redis store: the app's five operations, each key ending a day after it was last written. */
function redisStore(url: string, token: string, prefix: string): AppStore {
  /* Values are written and read as JSON here, so what comes back is exactly what went in. */
  const redis = new Redis({ url, token, automaticDeserialization: false });
  const at = (key: string) => `${prefix}:${key}`;
  const parse = (value: unknown): unknown => (typeof value === "string" ? JSON.parse(value) : null);
  return {
    get: async (keys) => (keys.length ? (await redis.mget<unknown[]>(...keys.map(at))).map(parse) : []),
    set: async (key, value, { ttlSeconds, ifAbsent } = {}) => (await redis.set(at(key), JSON.stringify(value), ifAbsent ? { ex: Math.min(ttlSeconds ?? DAY, DAY), nx: true as const } : { ex: Math.min(ttlSeconds ?? DAY, DAY) })) !== null,
    remove: async (key) => {
      await redis.del(at(key));
    },
    push: async (key, value, max) => {
      await redis.pipeline().lpush(at(key), JSON.stringify(value)).ltrim(at(key), 0, max - 1).expire(at(key), DAY).exec();
    },
    range: async (key, count) => (count > 0 ? (await redis.lrange(at(key), 0, count - 1)).map(parse) : []),
  };
}

/** The store for this deployment: Redis where it is configured, else memory kept under `keep` (or a memory of its own, for a test). */
export function visitorStore(/** What every key starts with: the demo's own. */ prefix: string, keep?: string): AppStore {
  const [url, token] = [process.env.KV_REST_API_URL, process.env.KV_REST_API_TOKEN];
  return keep && url && token ? redisStore(url, token, prefix) : createMemoryStore(keep ? { keep } : {});
}

/** A store whose activity log ends in lines that were never written: the months of history every household starts with, at no cost to keep. */
export function withHistory(store: AppStore, history: (key: string) => readonly unknown[]): AppStore {
  return {
    ...store,
    range: async (key, count) => {
      const kept = await store.range(key, count);
      return key.startsWith("log:") && kept.length < count ? [...kept, ...history(key).slice(0, count - kept.length)] : kept;
    },
  };
}

/** What a household has changed, by kind then id: a record as it now stands, or null for one taken away. */
type Overlay = Record<string, Record<string, Values | null>>;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The app's records for one household: the seed every household starts from,
 * with what this one has changed laid over it. Only the changed records are
 * kept, in one value, so a household that has changed nothing costs nothing.
 * A write reads, checks and writes in three steps and not one: two changes
 * made in the same instant could both pass the check. One person's demo does
 * not do that; a real app's data layer uses a transaction.
 */
export function overlayData(app: AppDefinition, seed: Readonly<Record<string, readonly ActionRecord[]>>, store: AppStore): AppData {
  const teamOf = (person: AppPerson) => person.team ?? person.id;
  const held = async (person: AppPerson) => ((await store.get([`data:${teamOf(person)}`]))[0] ?? {}) as Overlay;
  const table = (entity: string, overlay: Overlay) => {
    const rows = new Map<string, Values>((seed[entity] ?? app.entity(entity)?.sample ?? []).map((record) => [record.id, record.values as Values]));
    for (const [id, values] of Object.entries(overlay[entity] ?? {})) {
      if (values === null) rows.delete(id);
      else rows.set(id, values);
    }
    return rows;
  };
  return {
    read: async (entity, person) => [...table(entity, await held(person))].map(([id, values]) => ({ id, values: structuredClone(values) })),
    write: async (changes: readonly RecordChange[], { person }) => {
      const overlay = await held(person);
      const tables = new Map<string, Map<string, Values>>();
      const of = (entity: string) => tables.get(entity) ?? tables.set(entity, table(entity, overlay)).get(entity)!;
      /* Checked whole before anything is written, so a change that cannot land lands nowhere. */
      for (const change of changes) {
        const row = of(change.entity).get(change.id);
        if (change.kind === "create" ? row : !row) throw new Error(`${change.entity} ${change.id} ${change.kind === "create" ? "already exists" : "is not there"}.`);
        if (change.kind === "edit" && Object.entries(change.before).some(([key, value]) => !same(row![key], value))) throw new Error(`${change.entity} ${change.id} has changed.`);
        if (change.kind === "create") of(change.entity).set(change.id, change.values as Values);
        else if (change.kind === "remove") of(change.entity).delete(change.id);
        else of(change.entity).set(change.id, { ...row, ...(change.after as Values) });
      }
      for (const change of changes) (overlay[change.entity] ??= {})[change.id] = change.kind === "remove" ? null : of(change.entity).get(change.id)!;
      await store.set(`data:${teamOf(person)}`, overlay, { ttlSeconds: DAY });
    },
  };
}
