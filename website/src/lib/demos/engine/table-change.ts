/**
 * What a change to a table's view is, and how it lands: the shape every
 * assistant answers in (Rift AI's and Larkspur's set_table, the table command,
 * an agent's demo_show), the pure step that lays one over a table's setup, and
 * the words a receipt or a toast says it in. It names no table: each table's
 * own check (`viewProblems` in lib/order-ledger-tools.ts, through
 * lib/model-tables.ts) holds a change to its columns before it gets here. No
 * rows, no model and no import from the website, so the browser and the server
 * both run it, and it moves to the package (the plan's `rift-ds/app`) as a
 * move, not a rewrite.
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
 * table has: by default the table's own, which a drawn table's view always
 * lists in full (DataTable's `columnOrder`), so a change to any table hides its
 * own columns, never another table's. A caller with no drawn view (the table
 * command's route) passes the table's keys. A column already hidden, or one the
 * change shows, is kept in the order even when `keys` missed it, so no column
 * drops out of the table's setup.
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
export function describeViewChange(view: TableChange): string {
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

/** An operator as a reader says it between a column and its value. */
const OPERATOR_WORDS: Record<string, string> = {
  is: "is", isNot: "is not", isAnyOf: "is", isNoneOf: "is not", contains: "contains", notContains: "doesn't contain",
  startsWith: "starts with", endsWith: "ends with", isEmpty: "is empty", isNotEmpty: "isn't empty",
  eq: "=", neq: "≠", lt: "<", lte: "≤", gt: ">", gte: "≥", between: "between", before: "before", after: "after",
  hasAnyOf: "has", hasAllOf: "has all of", hasNoneOf: "has none of", isChecked: "is checked", isNotChecked: "isn't checked",
};

/** One filter as a reader says it: "status is Paid or Refunded", "total > 100". */
function filterSaid(filter: Omit<Filter, "id">): string {
  const words = OPERATOR_WORDS[filter.operator] ?? filter.operator;
  const value = filter.value;
  if (isValuelessOperator(filter.operator) || value === undefined || value === null) return `${said(filter.column)} ${words}`;
  const shown = Array.isArray(value)
    ? filter.operator === "between"
      ? `${value[0] ?? "…"} and ${value[1] ?? "…"}`
      : value.join(filter.operator === "hasAllOf" ? " and " : " or ")
    : String(value);
  return `${said(filter.column)} ${words} ${shown}`;
}

/** The settings a table's view and a change to it share, each as a reader says it; a field the view does not set reads as its default. */
type Said = { search: string; filters: string; sorts: string; columns: string; pinned: string; grouping: string; density: string };

function viewSaid(view: TableView): Said {
  const order = view.columnOrder ?? [];
  const hidden = view.hiddenColumns ?? [];
  return {
    search: view.search?.trim() ? `“${view.search.trim()}”` : "None",
    filters: view.filters?.length ? view.filters.map(filterSaid).join(", ") : "None",
    sorts: view.sorts?.length ? view.sorts.map((sort) => `${said(sort.key)}, ${sort.direction === "asc" ? "low to high" : "high to low"}`).join(", then ") : "Default",
    columns: order.length ? `${order.length - hidden.filter((key) => order.includes(key)).length} shown` : "All shown",
    pinned: view.columnPinning?.start?.length ? listed(view.columnPinning.start.map(said)) : "None",
    grouping: view.grouping?.length ? listed(view.grouping.map(said)) : "None",
    density: view.size === "compact" ? "Compact" : "Roomy",
  };
}

const FACT_LABELS: Record<keyof Said, string> = { search: "Search", filters: "Filter", sorts: "Sort", columns: "Columns", pinned: "Pinned", grouping: "Group", density: "Rows" };
const CHANGE_FIELDS: Record<keyof Said, keyof TableChange> = { search: "search", filters: "filters", sorts: "sorts", columns: "visibleColumns", pinned: "pinnedColumns", grouping: "grouping", density: "density" };

/**
 * What a table change did, as the chat cards' from-to facts: one line for each
 * setting the change touched, "before → after" ("Filter: None → status is
 * Paid"). Without the view before it (a change on a page not yet drawn), each
 * line says only where it landed. `undone` reads the same lines the other way,
 * back to where the table was.
 */
export function viewChangeFacts(before: TableView | null, change: TableChange, { undone = false } = {}): { label: string; value: string }[] {
  const start = before ?? { version: 1 as const };
  const from = viewSaid(start);
  const to = viewSaid(nextView(start, change));
  return (Object.keys(FACT_LABELS) as (keyof Said)[])
    .filter((field) => change[CHANGE_FIELDS[field]] !== null && (!before || from[field] !== to[field]))
    .map((field) => ({
      label: FACT_LABELS[field],
      value: !before ? to[field] : undone ? `${to[field]} → ${from[field]}` : `${from[field]} → ${to[field]}`,
    }));
}
