"use client";

/**
 * What the reader points at on the Rift demo, in the orders chat's own words.
 * The library's focus engine (rift-ds/chat's ReaderFocusProvider) hears the ticks of every table, every
 * highlight and the open record; this only says which order, customer or
 * product each one is, so the server can look it up instead of trusting the
 * words on the page.
 */

import type { ReaderFocus } from "rift-ds/chat";
import { ordersFocus, type ChatFocus, type RowsTable } from "@/components/templates/MerchantSales/chatFocus";
import { COLUMN_KEYS } from "@/data/order-ledger";
import type { FlatEdits } from "@/lib/demos/rift-catalogue";
import { RIFT_RECORD_KINDS, RIFT_RECORD_PAGES, findRiftRecord, riftRecordName } from "@/lib/demos/rift-records";

/* A table is known by its caption's slug: "customers-last-12-months" is Customers. */
const rowsTableOf = (table: string): RowsTable | null => RIFT_RECORD_PAGES.filter((id) => id !== "orders").find((id) => table === id || table.startsWith(`${id}-`)) ?? null;

export function riftFocus(focus: ReaderFocus, edits: FlatEdits): ChatFocus | null {
  if (focus.kind === "rows") {
    const table = rowsTableOf(focus.table);
    return table ? { kind: "rows", table, ids: [...focus.ids], all: focus.all } : ordersFocus(focus);
  }
  if (focus.kind === "record") {
    const page = RIFT_RECORD_PAGES.find((id) => RIFT_RECORD_KINDS[id].noun === focus.recordKind);
    return page ? { kind: "record", page, id: focus.id, name: focus.label } : ordersFocus(focus);
  }
  const base = ordersFocus(focus);
  if (base?.kind !== "text") return base;
  const { place } = focus;
  /* The row's own record: its id in the big tables, its name in a small one (Top orders, a panel's latest orders). */
  const named = place.rowName ?? "";
  /* A narrow list writes the customer under the order's id, in the same cell. */
  const found = findRiftRecord(place.row ?? "", edits) ?? findRiftRecord(named, edits) ?? findRiftRecord(named.match(/ORD-\d{7}/)?.[0] ?? "");
  const across = place.rows && place.table ? (place.table === "orders" ? ("orders" as const) : rowsTableOf(place.table)) : null;
  const order = found?.page === "orders" ? found.id : null;
  return {
    ...base,
    orderId: order,
    column: order && place.column && COLUMN_KEYS.includes(place.column) ? place.column : null,
    section: null,
    ...(across ? { rows: { table: across, ids: place.rows! } } : {}),
    ...(found && found.page !== "orders" ? { record: { table: found.page, name: riftRecordName(found.page, found.id, edits)! } } : {}),
  };
}
