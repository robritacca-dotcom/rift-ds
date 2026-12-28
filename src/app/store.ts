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
  /** A few records of a kind, by id, where the adapter can fetch them without reading the table: the server asks for these wherever it needs only the ones a change names. Left out, it reads the kind and picks them. */
  get?: (entity: string, ids: readonly string[], person: AppPerson) => Promise<readonly ActionRecord[]> | readonly ActionRecord[];
  /** How a person's records of a kind differ from where everyone's start, where the adapter keeps them that way (`createOverlayData`): a page that holds the starting records itself reads only this, however many there are. */
  changed?: (entity: string, person: AppPerson) => Promise<RecordsChanged> | RecordsChanged;
}

/** How one person's records of a kind differ from the records everyone starts from. */
export interface RecordsChanged {
  /** The fields that differ, by record: a starting record's moved fields, or the whole of one this person made. */
  set: Record<string, RecordValues>;
  /** The records this person made, by id: each is whole in `set`. */
  made: string[];
  /** The starting records this person removed, by id. */
  gone: string[];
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

/** Where a kind of record starts: its records, or a function that makes them when the kind is first read. */
export type OverlaySeed = Readonly<Record<string, readonly ActionRecord[]>> | ((entity: string) => readonly ActionRecord[] | undefined);

export interface OverlayOptions {
  /** The sample records every person starts from, by kind: a module of the app's own, apart from the framework. Left out, each kind's `sample`. */
  seed?: OverlaySeed;
  /** Names this set of records in the store. Two apps on one store, or two sets of sample data for one app, each keep their own changes under their own name and never meet. */
  name?: string;
  /** How long a person's changes are kept after the last one, in seconds. Left out, they are kept until removed. */
  ttlSeconds?: number;
}

/* What one person has changed in one kind, by id: the fields that differ from the seed, a whole record that was made, or null for one taken away. */
type OverlayPatch = Record<string, { set: RecordValues; made?: true } | null>;

/**
 * Sample records with each person's changes laid over them: the data layer
 * of a demo, or of an app that has no database yet.
 *
 * The records and the engine stay apart. The seed is the app's own module,
 * read and never written; what a person changes is kept in the store as a
 * patch, under the app's `name`, their team and the kind, holding only the
 * fields that moved. So a person who changes nothing costs nothing, a change
 * to a few records of twenty thousand is a few fields, one person's changes
 * never reach the seed or another person, and a different set of sample
 * records is another `seed` with no other change.
 *
 * A write reads, checks and writes in three steps and not one: two changes
 * made in the same instant could both pass the check. One person's demo does
 * not do that; a real app's data layer uses a transaction.
 */
export function createOverlayData(app: AppDefinition, store: AppStore, { seed, name, ttlSeconds }: OverlayOptions = {}): AppData {
  /* Each kind's seed, built once and frozen: every reader shares it, so none may write to it. */
  const seeds = new Map<string, Map<string, RecordValues>>();
  const seedOf = (entity: string) => {
    let table = seeds.get(entity);
    if (!table) {
      const records = (typeof seed === 'function' ? seed(entity) : seed?.[entity]) ?? app.entity(entity)?.sample ?? [];
      table = new Map(records.map((record) => [record.id, Object.freeze({ ...record.values }) as RecordValues]));
      seeds.set(entity, table);
    }
    return table;
  };
  const keyOf = (entity: string, person: AppPerson) => `data:${name ? `${name}:` : ''}${person.team ?? person.id}:${entity}`;
  const patchOf = async (entity: string, person: AppPerson) => ((await store.get([keyOf(entity, person)]))[0] ?? {}) as OverlayPatch;
  const now = (base: RecordValues | undefined, patch: OverlayPatch[string] | undefined): RecordValues | undefined =>
    patch === undefined ? base : patch === null ? undefined : patch.made ? patch.set : { ...base, ...patch.set };
  return {
    read: async (entity, person) => {
      const [base, patch] = [seedOf(entity), await patchOf(entity, person)];
      const records: ActionRecord[] = [];
      /* A record nobody changed is the seed's own, shared and frozen: nothing is copied for it. */
      for (const [id, values] of base) {
        const stands = id in patch ? now(values, patch[id]) : values;
        if (stands) records.push({ id, values: stands });
      }
      for (const [id, entry] of Object.entries(patch)) if (entry?.made && !base.has(id)) records.push({ id, values: entry.set });
      return records;
    },
    changed: async (entity, person) => {
      const out: RecordsChanged = { set: {}, made: [], gone: [] };
      for (const [id, entry] of Object.entries(await patchOf(entity, person))) {
        if (entry === null) out.gone.push(id);
        else {
          out.set[id] = entry.set;
          if (entry.made) out.made.push(id);
        }
      }
      return out;
    },
    get: async (entity, ids, person) => {
      const [base, patch] = [seedOf(entity), await patchOf(entity, person)];
      return ids.flatMap((id) => {
        const stands = now(base.get(id), patch[id]);
        return stands ? [{ id, values: stands }] : [];
      });
    },
    write: async (changes, { person }) => {
      const patches = new Map<string, OverlayPatch>();
      for (const entity of new Set(changes.map((change) => change.entity))) patches.set(entity, clone(await patchOf(entity, person)));
      /* Checked whole before anything is kept, so a change that cannot land lands nowhere. */
      for (const change of changes) {
        const [base, patch] = [seedOf(change.entity).get(change.id), patches.get(change.entity)!];
        const row = now(base, patch[change.id]);
        if (change.kind === 'create' ? row : !row) throw new Error(`${change.entity} ${change.id} ${change.kind === 'create' ? 'already exists' : 'is not there'}.`);
        if (change.kind === 'edit' && Object.entries(change.before).some(([key, value]) => !sameValue(row![key] ?? null, value))) throw new Error(`${change.entity} ${change.id} has changed.`);
        if (change.kind === 'remove') {
          /* One that was only ever this person's is forgotten; one of the seed's is marked as gone. */
          if (base) patch[change.id] = null;
          else delete patch[change.id];
        } else if (change.kind === 'create') {
          /* Made again where the seed's own was taken away: kept as its difference from the seed, so it reads as never gone. */
          patch[change.id] = { set: clone(change.values), made: true };
        } else {
          const held = patch[change.id];
          const set = { ...(held ? held.set : {}), ...clone(change.after) };
          /* A field put back to what the seed says is no change, and is not kept. */
          if (base && !held?.made) for (const [key, value] of Object.entries(set)) if (sameValue(base[key] ?? null, value)) delete set[key];
          if (base && !held?.made && !Object.keys(set).length) delete patch[change.id];
          else patch[change.id] = { set, ...(held?.made ? { made: true as const } : {}) };
        }
      }
      for (const [entity, patch] of patches) {
        if (Object.keys(patch).length) await store.set(keyOf(entity, person), patch, ttlSeconds ? { ttlSeconds } : {});
        else await store.remove(keyOf(entity, person));
      }
    },
  };
}
