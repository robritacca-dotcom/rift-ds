"use client";

/**
 * The page's side of a demo store (lib/demos/store.ts, over app/api/demos/store).
 *
 * Until someone connects an agent, the page keeps its changes itself, as the
 * merchant sales template does. `open` uploads them into a new store and the page
 * starts following it; so does arriving with `?store=CODE` in the address (the
 * link `demo_start` gives an agent to hand over), and a reload of a paired tab.
 * From then on:
 * - the store is the OrderEditsProvider's `store`: a change made here is sent, and
 *   every state the store reports replaces the page's;
 * - the store is polled every two seconds while the tab is visible, by version
 *   alone, fetching the log only when it moved;
 * - the changes made elsewhere (an agent's) that one state brings are announced
 *   together through `onRemote`, net of any undone within it, and a
 *   view an agent asked for through `onShow`, applied once;
 * - the page reports what it shows (`report`), so an agent knows what "these" are.
 *
 * A refusal (a pause, a limit, Redis down) leaves the page on its own with what it
 * already had, and says why; nothing breaks.
 */

import React from "react";
import { ledgerRows } from "@/data/order-ledger";
import { replayChanges, withEdit, type ChangeEvent, type ChangeLogEntry, type OrderEdits } from "@/lib/order-actions";
import type { OrderEditsStore } from "@/components/templates/MerchantSales/orderEdits";
import type { PageState, ShowRequest } from "./store";
const STORE_KEY = "rift-demo-store";
/** How often a paired page asks whether the store moved: a network poll, not a motion timing. */
const POLL_INTERVAL = 2000;
/** How long the page waits for its view to settle before reporting it. */
const REPORT_SETTLE = 500;

let byId: Map<string, Record<string, unknown>> | null = null;
const baseValues = (id: string) => (byId ??= new Map(ledgerRows().map((row) => [row.id, row.values]))).get(id);

/** A change made elsewhere (an agent's), as the page announces it: its log entry and the orders it touched. */
export type RemoteChange = ChangeLogEntry & { ids: string[] };

type Snapshot = { version: number; events: ChangeEvent[]; log: ChangeLogEntry[]; page: PageState | null; show: ShowRequest | null };

export type DemoConnection =
  | { status: "local" }
  | { status: "opening" }
  | { status: "paired"; code: string }
  | { status: "refused"; notice: string };

/** A store call that failed, with whether the page should give the store up: it is gone, or the demos are paused or off. Anything else (a network blip, a server mid-restart) is retried. */
class StoreCallError extends Error {
  constructor(
    message: string,
    readonly final: boolean,
  ) {
    super(message);
  }
}

async function failure(response: Response): Promise<StoreCallError> {
  const data = await response.json().catch(() => ({}));
  const message = typeof data.error === "string" ? data.error : "The demo store did not answer.";
  return new StoreCallError(message, response.status === 404 || response.status === 410 || data.paused === true);
}

async function call(body: Record<string, unknown>): Promise<Snapshot & { code?: string }> {
  const response = await fetch("/api/demos/store", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw await failure(response);
  return response.json();
}

/**
 * The agent's changes a new state brings, as one batch: every log entry an agent
 * made that the previous state did not have, with the orders each touched. A
 * change and its undo arriving together cancel out, so only what stands, or the
 * undo of a change already announced, is news.
 */
export function remoteBatch(previousLog: ChangeLogEntry[], log: ChangeLogEntry[], events: ChangeEvent[]): RemoteChange[] {
  const key = (entry: ChangeLogEntry) => `${entry.id}:${entry.undone ? 1 : 0}`;
  const seen = new Set(previousLog.map(key));
  const idsOf = new Map(events.flatMap((event) => (event.kind === "change" ? [[event.id, event.ids] as const] : [])));
  const fresh = log.filter((entry) => entry.source === "mcp" && !seen.has(key(entry)));
  const cancelled = new Set(fresh.filter((entry) => !entry.undone && fresh.some((other) => other.undone && other.id === entry.id)).map((entry) => entry.id));
  return fresh.filter((entry) => !cancelled.has(entry.id)).map((entry) => ({ ...entry, ids: (entry.id && idsOf.get(entry.id)) || [] }));
}

/** The store, followed: pairing state, the OrderEditsStore for the provider, and the page's hooks into it. */
export function useDemoStore(demo: string) {
  const [connection, setConnection] = React.useState<DemoConnection>({ status: "local" });
  const code = connection.status === "paired" ? connection.code : null;
  const listeners = React.useRef(new Set<(state: { edits: OrderEdits; log: ChangeLogEntry[]; events: ChangeEvent[] }) => void>());
  const latest = React.useRef<Snapshot | null>(null);
  const remoteListeners = React.useRef(new Set<(batch: RemoteChange[]) => void>());
  const showListeners = React.useRef(new Set<(request: ShowRequest) => void>());
  const shownIds = React.useRef(new Set<string>());
  const [page, setPage] = React.useState<PageState | null>(null);

  /* A newer snapshot replaces the page's state; an older one (a poll that raced a write) is ignored. */
  const adopt = React.useCallback((snapshot: Snapshot) => {
    const previous = latest.current;
    if (previous && snapshot.version <= previous.version) return;
    latest.current = snapshot;
    setPage(snapshot.page);
    const { edits, log } = replayChanges(snapshot.events, baseValues);
    for (const listener of listeners.current) listener({ edits, log, events: snapshot.events });
    /* Changes made elsewhere since the last snapshot: an agent's, announced so the page can show them. */
    if (previous) {
      const batch = remoteBatch(previous.log, log, snapshot.events);
      if (batch.length) for (const listener of remoteListeners.current) listener(batch);
    }
    if (snapshot.show && !shownIds.current.has(snapshot.show.id)) {
      shownIds.current.add(snapshot.show.id);
      for (const listener of showListeners.current) listener(snapshot.show);
    }
  }, []);

  /* Gives the store up only when it is gone or the demos are paused; a passing failure while paired is retried by the next poll. */
  const refuse = React.useCallback((error: unknown) => {
    if (latest.current && !(error instanceof StoreCallError && error.final)) return;
    sessionStorage.removeItem(STORE_KEY);
    latest.current = null;
    setConnection({ status: "refused", notice: error instanceof Error ? error.message : "The demo store did not answer." });
  }, []);

  /** Opens a store seeded with the page's changes so far. */
  const open = React.useCallback(
    async (events: ChangeEvent[]) => {
      setConnection({ status: "opening" });
      try {
        const opened = await call({ op: "open", demo, events });
        const snapshot = await fetchSnapshot(opened.code!, -1);
        latest.current = null;
        adopt(snapshot);
        sessionStorage.setItem(STORE_KEY, opened.code!);
        setConnection({ status: "paired", code: opened.code! });
      } catch (error) {
        refuse(error);
      }
    },
    [demo, adopt, refuse],
  );

  /** Follows an existing store by its code. */
  const join = React.useCallback(
    async (joinCode: string) => {
      setConnection({ status: "opening" });
      try {
        const snapshot = await fetchSnapshot(joinCode, -1);
        latest.current = null;
        adopt(snapshot);
        sessionStorage.setItem(STORE_KEY, joinCode);
        setConnection({ status: "paired", code: joinCode });
      } catch (error) {
        refuse(error);
      }
    },
    [adopt, refuse],
  );

  /** Stops following the store; the page keeps what it shows and goes on alone. */
  const leave = React.useCallback(() => {
    sessionStorage.removeItem(STORE_KEY);
    latest.current = null;
    setConnection({ status: "local" });
  }, []);

  /* A link with ?store=, or a reload of a paired tab, follows that store. */
  React.useEffect(() => {
    const fromLink = new URL(window.location.href).searchParams.get("store");
    const saved = fromLink ?? sessionStorage.getItem(STORE_KEY);
    if (!saved) return;
    /* A task of its own: the pairing's first state lands after the page's first paint, not inside this effect. */
    const task = setTimeout(() => void join(saved.trim().toUpperCase()));
    return () => clearTimeout(task);
  }, [join]);

  /* The poll: the version alone each time, the log when it moved. */
  React.useEffect(() => {
    if (!code) return;
    let stopped = false;
    const tick = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const snapshot = await fetchSnapshot(code, latest.current?.version ?? -1);
        if (!stopped && "events" in snapshot) adopt(snapshot);
      } catch (error) {
        if (!stopped) refuse(error);
      }
    };
    const timer = setInterval(tick, POLL_INTERVAL);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [code, adopt, refuse]);

  const send = React.useCallback(
    (body: Record<string, unknown>) => {
      if (!code) return;
      call({ ...body, code }).then(adopt, refuse);
    },
    [code, adopt, refuse],
  );

  /** The OrderEditsStore the provider follows while paired; null while the page is on its own. */
  const store = React.useMemo<OrderEditsStore | null>(() => {
    if (!code) return null;
    return {
      change: (entry) => send({ op: "change", ...entry }),
      undo: (id, source) => send({ op: "undo", id, source }),
      subscribe: (listener) => {
        listeners.current.add(listener);
        if (latest.current) {
          const { edits, log } = replayChanges(latest.current.events, baseValues);
          listener({ edits, log, events: latest.current.events });
        }
        return () => {
          listeners.current.delete(listener);
        };
      },
    };
  }, [code, send]);

  /* What the page shows, sent when it changes and at most twice a second. */
  const reported = React.useRef("");
  const pending = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const report = React.useCallback(
    (state: Omit<PageState, "at">) => {
      if (!code) return;
      const body = JSON.stringify(state);
      if (body === reported.current) return;
      if (pending.current) clearTimeout(pending.current);
      pending.current = setTimeout(() => {
        reported.current = body;
        send({ op: "page", page: state });
      }, REPORT_SETTLE);
    },
    [code, send],
  );

  const onRemote = React.useCallback((listener: (batch: RemoteChange[]) => void) => {
    remoteListeners.current.add(listener);
    return () => {
      remoteListeners.current.delete(listener);
    };
  }, []);
  const onShow = React.useCallback((listener: (request: ShowRequest) => void) => {
    showListeners.current.add(listener);
    return () => {
      showListeners.current.delete(listener);
    };
  }, []);
  const shown = React.useCallback((id: string) => send({ op: "shown", id }), [send]);
  const reset = React.useCallback(() => send({ op: "reset" }), [send]);

  return { connection, code, store, open, join, leave, report, onRemote, onShow, shown, reset, page };
}

async function fetchSnapshot(code: string, since: number): Promise<Snapshot> {
  const response = await fetch(`/api/demos/store?code=${encodeURIComponent(code)}&since=${since}`, { cache: "no-store" });
  if (!response.ok) throw await failure(response);
  return response.json();
}

/** An order's values over some edits, for a readout of a change made elsewhere. */
export const valuesOver = (edits: OrderEdits) => (id: string) => {
  const values = baseValues(id);
  return values && withEdit(values, edits[id]);
};
