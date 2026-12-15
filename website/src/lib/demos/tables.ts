/**
 * The Rift demo's tables besides the order ledger, one row each: the one place
 * a table is defined, so it is AI-ready the moment its page draws it. The page
 * draws its DataTable from the row (RollupPages.tsx); the table command's route
 * drives it from the row (lib/model-tables.ts); Rift AI gets a set and a reset
 * tool for it, and reads its setup in every request, from the row
 * (app/api/merchant-chat); an agent over MCP points demo_show at it by its id
 * (lib/demos/mcp.ts); and the page hands each one to the chat by its id
 * (RiftDemo.tsx). lib/demos/manifest.test.ts holds the registry's table parts
 * to this list and the ledger, so a page that draws a table without a row here
 * fails the build. Client-safe: columns and a function of the ledger rows only.
 */

import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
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
  /** The opening sort, most first. */
  sortKey: string;
  /** The table's accessible caption. */
  caption: string;
  searchPlaceholder: string;
  describePlaceholder: string;
  /** A totals row under the table. */
  totals?: boolean;
}

export const DEMO_TABLES = {
  customers: {
    rowNoun: "customers",
    rowKey: "customer",
    about: "a table of every customer who ordered in the last twelve months, one row each, added up from their orders",
    columns: CUSTOMER_COLUMNS,
    rows: customerRows,
    sortKey: "netRevenue",
    caption: "Customers, last 12 months",
    searchPlaceholder: "Search customers",
    describePlaceholder: "Enterprise customers with money overdue, most first",
  },
  products: {
    rowNoun: "products",
    rowKey: "product",
    about: "a table of every product sold in the last twelve months, one row each, added up from its orders",
    columns: PRODUCT_COLUMNS,
    rows: productRows,
    sortKey: "netRevenue",
    caption: "Products, last 12 months",
    searchPlaceholder: "Search products",
    describePlaceholder: "Products returned most often, by category",
    totals: true,
  },
} satisfies Record<string, DemoTable>;

export type DemoTableId = keyof typeof DEMO_TABLES;
export const DEMO_TABLE_IDS = Object.keys(DEMO_TABLES) as DemoTableId[];

/** Whether a value names one of these tables. */
export const isDemoTable = (value: unknown): value is DemoTableId => typeof value === "string" && value in DEMO_TABLES;

/** The registry part a table's page reports while it is drawn. */
export const tablePart = (id: string) => `${id}-table`;
