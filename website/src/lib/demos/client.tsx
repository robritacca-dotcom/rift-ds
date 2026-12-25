"use client";

/**
 * The page's side of a demo store (lib/demos/store.ts, over app/api/demos/store).
 *
 * Until someone connects an agent, the page keeps its changes itself, as the
 * Rift demo does. `open` uploads them into a new store and the page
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
 * - the page reports what it shows (`report`), so an agent knows what "these" are;
 * - the agent is read from each state (`agent`): the name it gave and whether a
 *   preview of its waits, which the MCP button wears as the agent's mark.
 *
 * A refusal (a pause, a limit, Redis down) leaves the page on its own with what it
 * already had, and says why; nothing breaks.
 */

import React from "react";
import { seededValues } from "@/lib/demos/rift-catalogue";
import { replayChanges, withEdit, type ChangeEvent, type ChangeLogEntry, type OrderEdits } from "@/lib/order-actions";
import type { OrderEditsStore } from "@/components/templates/MerchantSales/orderEdits";
import type { StudioRecordsStore } from "@/components/demos/studio/records";
import type { RecordEvent } from "@/lib/demos/engine/records";
import { inReel } from "./reel";
import type { PageState, ShowRequest } from "./store";
import type { ActionPermissions } from "rift-ds/chat/actions";
import { demoById } from "@/data/demos";
/** Where a paired tab keeps its store's code across reloads: one key per demo (the Rift demo's kept its first name), so a tab of one demo never rejoins another's store. */
const storeKeyOf = (demo: string) => (demo === "rift" ? "rift-demo-store" : `${demo}-demo-store`);
/** How often a paired page asks whether the store moved: a network poll, not a motion timing. */
const POLL_INTERVAL = 2000;
/** How long the page waits for its view to settle before reporting it. */
const REPORT_SETTLE = 500;


/** A change made elsewhere (an agent's), as the page announces it: its log entry and the orders it touched. */
export type RemoteChange = ChangeLogEntry & { ids: string[] };

/** Something an agent waits for the person to allow, as the page is told it: a change it previewed, or a feature to read. */
export type AgentAsk = { id: string; /** When it asked. */ at: number; kind: "act" | "read"; client: string | null; feature?: string; action?: string; ids?: string[]; params?: Record<string, unknown>; /** For several changes in order: each of them, and the actions among them the person is asked about. */ steps?: { action: string; ids: string[]; params?: Record<string, unknown> }[]; actions?: string[]; /** Set once nothing more can come of it, and how it ended. */ ended?: { how: "expired" | "declined"; at: number } };

type Snapshot = { version: number; asks?: AgentAsk[]; events: RecordEvent[]; log: ChangeLogEntry[]; page: PageState | null; show: ShowRequest | null; waiting?: number; waitingClient?: string | null; agent?: { client: string | null; ago: number; failed: boolean } | null };

/**
 * The agent on the other end of a paired store, as far as the page can tell:
 * the last name it gave, whether a preview of its is waiting to be applied,
 * whether it called within AGENT_ACTIVE_MS (working) or that call failed, and
 * how long until those two lapse. Thinking happens inside the agent, between
 * its calls, so the page never sees it.
 */
/** `present`: an agent has joined or called this store, named or not, so the page shows its mark (a glyph until it names itself). */
export type ConnectedAgent = { client: string | null; present: boolean; waiting: boolean; working: boolean; failed: boolean; settlesIn: number };

/** How long after an agent's call the page still shows it working, or its failure: long enough to span the gap between one call and the next. */
export const AGENT_ACTIVE_MS = 10_000;

const NO_AGENT: ConnectedAgent = { client: null, present: false, waiting: false, working: false, failed: false, settlesIn: 0 };

const sameAgent = (a: ConnectedAgent, b: ConnectedAgent) => a.client === b.client && a.present === b.present && a.waiting === b.waiting && a.working === b.working && a.failed === b.failed;

/** The agent a snapshot shows: the latest name an agent gave (a change it made, or a view it asked for) and whether it holds a preview. */
export function agentOf(snapshot: Pick<Snapshot, "log" | "show" | "waiting" | "waitingClient" | "agent">): ConnectedAgent {
  const fromLog = [...snapshot.log].reverse().find((entry) => entry.source === "mcp" && entry.client)?.client;
  const beat = snapshot.agent;
  const fresh = beat ? beat.ago < AGENT_ACTIVE_MS : false;
  return {
    client: beat?.client ?? snapshot.waitingClient ?? fromLog ?? snapshot.show?.client ?? null,
    present: Boolean(beat) || Boolean(fromLog) || (snapshot.waiting ?? 0) > 0,
    waiting: (snapshot.waiting ?? 0) > 0,
    working: fresh && !beat!.failed,
    failed: fresh && beat!.failed,
    settlesIn: fresh ? AGENT_ACTIVE_MS - beat!.ago : 0,
  };
}

export type DemoConnection =
  | { status: "local" }
  | { status: "opening" }
  | { status: "paired"; code: string }
  /** `dropped`: the page lost or could not follow a store without the person having just pressed Connect, so it has to say so itself. */
  | { status: "refused"; notice: string; dropped: boolean };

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
export function remoteBatch(previousLog: ChangeLogEntry[], log: ChangeLogEntry[], events: readonly RecordEvent[]): RemoteChange[] {
  const key = (entry: ChangeLogEntry) => `${entry.id}:${entry.undone ? 1 : 0}`;
  const seen = new Set(previousLog.map(key));
  /* The records each change touched: the ones it edited, or the one a created record was made from. */
  const idsOf = new Map<string, string[]>(events.flatMap((event): [string, string[]][] => (event.kind === "change" ? [[event.id, event.ids]] : event.kind === "create" && event.from ? [[event.id, [event.from]]] : [])));
  const fresh = log.filter((entry) => entry.source === "mcp" && !seen.has(key(entry)));
  const cancelled = new Set(fresh.filter((entry) => !entry.undone && fresh.some((other) => other.undone && other.id === entry.id)).map((entry) => entry.id));
  return fresh.filter((entry) => !cancelled.has(entry.id)).map((entry) => ({ ...entry, ids: (entry.id && idsOf.get(entry.id)) || [] }));
}

/** The store, followed: pairing state, the OrderEditsStore for the provider, and the page's hooks into it. */
export function useDemoStore(demo: string) {
  /* A code from a link or a reload is followed only when it is this demo's (its registry prefix). */
  const ours = React.useCallback((code: string) => code.startsWith(`${demoById(demo)?.codePrefix ?? ""}-`), [demo]);
  const [connection, setConnection] = React.useState<DemoConnection>({ status: "local" });
  const code = connection.status === "paired" ? connection.code : null;
  const listeners = React.useRef(new Set<(snapshot: Snapshot) => void>());
  const latest = React.useRef<Snapshot | null>(null);
  const remoteListeners = React.useRef(new Set<(batch: RemoteChange[], events: readonly RecordEvent[]) => void>());
  const showListeners = React.useRef(new Set<(request: ShowRequest) => void>());
  const shownIds = React.useRef(new Set<string>());
  const [page, setPage] = React.useState<PageState | null>(null);
  const [agent, setAgent] = React.useState<ConnectedAgent>(NO_AGENT);
  const [allAsks, setAsks] = React.useState<AgentAsk[]>([]);
  const asks = React.useMemo(() => allAsks.filter((ask) => !ask.ended), [allAsks]);
  const endedAsks = React.useMemo(() => allAsks.filter((ask) => ask.ended), [allAsks]);

  /* A newer snapshot replaces the page's state; an older one (a poll that raced a write) is ignored. */
  const adopt = React.useCallback((snapshot: Snapshot) => {
    const previous = latest.current;
    if (previous && snapshot.version <= previous.version) return;
    latest.current = snapshot;
    setPage(snapshot.page);
    setAsks((current) => (JSON.stringify(current) === JSON.stringify(snapshot.asks ?? []) ? current : (snapshot.asks ?? [])));
    /* The log as the server read it, through the demo's own records. */
    const log = snapshot.log;
    const next = agentOf({ log, show: snapshot.show, waiting: snapshot.waiting, waitingClient: snapshot.waitingClient, agent: snapshot.agent });
    setAgent((current) => (sameAgent(current, next) ? current : next));
    for (const listener of listeners.current) listener(snapshot);
    /* Changes made elsewhere since the last snapshot: an agent's, announced so the page can show them. */
    if (previous) {
      const batch = remoteBatch(previous.log, log, snapshot.events);
      if (batch.length) for (const listener of remoteListeners.current) listener(batch, snapshot.events);
    }
    if (snapshot.show && !shownIds.current.has(snapshot.show.id)) {
      shownIds.current.add(snapshot.show.id);
      for (const listener of showListeners.current) listener(snapshot.show);
    }
  }, []);

  /* Gives the store up only when it is gone or the demos are paused; a passing failure while paired is retried by the next poll. */
  const refuse = React.useCallback((error: unknown, dropped = true) => {
    if (latest.current && !(error instanceof StoreCallError && error.final)) return;
    sessionStorage.removeItem(storeKeyOf(demo));
    latest.current = null;
    /* Nothing is left to answer an agent through, so its question goes with the store. */
    setAgent(NO_AGENT);
    setAsks([]);
    const notice = error instanceof Error ? error.message : "The demo store did not answer.";
    /* The poll and the page's report can both meet the same pause: the first says it. */
    setConnection((current) => (current.status === "refused" ? current : { status: "refused", notice, dropped }));
  }, [demo]);

  /** Opens a store seeded with the page's changes so far, and what the person had let Rift AI do. */
  const open = React.useCallback(
    async (events: readonly RecordEvent[], permissions?: ActionPermissions) => {
      setConnection({ status: "opening" });
      try {
        const opened = await call({ op: "open", demo, events, ...(permissions ? { permissions } : {}) });
        const snapshot = await fetchSnapshot(opened.code!, -1);
        latest.current = null;
        adopt(snapshot);
        sessionStorage.setItem(storeKeyOf(demo), opened.code!);
        setConnection({ status: "paired", code: opened.code! });
      } catch (error) {
        refuse(error, false);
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
        sessionStorage.setItem(storeKeyOf(demo), joinCode);
        setConnection({ status: "paired", code: joinCode });
      } catch (error) {
        refuse(error);
      }
    },
    [adopt, refuse, demo],
  );

  /** Stops following the store; the page keeps what it shows and goes on alone. */
  /* Working and a failure lapse on their own once the agent has gone quiet, with no snapshot to say so. */
  React.useEffect(() => {
    if (!agent.settlesIn) return;
    const timer = setTimeout(() => setAgent((current) => ({ ...current, working: false, failed: false, settlesIn: 0 })), agent.settlesIn);
    return () => clearTimeout(timer);
  }, [agent]);

  const leave = React.useCallback(() => {
    sessionStorage.removeItem(storeKeyOf(demo));
    latest.current = null;
    setAgent(NO_AGENT);
    setAsks([]);
    setConnection({ status: "local" });
  }, [demo]);

  /* A link with ?store=, or a reload of a paired tab, follows that store. */
  React.useEffect(() => {
    /* The home page's frame shares this tab's storage and must leave its store alone. */
    if (inReel()) return;
    const fromLink = new URL(window.location.href).searchParams.get("store");
    const saved = fromLink ?? sessionStorage.getItem(storeKeyOf(demo));
    if (!saved || !ours(saved.trim().toUpperCase())) return;
    /* A task of its own: the pairing's first state lands after the page's first paint, not inside this effect. */
    const task = setTimeout(() => void join(saved.trim().toUpperCase()));
    return () => clearTimeout(task);
  }, [join, ours, demo]);

  const sending = React.useRef<Promise<unknown>>(Promise.resolve());
  const waitingToSend = React.useRef(0);

  /* The poll: the version alone each time, the log when it moved. */
  React.useEffect(() => {
    if (!code) return;
    let stopped = false;
    const tick = async () => {
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const snapshot = await fetchSnapshot(code, latest.current?.version ?? -1);
        if (!stopped && !waitingToSend.current && "events" in snapshot) adopt(snapshot);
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
      /* One at a time, in the order they were made: a step of a sequence may need the one before it. Only the last answer is drawn, so the page never steps back to a half-made change. */
      waitingToSend.current += 1;
      sending.current = sending.current
        .then(() => call({ ...body, code }))
        .then(
          (snapshot) => {
            waitingToSend.current -= 1;
            if (!waitingToSend.current) adopt(snapshot);
          },
          (error: unknown) => {
            waitingToSend.current -= 1;
            refuse(error);
          },
        );
    },
    [code, adopt, refuse],
  );

  /* A listener on every state the store reports, handed the latest at once. */
  const follow = React.useCallback((listener: (snapshot: Snapshot) => void) => {
    listeners.current.add(listener);
    if (latest.current) listener(latest.current);
    return () => {
      listeners.current.delete(listener);
    };
  }, []);

  /** The OrderEditsStore the Rift demo's provider follows while paired; null while the page is on its own, and in a demo whose records are not orders. */
  const store = React.useMemo<OrderEditsStore | null>(() => {
    if (!code || demo !== "rift") return null;
    return {
      change: (entry) => send({ op: "change", ...entry }),
      undo: (id, source) => send({ op: "undo", id, source }),
      subscribe: (listener) =>
        follow((snapshot) => {
          const events = snapshot.events as ChangeEvent[];
          const { edits, log } = replayChanges(events, seededValues);
          listener({ edits, log, events });
        }),
    };
  }, [code, send, follow, demo]);

  /** The records store a demo of several kinds of record follows while paired (components/demos/studio/records.tsx); null while on its own, and on the Rift demo. */
  const records = React.useMemo<StudioRecordsStore | null>(() => {
    if (!code || demo === "rift") return null;
    return {
      change: (intent) => send({ op: "change", ...intent }),
      undo: (id, source) => send({ op: "undo", id, source }),
      subscribe: (listener) => follow((snapshot) => listener(snapshot.events)),
    };
  }, [code, send, follow, demo]);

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

  /** Changes made elsewhere (an agent's), as they arrive, with the log they arrived in, so a page can word each from its own records. */
  const onRemote = React.useCallback((listener: (batch: RemoteChange[], events: readonly RecordEvent[]) => void) => {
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
  /** Connect an agent was pressed: one the person removed may join again. */
  const invite = React.useCallback(() => send({ op: "invite" }), [send]);
  /** The person's answer to something an agent asked to do or read. */
  const answer = React.useCallback(
    (id: string, reply: "once" | "always" | "no") => {
      setAsks((current) => current.filter((ask) => ask.id !== id));
      send({ op: "answer", id, answer: reply });
    },
    [send],
  );

  return { connection, code, store, records, open, join, leave, report, onRemote, onShow, shown, reset, page, agent, asks, endedAsks, answer, invite, follow };
}

async function fetchSnapshot(code: string, since: number): Promise<Snapshot> {
  const response = await fetch(`/api/demos/store?code=${encodeURIComponent(code)}&since=${since}`, { cache: "no-store" });
  if (!response.ok) throw await failure(response);
  return response.json();
}

/** An order's values over some edits, for a readout of a change made elsewhere. */
export const valuesOver = (edits: OrderEdits) => (id: string) => {
  const values = seededValues(id);
  return values && withEdit(values, edits[id]);
};
