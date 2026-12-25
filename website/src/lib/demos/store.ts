/**
 * The demo stores: the one place a visitor's demo changes are kept off the page,
 * so an agent over MCP (website/src/app/api/mcp) and the page itself can act on the same
 * orders. A store is opened when someone pairs an agent with their page (the
 * page's Connect panel, or the `demo_start` tool) and is named by a short code,
 * which is the only key to it: the data is fictional, so the code stands in for a
 * sign-in. Until then the page keeps its changes to itself (OrderEditsProvider).
 *
 * A store holds the change log, never values: each entry is an action, the
 * ids of the records it changed and its validated params, or the undo of one, and the edits are rebuilt from the
 * seeded ledger by `replayChanges` (lib/order-actions.ts), the same way on the
 * page and here. So it stores ids, action names and picked or checked values only, never words a
 * visitor typed but one: the name a person gives a report, a short checked
 * line (REPORT_NAME, lib/demos/report-settings.ts) handed to a model as data.
 * The app framework keeps the agents that have joined, and what the person lets
 * each one and the assistant do, in the same record (lib/demos/agents.ts).
 * Beside the log it keeps what the page last reported (where it is, what is
 * ticked), a view an agent asked the page to show, an agent's previews
 * awaiting apply, its last few requests that were turned down or expired, and the last few messages an agent sent the page's own
 * assistant through the chat, each with that assistant's reply
 * (its conversation field): the one place words are kept, an agent's and
 * a model's, never a visitor's, held so the agent can read the answer.
 *
 * Every write is compare-and-set on the store's version, so the page, its chat
 * and an agent acting at the same moment never overwrite each other: a writer
 * that lost the race reads again and retries. Polling reads the version alone.
 *
 * Where it lives: Upstash Redis when KV_REST_API_URL/TOKEN are set, in its own
 * `demos:` prefix, expiring a day after the last write; in development without
 * them, a map in this process, so a local server pairs the page and an agent
 * with nothing to configure. In production without Redis it fails closed: no
 * store opens, the tools say so, and the page carries on by itself.
 */

import type { ControlReading, ControlRequest } from "./controls";
import { Redis } from "@upstash/redis";
import type { RecordEvent } from "@/lib/demos/engine/records";
import type { AppAccess } from "@/lib/demos/engine/permissions";
import type { TableChange } from "@/lib/demos/engine/table-change";

/** A day after the last write, a store is gone. */
export const STORE_TTL_SECONDS = 60 * 60 * 24;
/** Order ids across a store's whole log: about half a megabyte of ids at most. */
export const MAX_STORE_IDS = 40_000;
/** Entries a log holds; a store that reaches it asks to be reset. */
export const MAX_EVENTS = 200;
/** Previews waiting for apply; the oldest goes first. */
const MAX_PLANS = 20;
/** A preview older than this must be previewed again. */
export const PLAN_TTL_MS = 30 * 60 * 1000;

const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 6;

/** What the page last said it shows: the path, the ticked orders, and how its table is set. */
export interface PageState {
  path: string;
  selected: string[];
  /** The table's filters picked from a column's choices or measures, never typed words, so "the orders I'm looking at" means the same to an agent; with `matching`, how many the table shows. */
  filters: unknown[];
  matching: number;
  /** Every control on the page and its value now, as its registration reports it (lib/demos/controls.ts); absent from a page that did not say. */
  controls?: ControlReading[];
  at: number;
}

/** A view an agent asked the page to show; the page applies it once, by id. */
export interface ShowRequest {
  id: string;
  /** The table it is for: "orders", or an id of lib/demos/tables.ts. Absent on a request made before tables were named, which meant the orders table. */
  table?: string;
  view: TableChange;
  /** Controls the agent asked to set, by id, beside (or instead of) the view; the page checks each against its registration. Cleared once the page takes it, a message to the chat included. */
  controls?: ControlRequest[];
  client?: string;
  at: number;
}

/** An agent's preview, held for its apply: what it planned and when. */
export interface StoredPlan {
  action: string;
  ids: string[];
  skipped: Record<string, number>;
  at: number;
  /** How many events the log held at the preview, so an apply can tell whether a record it changes has moved since. */
  seen: number;
  /** The name the agent gave when it previewed, so the page can show who is waiting. */
  client?: string;
  /** The action's params as the validator left them, for an action that takes any (lib/demos/engine/params.ts). */
  params?: Record<string, unknown>;
  /** A sequence's steps, in order, each with the orders it changes; the top-level action and ids are its first step's and every order it touches. */
  steps?: { action: string; ids: string[]; params?: Record<string, unknown> }[];
  /** The functions the person has let this one change use, as they answered for each. */
  allowed?: string[];
}

/** Whether two readings of a record's values agree, whatever order their keys were written in. */
export const sameValues = (a: object, b: object) => {
  const ordered = (values: object) => JSON.stringify(Object.entries(values).filter(([, value]) => value !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)));
  return ordered(a) === ordered(b);
};

/**
 * A message an agent sent the page's assistant (demo_show setting chat.message),
 * and the assistant's reply once the page has it, kept by the request's id so the
 * reply lands on the message it answers.
 */
export interface AgentExchange {
  id: string;
  client?: string;
  message: string;
  reply?: string;
  at: number;
  repliedAt?: number;
}

/** Exchanges a store keeps, the oldest dropped first. */
export const MAX_EXCHANGES = 6;
/** The longest reply a store keeps, in characters. */
export const MAX_REPLY_CHARS = 2000;

/**
 * An agent's latest call over MCP, so the page can show it at work: when it
 * called, the last name it gave, and whether that call failed. A time, a name
 * and a flag; never what it asked.
 */
export interface AgentBeat {
  client?: string;
  at: number;
  failed?: boolean;
}

/** Something an agent wants the person's say on: a change its plan holds, or reading a feature. Answered on the page (lib/demos/approvals.ts). */
export interface AccessAsk {
  id: string;
  kind: "act" | "read";
  /** The action and the plan it waits on, for a change. */
  action?: string;
  /** Every action it waits on, for a sequence. */
  actions?: string[];
  plan?: string;
  /** The feature, for a read. */
  feature?: string;
  client?: string;
  /** The agent asking, by its id. */
  agent?: string;
  at: number;
  /** Set once the person has answered, and spent by the agent's next call. */
  answer?: "once" | "no";
  /** Set once nothing more can come of it: turned down, or left until its preview lapsed. Kept for the Activity page, with what it would have done. */
  ended?: { how: "expired" | "declined"; at: number };
  held?: Pick<StoredPlan, "action" | "ids" | "params" | "steps">;
}

export interface DemoStoreRecord {
  demo: string;
  code: string;
  version: number;
  createdAt: number;
  /** The change log, in the demo engine's shape (lib/demos/engine/records.ts): the Rift demo's orders and its other records, Fernwork Studio's invoices and payments two. */
  events: RecordEvent[];
  page: PageState | null;
  show: ShowRequest | null;
  plans: Record<string, StoredPlan>;
  /** What the last few applies and undos by an agent did, by the preview or the change each named, so one asked again answers the same and changes nothing more. */
  results?: Record<string, Record<string, unknown>>;
  /** What the app framework keeps of this store (lib/demos/agents.ts): its agents, and what the person lets each one and the assistant do. */
  app?: { values: Record<string, { value: unknown; until?: number }>; lists: Record<string, unknown[]> };
  /** The key each agent was given as it connected, by the name it gave. */
  agentKeys?: Record<string, string>;
  /** Who the page is viewing as, and the most an actor may have of each feature, where a demo sets either (engine/permissions.ts). */
  access?: { role?: string; limits?: Record<string, AppAccess> };
  /** The sensitive features each agent may always read, by its id. */
  reads?: Record<string, string[]>;
  /** What an agent is waiting for the person to allow. */
  asks?: Record<string, AccessAsk>;
  /** The agent's latest call, when one has called. */
  agent?: AgentBeat;
  /** What an agent said to the page's assistant and what it answered, oldest first. */
  conversation?: AgentExchange[];
}

/** Why a store operation was refused, in words a person or an agent can act on. */
export class DemoStoreError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
  }
}

interface Backend {
  get(code: string): Promise<DemoStoreRecord | null>;
  version(code: string): Promise<number | null>;
  /** Writes a new store; false if the code is taken. */
  create(record: DemoStoreRecord): Promise<boolean>;
  /** Writes `record` only if the store is still at `expected`. */
  swap(expected: number, record: DemoStoreRecord): Promise<boolean>;
  drop(code: string): Promise<void>;
}

/* ------------------------------------------------------------ backends */

const dataKey = (code: string) => `demos:store:${code}`;
const versionKey = (code: string) => `demos:store:${code}:v`;

/* Sets both keys only while the version still reads what the writer read. */
const SWAP = `
local current = redis.call('GET', KEYS[2])
if current == false then return 0 end
if current ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[4]))
redis.call('SET', KEYS[2], ARGV[3], 'EX', tonumber(ARGV[4]))
return 1`;

function redisBackend(redis: Redis): Backend {
  return {
    async get(code) {
      return (await redis.get<DemoStoreRecord>(dataKey(code))) ?? null;
    },
    async version(code) {
      const value = await redis.get<number | string>(versionKey(code));
      return value === null || value === undefined ? null : Number(value);
    },
    async create(record) {
      const taken = await redis.set(versionKey(record.code), String(record.version), { nx: true, ex: STORE_TTL_SECONDS });
      if (taken !== "OK") return false;
      await redis.set(dataKey(record.code), JSON.stringify(record), { ex: STORE_TTL_SECONDS });
      return true;
    },
    async swap(expected, record) {
      const done = await redis.eval(SWAP, [dataKey(record.code), versionKey(record.code)], [String(expected), JSON.stringify(record), String(record.version), String(STORE_TTL_SECONDS)]);
      return Number(done) === 1;
    },
    async drop(code) {
      await redis.del(dataKey(code), versionKey(code));
    },
  };
}

/* Development only: one map per server process, kept across hot reloads. */
type MemoryEntry = { record: DemoStoreRecord; expires: number };
const memory = ((globalThis as { __demoStores?: Map<string, MemoryEntry> }).__demoStores ??= new Map());

function memoryBackend(): Backend {
  const live = (code: string) => {
    const entry = memory.get(code);
    if (entry && entry.expires < Date.now()) memory.delete(code);
    return memory.get(code) ?? null;
  };
  const put = (record: DemoStoreRecord) => memory.set(record.code, { record: structuredClone(record), expires: Date.now() + STORE_TTL_SECONDS * 1000 });
  return {
    async get(code) {
      const entry = live(code);
      return entry ? structuredClone(entry.record) : null;
    },
    async version(code) {
      return live(code)?.record.version ?? null;
    },
    async create(record) {
      if (live(record.code)) return false;
      put(record);
      return true;
    },
    async swap(expected, record) {
      const entry = live(record.code);
      if (!entry || entry.record.version !== expected) return false;
      put(record);
      return true;
    },
    async drop(code) {
      memory.delete(code);
    },
  };
}

let chosen: Backend | null | undefined;

/** The backend this deployment has, or null when stores are unavailable (production without Redis). */
export function storeBackend(): Backend | null {
  if (chosen !== undefined) return chosen;
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (url && token) chosen = redisBackend(new Redis({ url, token }));
  else chosen = process.env.NODE_ENV === "production" ? null : memoryBackend();
  return chosen;
}

/** The Redis client the guardrails count with, when there is one. */
export function storeRedis(): Redis | null {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  return url && token ? new Redis({ url, token }) : null;
}

const backend = () => {
  const found = storeBackend();
  if (!found) throw new DemoStoreError("Demo stores are unavailable right now. The page still works on its own.", 503);
  return found;
};

/* ------------------------------------------------------------ codes */

function randomCode(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return `${prefix}-${Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")}`;
}

const CODE_SHAPE = new RegExp(`^([A-Z]{2,12})-([${CODE_ALPHABET}]{${CODE_LENGTH}})$`);

/** A code as typed, made canonical (`sales-kx7q2a` → `SALES-KX7Q2A`), or null when it cannot be one. */
export function normaliseCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return CODE_SHAPE.test(code) ? code : null;
}

/** The prefix a code carries, which names its demo. */
export const codePrefix = (code: string) => code.split("-")[0];

/* ------------------------------------------------------------ operations */

/** Opens a new store for a demo, optionally seeded with the changes the page already made. */
export async function createStore(demo: string, prefix: string, events: RecordEvent[] = []): Promise<DemoStoreRecord> {
  const store = backend();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const record: DemoStoreRecord = { demo, code: randomCode(prefix), version: 1, createdAt: Date.now(), events, page: null, show: null, plans: {} };
    if (await store.create(record)) return record;
  }
  throw new DemoStoreError("Could not open a store just now. Try again.", 503);
}

/** A store by its code, or a refusal that says it has expired or never existed. */
export async function readStore(code: string): Promise<DemoStoreRecord> {
  const record = await backend().get(code);
  if (!record) throw new DemoStoreError(`No demo store ${code} is open. It may have expired after a day without changes; open a new one.`, 404);
  return record;
}

/** The store's version alone, for the page's poll. */
export async function readVersion(code: string): Promise<number | null> {
  return backend().version(code);
}

/**
 * Changes a store: `change` gets the store as it is and returns it as it should be
 * (or throws a DemoStoreError). Retried on a lost race, so it is always handed the
 * latest store, never one another writer has moved past.
 */
export async function updateStore<T>(code: string, change: (record: DemoStoreRecord) => { record: DemoStoreRecord; result: T }): Promise<{ record: DemoStoreRecord; result: T }> {
  const store = backend();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const current = await readStore(code);
    const { record, result } = change(structuredClone(current));
    const next: DemoStoreRecord = { ...record, version: current.version + 1, plans: prunePlans(record.plans), ...(record.asks ? { asks: keepAsks(record, current.plans) } : {}) };
    checkSize(next);
    if (await store.swap(current.version, next)) return { record: next, result };
    /* An agent sends several calls at once: writers that lost the race spread out before they read again. */
    await new Promise((resolve) => setTimeout(resolve, Math.random() * 30 * (attempt + 1)));
  }
  throw new DemoStoreError("The store is busy. Try again in a moment.", 409);
}

/** Removes a store at once (the kill switch's narrowest level). */
export async function dropStore(code: string): Promise<void> {
  await backend().drop(code);
}

/** Applies and undos whose answers are kept for a retry. */
const MAX_RESULTS = 12;
/** The record with one answer kept under a name, the oldest dropped. */
export const keepResult = (record: DemoStoreRecord, name: string, result: Record<string, unknown>): void => {
  record.results = Object.fromEntries([...Object.entries(record.results ?? {}).filter(([key]) => key !== name), [name, result]].slice(-MAX_RESULTS));
};

function prunePlans(plans: Record<string, StoredPlan>) {
  const now = Date.now();
  const kept = Object.entries(plans)
    .filter(([, plan]) => now - plan.at < PLAN_TTL_MS)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_PLANS);
  return Object.fromEntries(kept);
}

/** Requests that ended without a change, kept for the Activity page. */
const MAX_ENDED = 10;
/**
 * A store's requests as they stand now: one left until its preview lapsed, or whose
 * preview is gone, has ended, and keeps what it would have done. `before` holds the
 * previews of a store about to drop them.
 */
export function keepAsks(record: DemoStoreRecord, before: DemoStoreRecord["plans"] = record.plans): Record<string, AccessAsk> {
  const now = Date.now();
  const plans = prunePlans(record.plans);
  const asks = Object.values(record.asks ?? {}).map((ask): AccessAsk => {
    const plan = ask.plan ? (record.plans[ask.plan] ?? before[ask.plan]) : undefined;
    const lapsed = now - ask.at >= PLAN_TTL_MS || (ask.kind === "act" && !plans[ask.plan!]);
    const ended = ask.ended ?? (lapsed ? { how: ask.answer === "no" ? ("declined" as const) : ("expired" as const), at: Math.min(now, ask.at + PLAN_TTL_MS) } : undefined);
    if (!ended) return ask;
    return { ...ask, ended, ...(!ask.held && plan ? { held: { action: plan.action, ids: plan.ids, ...(plan.params ? { params: plan.params } : {}), ...(plan.steps ? { steps: plan.steps } : {}) } } : {}) };
  });
  return Object.fromEntries([...asks.filter((ask) => ask.ended).slice(-MAX_ENDED), ...asks.filter((ask) => !ask.ended).slice(-MAX_PLANS)].map((ask) => [ask.id, ask]));
}

function checkSize(record: DemoStoreRecord) {
  if (record.events.length > MAX_EVENTS) throw new DemoStoreError("This store has reached its limit of changes. Reset it to keep going.", 413);
  const ids = record.events.reduce((total, event) => total + (event.kind === "change" ? event.ids.length : 0), 0);
  if (ids > MAX_STORE_IDS) throw new DemoStoreError("This store has changed as many orders as it can hold. Reset it to keep going.", 413);
}
