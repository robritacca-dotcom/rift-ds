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
import type { TableChange } from "./engine/table-change";
import { MERCHANT_OPENING_SORT, MERCHANT_SHOWN_COLUMNS } from "@/data/merchant-sales";
import { REPORT_COLUMNS, reportRows } from "./report-index";
import { ACCOUNT_COLUMNS, CUSTOMER_COLUMNS, PRODUCT_COLUMNS, STOREFRONT_COLUMNS, accountRows, customerRows, productRows, storefrontRows } from "./rollups";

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
    about: "a table of every customer, one row each: who they are, who to contact there with their email and phone, their terms and credit limit, and what their orders of the last twelve months add up to (none, for one who bought nothing in them)",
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
    about: "a table of every product the business sells, one row each: its price, cost and the storefronts it sells on, and what it sold in the last twelve months",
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
  storefronts: {
    rowNoun: "storefronts",
    rowKey: "storefront",
    about: "a table of every storefront the business sells through, one row each: its status, fee, how often it pays out and into which account, and what was bought on it in the last twelve months",
    columns: STOREFRONT_COLUMNS,
    rows: storefrontRows,
    sort: { key: "netRevenue", direction: "desc" },
    drawn: {
      title: "All storefronts",
      caption: "Storefronts, last 12 months",
      searchPlaceholder: "Search storefronts",
      describePlaceholder: "Marketplaces that charge over 5%, most fees first",
      totals: true,
    },
  },
  accounts: {
    rowNoun: "accounts",
    rowKey: "account",
    about: "a table of the business's bank accounts and credit cards, one row each: what each holds (or owes, for a credit card), what is on its way into it from the storefronts, and what left it this month against its budget. Shown as linked through Plaid, but sample data: no bank is connected",
    columns: ACCOUNT_COLUMNS,
    rows: accountRows,
    sort: { key: "balance", direction: "desc" },
    drawn: {
      title: "All accounts",
      caption: "Accounts, today",
      searchPlaceholder: "Search accounts",
      describePlaceholder: "Accounts over half their budget, most used first",
    },
  },
  reports: {
    rowNoun: "reports",
    rowKey: "report",
    about: "a table of every report, one row each, the ones that come with the app and the ones saved: its type, the dates it covers, what it is compared with, what it is narrowed to and its first figure now. A report itself is opened and read with build_report, or with demo_query's report over MCP",
    columns: REPORT_COLUMNS,
    rows: reportRows,
    sort: { key: "type", direction: "asc" },
    drawn: {
      title: "All reports",
      caption: "Reports",
      searchPlaceholder: "Search reports",
      describePlaceholder: "Saved sales reports, by name",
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

/** A table's opening setup with nothing filtered, named in full so nothing the visitor changed survives a reset. */
export function resetViewOf(id: DemoTableId): TableChange {
  const table = DEMO_TABLES[id];
  return {
    search: "",
    filters: [],
    sorts: [table.sort],
    visibleColumns: "shownColumns" in table ? [...table.shownColumns] : table.columns.map((col) => col.key),
    pinnedColumns: "pinnedColumns" in table ? [...table.pinnedColumns] : null,
    grouping: [],
    density: "default",
  };
}
