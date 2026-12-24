"use client";

/**
 * Fernwork Studio's records for the visit: the changes made to its invoices
 * (lib/demos/studio/actions.ts), as a log replayed over the seed
 * (lib/demos/studio/records.ts), so every page, table and figure reads the
 * ledger through them. The page's own buttons, Rift AI's confirmed card and an
 * agent over MCP all land here, and all of them read the same log.
 *
 * `run` makes a change from its action, its invoices and its params, planned by
 * the one dry run every caller shares, and returns its undo. Until an agent
 * connects, the log lives in the page; given a `store` (lib/demos/client.tsx),
 * the provider follows it: a change made here is sent as what it means (the
 * action, the invoices, the params, under the id the page gave it) and the
 * store plans it again, and every log the store reports replaces the page's.
 *
 * What the person lets Rift AI do comes from the app framework
 * (components/demos/permissions.tsx), which holds each agent's too. The ledger every page
 * reads already leaves out what that person may not see, and a change is refused
 * here as it is in a store when whoever makes it may not.
 *
 * Beside the log it keeps what the chat needs: the mark that the next message
 * was a card's Confirm or Undo (never a typed "yes"), and what became of each
 * card, so a thread re-rendering never offers a confirmed one again.
 */

import React from "react";
import { createConfirmationMark, type ActionConfirmation } from "rift-ds/chat/actions";
import { proposeStudio, studioLedgerAt, studioLog, studioReadout, studioUndoReadout, touchedBy, undoStudioChange, type StudioProposal, type StudioReadout } from "@/lib/demos/studio/records";
import type { StudioActionId } from "@/lib/demos/studio/actions";
import type { ChangeSource, RecordEvent } from "@/lib/demos/engine/records";
import type { ParamValues } from "@/lib/demos/engine/params";
import type { StudioLedger } from "@/data/studio-ledger";
import { demoById } from "@/data/demos";
import { accessOf, defaultSettings, roleOf, type AccessSettings } from "@/lib/demos/access";
import { actionRefusal } from "@/lib/demos/studio/access";
import { standingApproval, type AppAccess } from "@/lib/demos/engine/permissions";
import { settingsFrom } from "@/lib/demos/app";
import { useHeldRecords } from "../permissions";
import { useDemoPermissions } from "../permissionGate";
import { STUDIO_ACTIONS } from "@/lib/demos/studio/actions";
import { ledgerFor } from "@/lib/demos/studio/access";

const STUDIO = demoById("studio")!;

/** A change as the page sends it to a store: what it means, under the id the page gave it. */
export type StudioIntent = { id: string; action: StudioActionId; ids: string[]; params: ParamValues; source: ChangeSource; /** Past a block this once, as the person pressed on Rift AI's card. */ once?: boolean };

/** A store that holds the log off the page, so an agent over MCP changes the same invoices. */
export interface StudioRecordsStore {
  change: (intent: StudioIntent) => void;
  undo: (id: string, source: ChangeSource) => void;
  /** Called with the store's log each time it moves, and at once with the latest. */
  subscribe: (listener: (events: RecordEvent[]) => void) => () => void;
}

export type StudioConfirmation = ActionConfirmation<StudioActionId>;
/** A card's way out, pressed: Undo reversed a change, Dismiss turned a proposal down. */
export type StudioUndoMark = { action: StudioActionId; count: number; dismissed?: boolean };
export type StudioCardState = { status: "confirmed"; change: string; readout: StudioReadout; /** What it touched: the records it changed, or the one it made. */ ids: string[]; /** How it was let through. */ answered?: "once" | "always" } | { status: "cancelled" } | { status: "undone" };

/** An undo made, with what it put back in words, or refused, with why. */
export type StudioUndone = { ok: true; readout: StudioReadout } | { ok: false; problem: string };

/** A change made: its log id, what it did, and its undo. */
export type StudioRun = { change: string; readout: StudioReadout; ids: string[]; undo: (source: ChangeSource) => StudioUndone };

type RecordsValue = {
  today: string;
  events: RecordEvent[];
  /** The records as the person viewing may see them. */
  ledger: StudioLedger;
  /** Who the person viewing is, and what they let Rift AI do (components/demos/permissions.tsx). */
  settings: AccessSettings;
  /** What the person viewing may do. */
  access: AppAccess;
  getEvents: () => RecordEvent[];
  /** What an action would do now, the visit's changes included. Changes nothing. */
  propose: (action: StudioActionId, ids: string[], params?: unknown) => StudioProposal;
  /** Makes the change, if it still plans to change something, and returns what it did and its undo. */
  run: (action: StudioActionId, ids: string[], params: unknown, source: ChangeSource, once?: boolean) => StudioRun | { problems: string[] };
  /** Undoes the change with this id, if it still stands: what it put back, in words. */
  undoChange: (id: string, source: ChangeSource) => StudioUndone;
  markConfirmation: (confirmation: StudioConfirmation) => void;
  takeConfirmation: () => StudioConfirmation | null;
  markUndo: (undo: StudioUndoMark) => void;
  takeUndo: () => StudioUndoMark | null;
  cards: Record<string, StudioCardState>;
  setCard: (id: string, state: StudioCardState) => void;
  reset: () => void;
};

const RecordsContext = React.createContext<RecordsValue | null>(null);

export function useStudioRecords() {
  const value = React.useContext(RecordsContext);
  if (!value) throw new Error("useStudioRecords needs StudioRecordsProvider.");
  return value;
}

const newId = () => crypto.randomUUID();

export function StudioRecordsProvider({ today, store, children }: { today: string; store?: StudioRecordsStore | null; children: React.ReactNode }) {
  const [events, setEvents] = React.useState<RecordEvent[]>([]);
  /* The log as it stands, for a press that reads it before the next render: run and undo move it at once, and every new state moves it after. */
  const latest = React.useRef(events);
  React.useEffect(() => {
    latest.current = events;
  }, [events]);
  const confirmation = React.useRef(createConfirmationMark<StudioActionId>());
  const undoMark = React.useRef<StudioUndoMark | null>(null);
  const [cards, setCards] = React.useState<Record<string, StudioCardState>>({});
  const permissions = useDemoPermissions()!;
  const { assistant } = permissions;
  const settings = React.useMemo<AccessSettings>(() => ({ ...defaultSettings(STUDIO), assistant }), [assistant]);
  /* Read by a press before the next render, as the log is: the permission layer's own latest word. */
  const held = React.useCallback((): AccessSettings => ({ ...defaultSettings(STUDIO), assistant: settingsFrom(permissions.permissions()) }), [permissions]);

  /* Paired, the store's log is the page's: every state it reports replaces this one. */
  React.useEffect(() => store?.subscribe(setEvents), [store]);

  const access = React.useMemo(() => accessOf(STUDIO.id, settings, "person"), [settings]);
  const ledger = React.useMemo(() => ledgerFor(studioLedgerAt(today, events), access), [today, events, access]);

  const propose = React.useCallback(
    (action: StudioActionId, ids: string[], params?: unknown) => proposeStudio(today, latest.current, action, ids, params ?? {}, { source: "bar", at: Date.now(), newId }),
    [today],
  );

  const undoChange = React.useCallback(
    (id: string, source: ChangeSource): StudioUndone => {
      const current = latest.current;
      const target = current.find((event) => event.id === id);
      const refusal = target && target.kind !== "undo" ? actionRefusal(held(), "person", target.action as StudioActionId) : null;
      if (refusal) return { ok: false, problem: refusal };
      /* The change whole: every event of its group, latest first, or a refusal in words when something stands on what it made. */
      const undone = undoStudioChange(today, current, id, { source, at: Date.now(), newId, user: roleOf(STUDIO, held()).id });
      if (!undone.ok) return undone;
      const next = [...current, ...undone.events];
      const before = studioLedgerAt(today, current);
      const after = studioLedgerAt(today, next);
      latest.current = next;
      setEvents(next);
      store?.undo(id, source);
      return { ok: true, readout: studioUndoReadout(undone.ids, before, after) };
    },
    [today, store, held],
  );
  /* The Activity page's lines, and an undo pressed there. */
  const undoFromLog = React.useCallback((id: string) => void undoChange(id, "bar"), [undoChange]);
  useHeldRecords(events, undoFromLog);

  const run = React.useCallback(
    (action: StudioActionId, ids: string[], params: unknown, source: ChangeSource): StudioRun | { problems: string[] } => {
      const refusal = actionRefusal(held(), source === "chat" ? "assistant" : "person", action);
      if (refusal) return { problems: [refusal] };
      const approved = source === "chat" ? (standingApproval(held().assistant, STUDIO_ACTIONS[action]) ?? "once") : undefined;
      const id = newId();
      /* The change is named by its first event's id, the one the page sends a store; any more get fresh ids. */
      let first = true;
      const proposal = proposeStudio(today, latest.current, action, ids, params, { source, at: Date.now(), user: roleOf(STUDIO, held()).id, ...(approved ? { approved } : {}), newId: () => (first ? ((first = false), id) : newId()) });
      if (!proposal.ok) return { problems: proposal.problems };
      if (!proposal.ids.length) return { problems: ["Nothing here can be changed this way any more."] };
      const before = studioLedgerAt(today, latest.current);
      const next = [...latest.current, ...proposal.events];
      latest.current = next;
      setEvents(next);
      store?.change({ id, action, ids: proposal.ids, params: proposal.params, source });
      return {
        change: id,
        /* What it touched: the records it changed, or the document it drafted for a client. */
        ids: touchedBy(proposal.events[0]),
        readout: studioReadout(action, proposal.ids, proposal.params, before, proposal.after, proposal.skipped, "did"),
        undo: (by) => undoChange(id, by),
      };
    },
    [today, store, undoChange, held],
  );

  const value = React.useMemo<RecordsValue>(
    () => ({
      today,
      events,
      ledger,
      settings,
      access,
      getEvents: () => latest.current,
      propose,
      run,
      undoChange,
      markConfirmation: (mark) => confirmation.current.mark(mark),
      takeConfirmation: () => confirmation.current.take(),
      markUndo: (mark) => {
        undoMark.current = mark;
      },
      takeUndo: () => {
        const mark = undoMark.current;
        undoMark.current = null;
        return mark;
      },
      cards,
      setCard: (id, state) => setCards((current) => ({ ...current, [id]: state })),
      reset: () => {
        latest.current = [];
        setEvents([]);
        setCards({});
        permissions.reset();
      },
    }),
    [today, events, ledger, settings, access, permissions, propose, run, undoChange, cards],
  );

  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>;
}

/** The log as the chat and the Activity list read it. */
export const useStudioLog = () => {
  const { today, events } = useStudioRecords();
  return React.useMemo(() => studioLog(today, events), [today, events]);
};
