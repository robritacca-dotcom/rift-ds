"use client";

/**
 * The orders' edits, for the visit: what the reader has changed
 * through an order action (lib/order-actions.ts), laid over the seeded ledger.
 * The table draws the rows through them, the chat sends them with every request
 * so its answers count them, and a reload, or Reset demo data, starts over.
 *
 * `run` makes a change and hands back its undo, from the selection bar or a
 * confirmed action card alike, and logs both, so the chat is told what has been
 * done since it last spoke; `cards` remembers what became of each card the
 * chat proposed, so a thread re-rendering never offers a confirmed one again.
 *
 * The change and its undo are the pure `applyChange` and `revertChange` in
 * lib/order-actions.ts, shared with a store a server holds. Given a `store`
 * (the /demos pages, lib/demos/client.tsx), the provider follows it: a change
 * made here is sent to it, its undo is the store's, and every state the store
 * reports (an agent's change over MCP included) replaces the page's. With no
 * store, the edits live in the page alone.
 */

import React from "react";
import type { ParamValues } from "@/lib/demos/engine/params";
import { createConfirmationMark, type ActionConfirmation } from "rift-ds/chat/actions";
import { recordNow, seededValues, type FlatEdits } from "@/lib/demos/rift-catalogue";
import { applyChange, planAction, replayChanges, revertChange, type ActionPlan, type ActionReadout, type AppliedChange, type ChangeEvent, type ChangeLogEntry, type OrderEdits, type RiftActionId } from "@/lib/order-actions";


export type Confirmation = ActionConfirmation<RiftActionId>;

/** A card's way out, pressed: Undo reversed a change, Dismiss turned a proposal down. The action and how many orders, for the message that says so. */
export type UndoMark = { action: RiftActionId; count: number; dismissed?: boolean };

export type CardState = { status: "confirmed"; /** The changes it made, by id: undone anywhere (Activity, the chat, an agent), the card says so. */ changes: string[]; undo: () => void; readout: ActionReadout; /** How it was let through, in a demo. */ answered?: "once" | "always" } | { status: "cancelled"; /** Nothing was left to change, so nobody turned it down. */ moot?: boolean; at?: number } | { status: "undone" };

/** Takes a change back; `change` is its id. */
export type ChangeUndo = (() => void) & { change: string };

type EditsValue = {
  edits: OrderEdits;
  getEdits: () => OrderEdits;
  /** What an action would do to these orders now, edits included. */
  plan: (action: RiftActionId, ids: string[], params?: ParamValues) => ActionPlan;
  /** An order's values now, edits included. */
  valuesOf: (id: string) => Record<string, unknown> | undefined;
  /** Makes the change and returns its undo. `approved`: how the person let Rift AI use it, for a change made on its card in a demo. */
  run: (plan: ActionPlan, source: ChangeLogEntry["source"], approved?: "once" | "always", group?: string) => ChangeUndo;
  getLog: () => ChangeLogEntry[];
  /** The changes and undos made on this page, in order: what a store opened now starts from. */
  getEvents: () => ChangeEvent[];
  /** The same changes and undos, as state, for a list that shows them (the Rift demo's activity). */
  events: ChangeEvent[];
  /** Undoes the change with this id, wherever it was made, if it still stands. */
  undoChange: (id: string, source: ChangeLogEntry["source"]) => void;
  /** Marks the next chat message as confirmed on a card, for the request it sends. */
  markConfirmation: (confirmation: Confirmation) => void;
  /** The mark, taken once by the request that carries it, so a later typed "yes" is never taken for a click. */
  takeConfirmation: () => Confirmation | null;
  /** Marks the next chat message as a card's Undo or Dismiss, already made, for the request it sends. */
  markUndo: (undo: UndoMark) => void;
  /** The Undo mark, taken once by the request that carries it, so a typed "undo that" is never taken for a click. */
  takeUndo: () => UndoMark | null;
  /**
   * The orders changed or put back, from anywhere, since the table last showed
   * them: taken once, so the table highlights each change when it is first in
   * front of the reader, there and then or on their next visit to it.
   */
  takeUnshownChanges: () => string[];
  reset: () => void;
  /** Resolves once the store, where there is one, has answered every change sent to it: what a chat request waits for. */
  settled: () => Promise<void>;
  cards: Record<string, CardState>;
  setCard: (id: string, state: CardState) => void;
};

/**
 * A store that holds the edits off the page, so others (another tab, an agent over
 * MCP) can change them too. The page sends its changes and undos; the store
 * reports its state, every time it moves, and the page draws that.
 */
export interface OrderEditsStore {
  /** Sends a change the page made, under the id the page gave it. */
  change: (entry: { id: string; action: RiftActionId; ids: string[]; /** What the action was given beyond its records. */ params?: ParamValues; source: ChangeLogEntry["source"]; /** The person let Rift AI use it this once. */ once?: boolean; /** How the person let Rift AI use it, on its card: this once, or from now on. */ approved?: "once" | "always"; /** The sequence it is a step of. */ group?: string }) => void;
  /** Sends an undo of the change with this id. */
  undo: (id: string, source: ChangeLogEntry["source"]) => void;
  /** Resolves once every change and undo sent so far has been answered: a chat request waits for it, since the chat reads the visitor's records from the same store. A store that answers at once has none. */
  settled?: () => Promise<void>;
  /** Calls back with the store's state now and every time it moves (its edits, the chat's log, and the changes themselves, in order); returns the unsubscribe. */
  subscribe: (listener: (state: { edits: OrderEdits; log: ChangeLogEntry[]; events: ChangeEvent[] }) => void) => () => void;
}

export const newChangeId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

const EditsContext = React.createContext<EditsValue | null>(null);

export function useOrderEdits() {
  const value = React.useContext(EditsContext);
  if (!value) throw new Error("useOrderEdits needs OrderEditsProvider");
  return value;
}

/* How far a server's clock may run behind the page's and its changes still count as made during this visit. */
const CLOCK_SKEW_MS = 5000;

export function OrderEditsProvider({ children, store }: { children: React.ReactNode; store?: OrderEditsStore }) {
  const [edits, setEditsState] = React.useState<OrderEdits>({});
  const [held, setCards] = React.useState<Record<string, CardState>>({});
  /* The transport reads the edits at send time, so they ride a ref beside the state the table draws from. */
  const editsRef = React.useRef<OrderEdits>({});
  const setEdits = React.useCallback((next: OrderEdits) => {
    editsRef.current = next;
    setEditsState(next);
  }, []);
  const getEdits = React.useCallback(() => editsRef.current, []);
  const logRef = React.useRef<ChangeLogEntry[]>([]);
  const getLog = React.useCallback(() => logRef.current, []);
  const eventsRef = React.useRef<ChangeEvent[]>([]);
  const [events, setEventsState] = React.useState<ChangeEvent[]>([]);
  const setEvents = React.useCallback((next: ChangeEvent[]) => {
    eventsRef.current = next;
    setEventsState(next);
  }, []);
  const getEvents = React.useCallback(() => eventsRef.current, []);
  /* Changes made before this visit (a paired store's history) are not news: only those from about now on are shown. Ids, not times, mark what was shown, so a change the page made and the store echoes back shows once. */
  const [visitStart] = React.useState(() => Date.now() - CLOCK_SKEW_MS);
  const shownRef = React.useRef(new Set<string>());
  const takeUnshownChanges = React.useCallback(() => {
    const all = eventsRef.current;
    const fresh = all.filter((event) => event.at >= visitStart && !shownRef.current.has(event.id));
    for (const event of fresh) shownRef.current.add(event.id);
    const idsOf = new Map(all.flatMap((event) => (event.kind === "change" ? [[event.id, event.ids] as const] : [])));
    return [...new Set(fresh.flatMap((event) => (event.kind === "change" ? event.ids : (idsOf.get(event.change) ?? []))))];
  }, [visitStart]);
  /* The package's one-shot mark: set by a card's Confirm, taken by the request it sends, so a typed "yes" never counts. */
  const [{ mark: markConfirmation, take: takeConfirmation }] = React.useState(createConfirmationMark<RiftActionId>);
  const undoRef = React.useRef<UndoMark | null>(null);
  const markUndo = React.useCallback((undo: UndoMark) => {
    undoRef.current = undo;
  }, []);
  const takeUndo = React.useCallback(() => {
    const undo = undoRef.current;
    undoRef.current = null;
    return undo;
  }, []);
  const valuesOf = React.useCallback((id: string) => recordNow(id, editsRef.current as FlatEdits), []);

  const plan = React.useCallback(
    (action: RiftActionId, ids: string[], params?: ParamValues) =>
      planAction(
        action,
        ids.flatMap((id) => {
          const values = recordNow(id, editsRef.current as FlatEdits);
          return values ? [{ id, values }] : [];
        }),
        params,
      ),
    [],
  );

  /* An Undo pressed later goes to the store the page has then: a paused demo gives its store up with the button still on screen. */
  const storeRef = React.useRef(store);
  /* A store, when the page has one, is followed: its state replaces the page's whenever it moves. */
  React.useEffect(() => {
    storeRef.current = store;
    if (!store) return;
    return store.subscribe((state) => {
      logRef.current = state.log;
      setEvents(state.events);
      setEdits(state.edits);
    });
  }, [store, setEdits, setEvents]);

  const run = React.useCallback(
    (next: ActionPlan, source: ChangeLogEntry["source"], approved?: "once" | "always", group?: string) => {
      const id = newChangeId();
      const applied: AppliedChange = applyChange(next, seededValues, editsRef.current);
      logRef.current = [...logRef.current, { id, action: next.action, count: next.ids.length, source }];
      setEvents([...eventsRef.current, { kind: "change", id, action: next.action, ids: next.ids, ...(next.params ? { params: next.params } : {}), source, at: Date.now(), ...(approved ? { approved } : {}), ...(group ? { group } : {}) }]);
      /* Drawn at once, and sent: the store's next state confirms it, or replaces it with what it holds. */
      setEdits(applied.edits);
      store?.change({ id, action: next.action, ids: next.ids, ...(next.params ? { params: next.params } : {}), source, ...(approved === "once" ? { once: true } : {}), ...(approved ? { approved } : {}), ...(group ? { group } : {}) });
      /* Undo puts back the orders this change touched that still hold what it wrote (revertChange). */
      const undo = () => {
        /* Drawn at once and sent, like the change itself, so it holds when the store cannot be reached. */
        setEdits(revertChange(editsRef.current, applied).edits);
        storeRef.current?.undo(id, source);
        logRef.current = [...logRef.current, { id, action: next.action, count: next.ids.length, source, undone: true }];
        setEvents([...eventsRef.current, { kind: "undo", id: newChangeId(), change: id, source, at: Date.now() }]);
      };
      return Object.assign(undo, { change: id });
    },
    [setEdits, setEvents, store],
  );

  /* An undo by id, for a change made anywhere (the list of changes offers it on each): replayed here from the page's log, and sent to the store when there is one. */
  const undoChange = React.useCallback(
    (id: string, source: ChangeLogEntry["source"]) => {
      storeRef.current?.undo(id, source);
      const { applied } = replayChanges(eventsRef.current, seededValues);
      /* A sequence is named by its group and goes back whole, its latest step first. */
      const steps = eventsRef.current.filter((event): event is Extract<ChangeEvent, { kind: "change" }> => event.kind === "change" && (event.id === id || event.group === id) && applied.has(event.id)).reverse();
      for (const step of steps) {
        setEdits(revertChange(editsRef.current, applied.get(step.id)!).edits);
        logRef.current = [...logRef.current, { id: step.id, action: step.action, count: step.ids.length, source, undone: true }];
        setEvents([...eventsRef.current, { kind: "undo", id: newChangeId(), change: step.id, source, at: Date.now() }]);
      }
    },
    [setEdits, setEvents],
  );

  const settled = React.useCallback(() => storeRef.current?.settled?.() ?? Promise.resolve(), []);
  const reset = React.useCallback(() => {
    logRef.current = [];
    setEvents([]);
    setEdits({});
    setCards({});
  }, [setEdits, setEvents]);
  /* A confirmed card whose changes were all undone somewhere else is undone too, so no card offers to undo them again. */
  const cards = React.useMemo(() => {
    const undone = new Set(events.flatMap((event) => (event.kind === "undo" ? [event.change] : [])));
    if (!undone.size) return held;
    /* An agent undoes a sequence by its group. */
    for (const event of events) if (event.kind === "change" && event.group && undone.has(event.group)) undone.add(event.id);
    return Object.fromEntries(Object.entries(held).map(([id, state]): [string, CardState] => [id, state.status === "confirmed" && state.changes.every((change) => undone.has(change)) ? { status: "undone" } : state]));
  }, [held, events]);
  const setCard = React.useCallback((id: string, state: CardState) => setCards((current) => ({ ...current, [id]: state.status === "cancelled" ? { ...state, at: Date.now() } : state })), []);

  const value = React.useMemo(
    () => ({ edits, getEdits, plan, valuesOf, run, getLog, getEvents, events, undoChange, markConfirmation, takeConfirmation, markUndo, takeUndo, takeUnshownChanges, reset, settled, cards, setCard }),
    [edits, getEdits, plan, valuesOf, run, getLog, getEvents, events, undoChange, markConfirmation, takeConfirmation, markUndo, takeUndo, takeUnshownChanges, reset, settled, cards, setCard],
  );
  return <EditsContext.Provider value={value}>{children}</EditsContext.Provider>;
}
