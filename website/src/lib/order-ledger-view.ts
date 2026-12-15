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
