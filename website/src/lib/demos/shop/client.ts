"use client";

/**
 * The Shop's page on the framework's store. The page keeps drawing from the
 * edits, the log and the list of changes it always has (OrderEditsProvider);
 * this is the store that provider follows, over the Shop served on rift-ds/app
 * (/api/demos/shop/app), so what a visitor changes is kept on the server from
 * their first change and is there when they come back:
 *
 * - a change the page makes is sent under the id the page gave it, and made
 *   there as the person's own or, from a card of the chat, as Rift AI's with
 *   how it was let through;
 * - an undo is the server's own;
 * - every state the server reports replaces the page's: the edits are what
 *   the visitor changed (`?changed`, laid over the ledger the page already
 *   holds), and the changes are the server's log, each with the records and
 *   values it was made with.
 *
 * A call the server refuses (a pause, a limit, a change gone stale) says why
 * through `onRefused`, and the page is put back to what the server holds.
 * Where the server cannot be reached at all the page carries on by itself,
 * as it did before, and nothing is kept.
 */

import { connectApp, type AppConnection } from "rift-ds/app/client";
import type { AppLogEntry, AppPreview, AppState, RecordsChanged } from "rift-ds/app/server";
import type { OrderEditsStore } from "@/components/demos/orders/orderEdits";
import { seededValues } from "@/lib/demos/rift-catalogue";
import { replayChanges, type ChangeEvent, type ChangeLogEntry, type OrderEdits, type RiftActionId } from "@/lib/order-actions";
import { demoHistory, demoLog } from "@/lib/demos/log";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { editsFrom } from "./chat-view";
import { realTime } from "./clock";

export const SHOP_APP_ENDPOINT = "/api/demos/shop/app";

type Source = ChangeLogEntry["source"];
const SOURCES: Record<AppLogEntry["source"], Source> = { page: "bar", assistant: "chat", agent: "mcp" };

/** What the page knows of a change beyond the server's line: the records and values it was made with, read once. */
type Detail = { ids: string[]; params: Record<string, unknown> };

/** The server's log as the page's list of changes, oldest first. `details` holds what each change was made with; `kept` what only this visit knows (the sequence a step belongs to). */
export function shopEvents(log: readonly AppLogEntry[], details: ReadonlyMap<string, Detail>, kept: ReadonlyMap<string, { group?: string }> = new Map(), now = Date.now()): ChangeEvent[] {
  return [...log].reverse().flatMap((entry): ChangeEvent[] => {
    const source = SOURCES[entry.source];
    const at = realTime(entry.at, now);
    if (entry.undoes) return [{ kind: "undo", id: entry.id, change: entry.undoes, source, at, ...(entry.client && source === "mcp" ? { client: entry.client } : {}) }];
    const detail = details.get(entry.id);
    /* A line whose change is no longer kept cannot be drawn again; it is left out, and the edits still hold what it did. */
    if (!detail) return [];
    const group = kept.get(entry.id)?.group;
    return [
      {
        kind: "change",
        id: entry.id,
        action: entry.action as RiftActionId,
        ids: detail.ids,
        ...(Object.keys(detail.params).length ? { params: detail.params as never } : {}),
        source,
        ...(entry.client && source === "mcp" ? { client: entry.client } : {}),
        at,
        ...(entry.permission && source !== "bar" ? { approved: entry.permission } : {}),
        ...(group ? { group } : {}),
      },
    ];
  });
}

/** What the visitor changed, as the page holds edits: one map, by record, across every kind. */
export const shopEdits = editsFrom;

export interface ShopStore extends OrderEditsStore {
  /** The Shop's own connection to its server: its permissions, its agents, what waits on the person. */
  connection: AppConnection;
  /** The same connection for the Shop's Permissions and Activity pages, with one difference: its log is the page's own list of changes in the Shop's words, over the seeded year (lib/demos/log.ts), until the server words its lines the same. */
  pages: AppConnection;
  /** Reads the server once: resolves true when it answered, so the page follows it, and false when it cannot be reached. */
  start: () => Promise<boolean>;
  /** Reset demo data: the visitor is given a new Shop, from the ledger. */
  reset: () => Promise<void>;
  /** Whether this page sent the change of this id itself, so what it brings is no news to it. */
  sent: (id: string) => boolean;
  /** Who is told why, in a sentence, when the server would not make a change: the page's own notice, set once it can show one. Returns the way to stop. */
  onRefused: (listener: (notice: string) => void) => () => void;
}

/** The store the Shop's page follows. */
export function createShopStore({ endpoint = SHOP_APP_ENDPOINT, connection = connectApp(endpoint) }: { endpoint?: string; connection?: AppConnection } = {}): ShopStore {
  let refused: (notice: string) => void = () => {};
  const onRefused = (notice: string) => refused(notice);
  const details = new Map<string, Detail>();
  const kept = new Map<string, { group?: string }>();
  const own = new Set<string>();
  const listeners = new Set<Parameters<OrderEditsStore["subscribe"]>[0]>();
  let latest: { edits: OrderEdits; log: ChangeLogEntry[]; events: ChangeEvent[] } | null = null;
  let reads = 0;
  /* Calls go one at a time, in the order they were made: a step of a sequence may need the one before it. Only the state after the last is drawn, so the page never steps back to a half-made change. */
  let sending: Promise<unknown> = Promise.resolve();
  let waiting = 0;

  /* The server's state, as the page holds it. */
  const read = async (state: AppState | null = connection.getState()) => {
    if (!state) return;
    const mine = ++reads;
    const unseen = state.log.filter((entry) => !entry.undoes && !details.has(entry.id)).map((entry) => entry.id);
    const [changed, looked] = await Promise.all([connection.changed(), connection.lookMany(unseen)]);
    for (const preview of looked) details.set(preview.id, { ids: [...preview.ids], params: (preview.params ?? {}) as Record<string, unknown> });
    /* A later read, or a change still on its way, has the say. */
    if (mine !== reads || waiting) return;
    const events = shopEvents(state.log, details, kept);
    latest = { edits: shopEdits(changed), log: replayChanges(events, seededValues).log, events };
    for (const listener of listeners) listener(latest);
  };

  const call = (make: () => Promise<unknown>) => {
    waiting += 1;
    sending = sending
      .then(make)
      .catch((error: unknown) => onRefused(error instanceof Error ? error.message : "The demo's store did not answer, so that change was not kept."))
      .then(async () => {
        waiting -= 1;
        if (waiting) return;
        await connection.refresh();
        await read().catch(() => undefined);
      });
  };

  /* A change, as the person made it. One from a card of the chat is Rift AI's, let through as the card was answered. */
  const make = async ({ id, action, ids, params, source, approved }: Parameters<OrderEditsStore["change"]>[0]): Promise<void> => {
    const shown = await connection.preview(action, ids, (params ?? {}) as never, { id, ...(source === "bar" ? {} : { scripted: true }) });
    if ("nothing" in shown) return;
    let now: AppPreview = shown;
    if (now.status === "open" && now.step.step === "ask") now = await connection.answer(now.id, approved ?? "once");
    if (now.status === "open" && now.step.step === "confirm") now = await connection.confirm(now.id);
    /* What it was made with is known here, so the page never asks the server for it again. */
    if (now.status === "confirmed") details.set(now.id, { ids: [...now.ids], params: (now.params ?? {}) as Record<string, unknown> });
    if (now.status !== "confirmed") throw new Error(now.step.step === "refuse" ? `${now.label} is blocked, so nothing was changed.` : "That change was not made.");
  };

  /* A change made elsewhere (an agent's, another tab's) moves the server's state: the page reads it. */
  let version = connection.getVersion();
  connection.subscribe(() => {
    if (connection.getVersion() === version) return;
    version = connection.getVersion();
    if (!waiting) void read().catch(() => undefined);
  });

  /* The server's state with the page's own log, the same object until either moves. */
  let shown: { from: AppState | null; events: ChangeEvent[] | undefined; state: AppState | null } = { from: null, events: undefined, state: null };
  const pagesState = (): AppState | null => {
    const from = connection.getState();
    if (shown.from !== from || shown.events !== latest?.events) shown = { from, events: latest?.events, state: from && {
        ...from,
        log: [...demoLog("rift", (latest?.events ?? []) as readonly RecordEvent[]), ...demoHistory("rift")].slice(0, 200),
        /* The Shop's clock runs on the ledger's day; an agent's times are shown on the visitor's own. */
        agents: from.agents.map((agent) => ({ ...agent, at: new Date(realTime(agent.at)).toISOString(), ...(agent.lastUsed ? { lastUsed: new Date(realTime(agent.lastUsed)).toISOString() } : {}) })),
      } };
    return shown.state;
  };
  const pageListeners = new Set<() => void>();
  connection.subscribe(() => pageListeners.forEach((listener) => listener()));
  listeners.add(() => pageListeners.forEach((listener) => listener()));
  const pages: AppConnection = {
    ...connection,
    getState: pagesState,
    subscribe: (listener) => {
      pageListeners.add(listener);
      return () => {
        pageListeners.delete(listener);
      };
    },
  };

  return {
    connection,
    pages,
    start: async () => {
      await connection.refresh();
      if (!connection.getState()) return false;
      await read().catch(() => undefined);
      return true;
    },
    sent: (id) => own.has(id),
    change: (entry) => {
      own.add(entry.id);
      if (entry.group) kept.set(entry.id, { group: entry.group });
      call(() => make(entry));
    },
    undo: (id) => call(() => connection.undo(id)),
    settled: () => sending.then(() => undefined),
    subscribe: (listener) => {
      listeners.add(listener);
      if (latest) listener(latest);
      return () => {
        listeners.delete(listener);
      };
    },
    onRefused: (listener) => {
      refused = listener;
      return () => {
        if (refused === listener) refused = () => {};
      };
    },
    reset: async () => {
      await fetch(endpoint, { method: "DELETE" }).catch(() => undefined);
      details.clear();
      kept.clear();
      await connection.refresh();
      await read().catch(() => undefined);
    },
  };
}
