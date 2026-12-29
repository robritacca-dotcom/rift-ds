/**
 * What the Shop's page and an outside agent say to each other, as the page's
 * agent parts take it (components/demos/agent.tsx, ConnectPanel, the Activity
 * page): the pairing's state, the agent's mark, a change waiting on the
 * person, a change an agent made, a view it asked the page to show, and what
 * the page reports of itself. `useShopAgents` (./agents.ts) fills these from
 * the Shop's server (rift-ds/app).
 *
 * Types and one pure function, so a test and a server module can read them
 * with no React.
 */

import type { ChangeLogEntry } from "@/lib/order-actions";
import type { ControlReading, ControlRequest } from "../controls";
import type { RecordEvent } from "../engine/records";
import type { TableChange } from "../engine/table-change";

/** What the page says it shows: the path, the ticked orders, and how its table is set. */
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
  /** The table it is for: "orders", or an id of lib/demos/tables.ts. Absent on a request that names none, which means the orders table. */
  table?: string;
  view: TableChange;
  /** Controls the agent asked to set, by id, beside (or instead of) the view; the page checks each against its registration. */
  controls?: ControlRequest[];
  client?: string;
  at: number;
}

/** A change made elsewhere (an agent's, or Rift AI's on a card), as the page announces it: its log entry and the records it touched. */
export type RemoteChange = ChangeLogEntry & { ids: string[] };

/** A change an agent waits for the person to allow, as the page is told it. */
export type AgentAsk = { id: string; /** When it asked. */ at: number; kind: "act" | "read"; client: string | null; feature?: string; action?: string; ids?: string[]; params?: Record<string, unknown>; /** For several changes in order: each of them, and the actions among them the person is asked about. */ steps?: { action: string; ids: string[]; params?: Record<string, unknown> }[]; actions?: string[]; /** Set once nothing more can come of it, and how it ended. */ ended?: { how: "expired" | "declined"; at: number } };

/**
 * The agent on the other end of a paired Shop, as far as the page can tell:
 * the name it gave, whether a change of its waits on the person, whether it
 * called within AGENT_ACTIVE_MS (working) or that call failed, and how long
 * until those two lapse. Thinking happens inside the agent, between its
 * calls, so the page never sees it.
 */
/** `present`: an agent has joined this Shop, so the page shows its mark. */
export type ConnectedAgent = { client: string | null; present: boolean; waiting: boolean; working: boolean; failed: boolean; settlesIn: number };

/** How long after an agent's call the page still shows it working: long enough to span the gap between one call and the next. */
export const AGENT_ACTIVE_MS = 10_000;

export type DemoConnection =
  | { status: "local" }
  | { status: "opening" }
  | { status: "paired"; code: string }
  /** `dropped`: the page lost or could not follow a Shop without the person having just pressed Connect, so it has to say so itself. */
  | { status: "refused"; notice: string; dropped: boolean };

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
