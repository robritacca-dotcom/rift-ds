/**
 * What a table change over the order ledger is, and how it lands: the shape the
 * models answer in and the pure step that lays one over the table's setup. No
 * rows and no model here, so the browser can import it too: the table command's
 * route runs it on the server, and the merchant sales chat runs it in the page.
 */

import { COLUMN_KEYS } from "@/data/order-ledger";
import type { DataTableFilter as Filter, DataTableView as TableView } from "rift-ds/components/DataTable/DataTable";
import { isValuelessOperator } from "rift-ds/components/DataTable/filters";

/** A change to the table. For each field, null leaves it as it is and a value replaces it whole. */
export type LedgerViewChange = {
  search: string | null;
  filters: Omit<Filter, "id">[] | null;
  sorts: { key: string; direction: "asc" | "desc" }[] | null;
  visibleColumns: string[] | null;
  pinnedColumns: string[] | null;
  grouping: string[] | null;
  density: "default" | "compact" | null;
};

/**
 * The current view with the change laid over it. `keys` is every column the
 * table has: by default the table's own, which its view always lists in full
 * (DataTable's `columnOrder`), so a change to any table hides its own columns,
 * never another table's. The ledger's keys stand in only for a view that names
 * none (the server, before a table is drawn).
 */
export function nextView(current: TableView, view: LedgerViewChange, keys: readonly string[] = current.columnOrder?.length ? current.columnOrder : COLUMN_KEYS): TableView {
  const next: TableView = { ...current, version: 1 };
  if (view.search !== null) next.search = view.search;
  if (view.filters) next.filters = view.filters.map((filter, index) => ({ ...filter, id: `${filter.column}-${index + 1}`, value: isValuelessOperator(filter.operator) ? undefined : filter.value }));
  if (view.sorts) next.sorts = view.sorts;
  if (view.visibleColumns) {
    next.hiddenColumns = keys.filter((key) => !view.visibleColumns!.includes(key));
    next.columnOrder = [...view.visibleColumns, ...next.hiddenColumns];
  }
  if (view.pinnedColumns) next.columnPinning = { start: view.pinnedColumns, end: current.columnPinning?.end ?? [] };
  if (view.grouping) next.grouping = view.grouping;
  if (view.density) next.size = view.density;
  return next;
}

/** A column key as a reader says it: `payment_status` is "payment status". */
const said = (key: string) => key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

/** A list said as a reader would: "a", "a and b", "a, b and c". */
const listed = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`);

/**
 * What a table change did, in one line for the chat's receipt under it:
 * "Filtered by status · Sorted by total, high to low". A field the change
 * leaves alone says nothing; one it clears says so. A change that touches
 * nothing (it never should) reads as the table's view, updated.
 */
export function describeViewChange(view: LedgerViewChange): string {
  const parts: string[] = [];
  if (view.search !== null) parts.push(view.search.trim() ? `Searching “${view.search.trim()}”` : "Search cleared");
  if (view.filters !== null) {
    const columns = [...new Set(view.filters.map((filter) => said(filter.column)))];
    parts.push(columns.length ? `Filtered by ${listed(columns)}` : "No filters");
  }
  if (view.sorts !== null) {
    parts.push(
      view.sorts.length
        ? `Sorted by ${listed(view.sorts.map((sort) => `${said(sort.key)}, ${sort.direction === "asc" ? "low to high" : "high to low"}`))}`
        : "Default order",
    );
  }
  if (view.grouping !== null) parts.push(view.grouping.length ? `Grouped by ${listed(view.grouping.map(said))}` : "Not grouped");
  if (view.visibleColumns !== null) parts.push(`${view.visibleColumns.length} ${view.visibleColumns.length === 1 ? "column" : "columns"} shown`);
  if (view.pinnedColumns !== null) parts.push(view.pinnedColumns.length ? `${listed(view.pinnedColumns.map(said))} pinned` : "Nothing pinned");
  if (view.density !== null) parts.push(view.density === "compact" ? "Compact rows" : "Roomy rows");
  return parts.length ? parts.join(" · ") : "The table's view changed";
}
