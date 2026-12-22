/**
 * The Rift demo's tables, one row each, the order ledger first: the one place a
 * table is defined, so it is AI-ready the moment its page draws it. A rollup's
 * page draws its DataTable from the row (RollupPages.tsx); the orders table is
 * the ledger's own (OrdersTable), so it alone carries no `drawn`. The table command's
 * route drives every table from its row (lib/model-tables.ts); Rift AI's one
 * set_table and reset_table take a row's id, and it reads each table's setup in
 * every request (app/api/merchant-chat); an agent over MCP points demo_show at
 * one by its id (lib/demos/mcp.ts); and the page hands each one to the chat by
 * its id (RiftDemo.tsx). lib/demos/table-capabilities.test.ts holds the
 * registry's table parts to this list, so a page that draws a table without a
 * row here fails the build. Client-safe: columns and a function of the ledger
 * rows only.
 */

import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { LEDGER_CHART, LEDGER_COLUMNS, ROW_COUNT } from "@/data/order-ledger";
import type { ChartRules } from "./engine/chart";
import { MERCHANT_OPENING_SORT, MERCHANT_SHOWN_COLUMNS } from "@/data/merchant-sales";
import { CUSTOMER_COLUMNS, PRODUCT_COLUMNS, customerRows, productRows } from "./rollups";

type Row = DataTableRow;

export interface DemoTable {
  /** What one row is, plural, in the tools' and the replies' words. */
  rowNoun: string;
  /** The column that names a row, kept first in any column list. */
  rowKey: string;
  /** The prompt's line about the data. */
  about: string;
  columns: DataTableColumn[];
  /** The table's rows, worked out from the ledger's (with the page's edits laid on it). */
  rows: (ledger: readonly Row[]) => DataTableRow[];
  /** The opening sort, which a reset restores. */
  sort: { key: string; direction: "asc" | "desc" };
  /** The columns a reset shows, in order; every column when absent. */
  shownColumns?: string[];
  /** The columns a reset pins to the start; none when absent. */
  pinnedColumns?: string[];
  /** How DemoTableView draws it; absent for a table its own page draws (Orders, the ledger's own OrdersTable). */
  drawn?: {
    /** The heading over it on the page. */
    title: string;
    /** The table's accessible caption. */
    caption: string;
    searchPlaceholder: string;
    describePlaceholder: string;
    /** A totals row under the table. */
    totals?: boolean;
  };
  /** The rules its charts keep (engine/chart.ts); none when its money counts every row. */
  chart?: ChartRules;
}

export const DEMO_TABLES = {
  orders: {
    rowNoun: "orders",
    rowKey: "orderId",
    about: `an order ledger of ${ROW_COUNT.toLocaleString("en-US")} orders`,
    columns: LEDGER_COLUMNS as unknown as DataTableColumn[],
    rows: (ledger) => [...ledger],
    sort: MERCHANT_OPENING_SORT,
    shownColumns: MERCHANT_SHOWN_COLUMNS,
    pinnedColumns: LEDGER_COLUMNS.filter((col) => "pin" in col && col.pin === "start").map((col) => col.key),
    chart: LEDGER_CHART,
  },
  customers: {
    rowNoun: "customers",
    rowKey: "customer",
    about: "a table of every customer who ordered in the last twelve months, one row each, added up from their orders",
    columns: CUSTOMER_COLUMNS,
    rows: customerRows,
    sort: { key: "netRevenue", direction: "desc" },
    drawn: {
      title: "All customers",
      caption: "Customers, last 12 months",
      searchPlaceholder: "Search customers",
      describePlaceholder: "Enterprise customers with money overdue, most first",
    },
  },
  products: {
    rowNoun: "products",
    rowKey: "product",
    about: "a table of every product sold in the last twelve months, one row each, added up from its orders",
    columns: PRODUCT_COLUMNS,
    rows: productRows,
    sort: { key: "netRevenue", direction: "desc" },
    drawn: {
      title: "All products",
      caption: "Products, last 12 months",
      searchPlaceholder: "Search products",
      describePlaceholder: "Products returned most often, by category",
      totals: true,
    },
  },
} satisfies Record<string, DemoTable>;

export type DemoTableId = keyof typeof DEMO_TABLES;
/** Every table, Orders first. */
export const DEMO_TABLE_IDS = Object.keys(DEMO_TABLES) as DemoTableId[];

/** The tables DemoTableView draws: every one but Orders, which the ledger draws itself. */
export type DrawnTableId = Exclude<DemoTableId, "orders">;
export const DRAWN_TABLE_IDS = DEMO_TABLE_IDS.filter((id): id is DrawnTableId => id !== "orders");

/** Whether a value names one of these tables. */
export const isDemoTable = (value: unknown): value is DemoTableId => typeof value === "string" && value in DEMO_TABLES;

/** The registry part a table's page reports while it is drawn. */
export const tablePart = (id: string) => `${id}-table`;
