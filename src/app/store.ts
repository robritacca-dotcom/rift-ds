/**
 * Where an app keeps what it must remember between requests, and where its
 * records live.
 *
 * `AppStore` is five small operations, so any key-value store or a single SQL
 * table can be one; every rule about permissions, previews, retries and the log
 * is written once above it (server.ts) and never in an adapter. The one promise
 * an adapter must keep is that `set` with `ifAbsent` is atomic: of two callers
 * at once, exactly one is told true. That is what makes a change happen once.
 *
 * `AppData` is the app's own database, behind two functions. `createMemoryData`
 * is the same thing in memory, for a test app that has none yet.
 */

import { sameValue, type ActionRecord, type AppDefinition, type RecordChange, type RecordValues } from './define';
import type { ParamValues } from './params';

/** The person a request is for. */
export interface AppPerson {
  id: string;
  name: string;
  /** The workspace whose permissions' owner they are and whose activity they share. Their own when left out. */
  team?: string;
  /** The time zone they are in, as "America/New_York", when you keep one for them. Their browser's when left out. */
  timeZone?: string;
}

export interface AppStore {
  /** The values under these keys, in order, null for one that is not there. */
  get: (keys: readonly string[]) => Promise<unknown[]>;
  /** Keeps a value. With `ifAbsent` it writes only when the key is free, in one atomic step, and says whether it did. */
  set: (key: string, value: unknown, options?: { ttlSeconds?: number; ifAbsent?: boolean }) => Promise<boolean>;
  remove: (key: string) => Promise<void>;
  /** Adds to the front of a list, keeping at most `max`. */
  push: (key: string, value: unknown, max: number) => Promise<void>;
  /** The first `count` of a list, newest first. */
  range: (key: string, count: number) => Promise<unknown[]>;
}

/** Why a change is being written. */
export interface WriteContext {
  person: AppPerson;
  /** The action, or the one being undone. */
  action: string;
  params: ParamValues;
  /** The same for every attempt at one change: hand it on as an idempotency key to anything that must not happen twice. */
  key: string;
  /** This write takes the change back. */
  undo: boolean;
}

/** The app's own records. */
export interface AppData {
  /** Every record of a kind this person may see. What is left out does not exist for them, nor for an assistant or agent acting for them. */
  read: (entity: string, person: AppPerson) => Promise<readonly ActionRecord[]> | readonly ActionRecord[];
  /** Writes one change whole, or throws having written nothing: use a transaction. Each edit carries the values it expects to find. */
  write: (changes: readonly RecordChange[], context: WriteContext) => Promise<void> | void;
}

const clone = <T>(value: T): T => (value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T));

/* Kept on the process when given a name: a development server loads each route apart and loads it again on every edit, and all of them must see one memory. */
function kept<T>(name: string | undefined, make: () => T): T {
  if (!name) return make();
  const slots = ((globalThis as unknown as Record<string, Map<string, unknown>>).__riftAppMemory ??= new Map<string, unknown>());
  if (!slots.has(name)) slots.set(name, make());
  return slots.get(name) as T;
}

export interface MemoryOptions {
  /** Keeps it on the process under this name, so every route of one server shares it, and an edit in development does not empty it. */
  keep?: string;
  now?: () => number;
}

/** A store in memory: for a test app, a story and a unit test. It is lost on a restart and not shared between servers, so a real app uses another. */
export function createMemoryStore({ keep, now = Date.now }: MemoryOptions = {}): AppStore {
  const { values, lists } = kept(keep && `store:${keep}`, () => ({ values: new Map<string, { value: unknown; until: number }>(), lists: new Map<string, unknown[]>() }));
  const held = (key: string) => {
    const entry = values.get(key);
    if (!entry) return null;
    if (entry.until > now()) return entry;
    values.delete(key);
    return null;
  };
  return {
    get: async (keys) => keys.map((key) => clone(held(key)?.value ?? null)),
    set: async (key, value, { ttlSeconds, ifAbsent } = {}) => {
      if (ifAbsent && held(key)) return false;
      values.set(key, { value: clone(value), until: ttlSeconds ? now() + ttlSeconds * 1000 : Infinity });
      return true;
    },
    remove: async (key) => {
      values.delete(key);
    },
    push: async (key, value, max) => {
      lists.set(key, [clone(value), ...(lists.get(key) ?? [])].slice(0, max));
    },
    range: async (key, count) => clone((lists.get(key) ?? []).slice(0, count)),
  };
}

/** Records in memory, started from each kind's `sample` (or `seed`, by kind): the whole data layer of a test app. */
export function createMemoryData(app: AppDefinition, { seed = {}, keep }: { seed?: Readonly<Record<string, readonly ActionRecord[]>>; keep?: string } = {}): AppData & { /** Puts every record back as it started. */ reset: () => void } {
  const tables = kept(keep && `data:${keep}`, () => new Map<string, Map<string, RecordValues>>());
  const start = (entity: string) => {
    const table = new Map((seed[entity] ?? app.entity(entity)?.sample ?? []).map((record) => [record.id, clone(record.values) as RecordValues]));
    tables.set(entity, table);
    return table;
  };
  /* Started when first read, so a feature added while the server runs arrives with its sample. */
  const tableOf = (entity: string) => tables.get(entity) ?? start(entity);
  return {
    read: (entity) => [...tableOf(entity)].map(([id, values]) => ({ id, values: clone(values) })),
    write: (changes) => {
      /* Checked whole before anything is written, so a change that cannot land lands nowhere. */
      for (const change of changes) {
        const row = tableOf(change.entity).get(change.id);
        if (change.kind === 'create' ? row : !row) throw new Error(`${change.entity} ${change.id} ${change.kind === 'create' ? 'already exists' : 'is not there'}.`);
        if (change.kind === 'edit' && Object.entries(change.before).some(([key, value]) => !sameValue(row![key] ?? null, value))) throw new Error(`${change.entity} ${change.id} has changed.`);
      }
      for (const change of changes) {
        const table = tableOf(change.entity);
        if (change.kind === 'create') table.set(change.id, clone(change.values));
        else if (change.kind === 'remove') table.delete(change.id);
        else table.set(change.id, { ...table.get(change.id), ...clone(change.after) });
      }
    },
    reset: () => {
      tables.clear();
    },
  };
}
