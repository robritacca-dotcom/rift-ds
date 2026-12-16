/**
 * What a change to a table's view is, and how it lands: the shape every
 * assistant answers in (Rift AI's and Larkspur's set_table, the table command,
 * an agent's demo_show) and the pure step that lays one over a table's setup.
 * It names no table: each table's own check (`viewProblems` in
 * lib/order-ledger-tools.ts) holds a change to its columns before it gets here.
 * No rows, no model and no import from the website, so the browser and the
 * server both run it, and it moves to the package (the plan's
 * `rift-ds/app/actions`) as a move, not a rewrite.
 */

import type { DataTableFilter as Filter, DataTableView as TableView } from "rift-ds/components/DataTable/DataTable";
import { isValuelessOperator } from "rift-ds/components/DataTable/filters";

/** A change to a table. For each field, null leaves it as it is and a value replaces it whole. */
export type TableChange = {
  search: string | null;
  filters: Omit<Filter, "id">[] | null;
  sorts: { key: string; direction: "asc" | "desc" }[] | null;
  visibleColumns: string[] | null;
  pinnedColumns: string[] | null;
  grouping: string[] | null;
  density: "default" | "compact" | null;
};

/** A change that changes nothing, to spread a few fields over. */
export const NO_TABLE_CHANGE: TableChange = { search: null, filters: null, sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null };

/**
 * The current view with the change laid over it. `keys` is every column the
 * table has: by default the table's own, which its view lists in full
 * (DataTable's `columnOrder`), so a change to any table hides its own columns,
 * never another table's. A caller with no drawn view (the table command's
 * route) passes the table's keys.
 */
export function nextView(current: TableView, view: TableChange, keys: readonly string[] = current.columnOrder ?? []): TableView {
  const next: TableView = { ...current, version: 1 };
  if (view.search !== null) next.search = view.search;
  if (view.filters) next.filters = view.filters.map((filter, index) => ({ ...filter, id: `${filter.column}-${index + 1}`, value: isValuelessOperator(filter.operator) ? undefined : filter.value }));
  if (view.sorts) next.sorts = view.sorts;
  if (view.visibleColumns) {
    const all = [...new Set([...keys, ...(current.hiddenColumns ?? []), ...view.visibleColumns])];
    next.hiddenColumns = all.filter((key) => !view.visibleColumns!.includes(key));
    next.columnOrder = [...view.visibleColumns, ...next.hiddenColumns];
  }
  if (view.pinnedColumns) next.columnPinning = { start: view.pinnedColumns, end: current.columnPinning?.end ?? [] };
  if (view.grouping) next.grouping = view.grouping;
  if (view.density) next.size = view.density;
  return next;
}
