"use client";

/**
 * The Shop's page and an outside agent, on the framework. It hands the page
 * what the Shop's own store handed it (lib/demos/client.tsx: the pairing, the
 * agent's mark, what waits on the person, what an agent asked the page to
 * show), read from the Shop's server (rift-ds/app) in place of that store, so
 * every part of the page that speaks of an agent goes on as it did:
 *
 * - Connect asks for the code the visitor's Shop is joined by, and a link
 *   with `?store=` makes this browser that Shop's;
 * - the agent is read from the server's list of the ones connected, and its
 *   requests from the changes waiting on the person;
 * - a page or a control an agent asked for is done once, and said done;
 * - what the page shows is reported while it is paired.
 *
 * While paired the server is asked every two seconds whether anything moved,
 * since an agent acts from elsewhere.
 */

import React from "react";
import type { AppPreview } from "rift-ds/app/server";
import { AGENT_ACTIVE_MS, remoteBatch, type AgentAsk, type ConnectedAgent, type DemoConnection, type RemoteChange } from "@/lib/demos/client";
import { NO_TABLE_CHANGE } from "@/lib/demos/engine/table-change";
import type { RecordEvent } from "@/lib/demos/engine/records";
import type { ChangeEvent, ChangeLogEntry } from "@/lib/order-actions";
import { inReel } from "../reel";
import type { PageState, ShowRequest } from "../store";
import { realTime } from "./clock";
import type { ShopStore } from "./client";

const CODE_ENDPOINT = "/api/demos/shop/code";
const STORE_KEY = "rift-shop-code";
const SHOP_CODE = /^SHOP-[A-Z0-9]{6}$/;
/** How often a paired page asks whether anything moved: a network poll, not a motion timing. */
const POLL_INTERVAL = 2000;
const NO_AGENT: ConnectedAgent = { client: null, present: false, waiting: false, working: false, failed: false, settlesIn: 0 };
const nothing = () => null;

async function codeCall(method: "GET" | "POST", code?: string): Promise<{ code?: string }> {
  const response = await fetch(CODE_ENDPOINT, { method, ...(code ? { headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) } : {}), cache: "no-store" });
  const body = (await response.json().catch(() => ({}))) as { code?: string; error?: string };
  if (!response.ok) throw new Error(body.error ?? "The demo did not answer.");
  return body;
}

/* The changes Rift AI made on a card of the chat that a new state brings, the same way an agent's are gathered: what the page did not send itself, net of any undone within it. */
function cardBatch(previous: ChangeLogEntry[], log: ChangeLogEntry[], events: ChangeEvent[], sent: (id: string) => boolean): RemoteChange[] {
  const key = (entry: ChangeLogEntry) => `${entry.id}:${entry.undone ? 1 : 0}`;
  const seen = new Set(previous.map(key));
  const idsOf = new Map(events.flatMap((event) => (event.kind === "change" ? [[event.id, event.ids] as const] : [])));
  const fresh = log.filter((entry) => entry.source === "chat" && entry.id && !sent(entry.id) && !seen.has(key(entry)));
  const cancelled = new Set(fresh.filter((entry) => !entry.undone && fresh.some((other) => other.undone && other.id === entry.id)).map((entry) => entry.id));
  return fresh.filter((entry) => !cancelled.has(entry.id)).map((entry) => ({ ...entry, ids: idsOf.get(entry.id!) ?? [] }));
}

/** A change waiting on the person, as the page lists an agent's request. */
const askOf = (preview: AppPreview, at: number): AgentAsk => ({
  id: preview.id,
  at,
  kind: "act",
  client: preview.client ?? null,
  action: preview.action,
  ids: [...preview.ids],
  params: (preview.params ?? {}) as Record<string, unknown>,
  ...(preview.steps ? { steps: preview.steps.map((step) => ({ action: step.action, ids: [...(step.ids ?? [])], params: (step.params ?? {}) as Record<string, unknown> })) } : {}),
});

/** The Shop's agents, in the shape the page's agent parts take. `openPage` takes the reader to a page an agent asked for. */
export function useShopAgents(shop: ShopStore, openPage: (path: string) => void) {
  const { connection: app } = shop;
  const state = React.useSyncExternalStore(app.subscribe, app.getState, nothing);
  const [connection, setConnection] = React.useState<DemoConnection>({ status: "local" });
  const code = connection.status === "paired" ? connection.code : null;

  /** Connect an agent: the code this visitor's Shop is joined by. Asking names the visitor, where nothing had. */
  const open = React.useCallback(async () => {
    setConnection({ status: "opening" });
    try {
      const { code: mine } = await codeCall("GET");
      sessionStorage.setItem(STORE_KEY, mine!);
      setConnection({ status: "paired", code: mine! });
    } catch (error) {
      setConnection({ status: "refused", notice: error instanceof Error ? error.message : "The demo did not answer.", dropped: false });
    }
  }, []);

  /** A code somebody was handed: this browser becomes that Shop's, and the page reads it. */
  const join = React.useCallback(
    async (joinCode: string) => {
      setConnection({ status: "opening" });
      try {
        await codeCall("POST", joinCode);
        await shop.start();
        sessionStorage.setItem(STORE_KEY, joinCode);
        setConnection({ status: "paired", code: joinCode });
      } catch (error) {
        sessionStorage.removeItem(STORE_KEY);
        setConnection({ status: "refused", notice: error instanceof Error ? error.message : "The demo did not answer.", dropped: true });
      }
    },
    [shop],
  );

  const leave = React.useCallback(() => {
    sessionStorage.removeItem(STORE_KEY);
    setConnection({ status: "local" });
  }, []);

  /* A link with ?store=, or a reload of a paired tab. */
  React.useEffect(() => {
    if (inReel()) return;
    const fromLink = new URL(window.location.href).searchParams.get("store")?.trim().toUpperCase();
    const saved = sessionStorage.getItem(STORE_KEY);
    const task = setTimeout(() => {
      if (fromLink && SHOP_CODE.test(fromLink)) void join(fromLink);
      else if (saved) void open();
    });
    return () => clearTimeout(task);
  }, [join, open]);

  /* While paired and waiting for an agent to join, the server is asked whether one has; once one is connected the app's own provider keeps asking (rift-ds/app's useApp). */
  const joined = Boolean(state?.agents.some((one) => one.status === "connected"));
  React.useEffect(() => {
    if (!code || joined) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void app.refresh();
    }, POLL_INTERVAL);
    return () => clearInterval(timer);
  }, [code, joined, app]);

  /* What waits on the person, each from when the page first saw it. */
  const [now, setNow] = React.useState(() => Date.now());
  const [seenAt, setSeenAt] = React.useState<Readonly<Record<string, number>>>({});
  /* Noted as it is first drawn, from the page's own clock. */
  const unseen = (state?.asks ?? []).filter((preview) => !(preview.id in seenAt));
  if (unseen.length) setSeenAt({ ...seenAt, ...Object.fromEntries(unseen.map((preview) => [preview.id, now])) });
  const asks = React.useMemo<AgentAsk[]>(() => (state?.asks ?? []).map((preview) => askOf(preview, seenAt[preview.id] ?? now)), [state?.asks, seenAt, now]);
  const endedAsks = React.useMemo<AgentAsk[]>(() => [], []);
  const answer = React.useCallback(
    (id: string, reply: "once" | "always" | "no") => {
      void app.answer(id, reply).then(() => shop.start(), () => shop.start());
    },
    [app, shop],
  );

  /* The agent in front: the one that called last, working while its calls are still coming. */
  const agent = React.useMemo<ConnectedAgent>(() => {
    const connected = (state?.agents ?? []).filter((one) => one.status === "connected");
    if (!connected.length) return NO_AGENT;
    const last = [...connected].sort((a, b) => (b.lastUsed ?? b.at).localeCompare(a.lastUsed ?? a.at))[0];
    const ago = last.lastUsed ? now - realTime(last.lastUsed, now) : Infinity;
    const working = ago >= 0 && ago < AGENT_ACTIVE_MS;
    return { client: last.name, present: true, waiting: asks.length > 0, working, failed: false, settlesIn: working ? AGENT_ACTIVE_MS - ago : 0 };
  }, [state?.agents, asks.length, now]);
  React.useEffect(() => {
    const beat = setTimeout(() => setNow(Date.now()), agent.settlesIn || AGENT_ACTIVE_MS);
    return () => clearTimeout(beat);
  }, [agent, state?.agents]);

  /* An agent's changes, as each state of the Shop brings them. */
  const remoteListeners = React.useRef(new Set<(batch: RemoteChange[], events: readonly RecordEvent[]) => void>());
  React.useEffect(() => {
    let previous: ChangeLogEntry[] | null = null;
    return shop.subscribe(({ log, events }) => {
      /* An agent's changes, and the ones Rift AI made on a card of the chat, which the server made and this page only now hears of. */
      const batch = previous ? [...remoteBatch(previous, log, events as readonly RecordEvent[]), ...cardBatch(previous, log, events as ChangeEvent[], shop.sent)] : [];
      previous = log;
      if (batch.length) for (const listener of remoteListeners.current) listener(batch, events as readonly RecordEvent[]);
    });
  }, [shop]);
  const onRemote = React.useCallback((listener: (batch: RemoteChange[], events: readonly RecordEvent[]) => void) => {
    remoteListeners.current.add(listener);
    return () => {
      remoteListeners.current.delete(listener);
    };
  }, []);

  /* A page or a control an agent asked for: done once, and said done. */
  const showListeners = React.useRef(new Set<(request: ShowRequest) => void>());
  const done = React.useRef(new Set<string>());
  React.useEffect(() => {
    for (const show of state?.shows ?? []) {
      if (done.current.has(show.id)) continue;
      done.current.add(show.id);
      if (show.open) openPage(show.open.path);
      else if (show.control) for (const listener of showListeners.current) listener({ id: show.id, view: NO_TABLE_CHANGE, controls: [{ control: show.control.id, value: show.control.value }], client: show.agent, at: Date.now() });
      void app.shown(show.id).catch(() => undefined);
    }
  }, [state?.shows, app, openPage]);
  const onShow = React.useCallback((listener: (request: ShowRequest) => void) => {
    showListeners.current.add(listener);
    return () => {
      showListeners.current.delete(listener);
    };
  }, []);
  /* Said done as it is taken, above. */
  const shown = React.useCallback(() => {}, []);

  /* What the page shows, while an agent is there to read it. */
  const reported = React.useRef("");
  const present = agent.present;
  const report = React.useCallback(
    (page: Omit<PageState, "at">) => {
      if (!present) return;
      const body = JSON.stringify([page.path, page.controls]);
      if (body === reported.current) return;
      reported.current = body;
      void app.reportScreen(page.path, page.controls ?? []).catch(() => undefined);
    },
    [app, present],
  );

  const follow = React.useCallback(() => () => {}, []);
  const nothingToDo = React.useCallback(() => {}, []);
  return { connection, code, store: null, open, join, leave, report, onRemote, onShow, shown, reset: nothingToDo, page: null as PageState | null, agent, asks, endedAsks, answer, invite: nothingToDo, follow };
}
