/**
 * The browser's half of the table command over the order ledger: one sentence
 * and the table's setup to /api/table-command, a new setup and a one-line account
 * back. The merchant sales template and the labs bench share it, since the route
 * answers over the ledger they both show.
 */

import type { TableToolbarCommandRequest } from "rift-ds/components/TableToolbar/TableToolbar";

export type OrderLedgerTrace = {
  steps: string[];
  turns: number;
  ms: number;
  matching: number;
  usage: { input: number; cached: number; cacheWrite: number; output: number };
};

export async function askOrderLedger(request: TableToolbarCommandRequest) {
  return askTable("orders", request);
}

/** The same command over one of the tables the route can drive, by its id (lib/model-tables.ts, which refuses any other): the ledger, the Rift demo's rollups, or one of Fernwork Studio's tables. */
export async function askTable(table: string, { text, view, signal }: TableToolbarCommandRequest, viewer?: { store: string | null; settings: unknown }) {
  const response = await fetch("/api/table-command", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, view, table, ...(viewer ?? {}) }),
    signal,
  });
  // A platform error page is not JSON; an empty message lets the toolbar say its own.
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(body?.error ?? "");
  return body as { view: TableToolbarCommandRequest["view"]; message: string; trace: OrderLedgerTrace };
}
