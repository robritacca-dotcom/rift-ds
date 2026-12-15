/**
 * The tables the table command's route can drive (app/api/table-command), by
 * id: the order ledger, and every table in lib/demos/tables.ts (the Rift
 * demo's rollups of it), worked out here over the same seeded rows the
 * browser starts from. Server only: the rows are built on first use and kept.
 */

import { ROW_COUNT } from "@/data/order-ledger";
import { DEMO_TABLES, DEMO_TABLE_IDS, type DemoTable, type DemoTableId } from "@/lib/demos/tables";
import { LEDGER_COLUMNS, ledgerRows } from "@/data/order-ledger";
import { currentRows, ledgerTools, tableTools, type ModelTable } from "./order-ledger-tools";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";

/** The ids a request may name; a request that names none drives the ledger. */
export const MODEL_TABLE_IDS = ["orders", ...DEMO_TABLE_IDS] as const;
export type ModelTableId = "orders" | DemoTableId;

const once = (build: () => DataTableRow[]) => {
  let rows: DataTableRow[] | null = null;
  return () => (rows ??= build());
};

type TableSpec = ModelTable & {
  /** The prompt's opening line about the data. */
  about: string;
  /** The row header, kept first in any column list. */
  rowKey: string;
};

const SPECS: Record<ModelTableId, TableSpec> = {
  orders: {
    columns: LEDGER_COLUMNS,
    rows: currentRows,
    rowNoun: "orders",
    about: `an order ledger of ${ROW_COUNT.toLocaleString("en-US")} orders`,
    rowKey: "orderId",
  },
  /* Every other table, from its one row in lib/demos/tables.ts. */
  ...(Object.fromEntries(
    DEMO_TABLE_IDS.map((id) => {
      const table: DemoTable = DEMO_TABLES[id];
      return [id, { columns: table.columns as unknown as ModelTable["columns"], rows: once(() => table.rows(ledgerRows())), rowNoun: table.rowNoun, about: table.about, rowKey: table.rowKey }];
    }),
  ) as Record<DemoTableId, TableSpec>),
};

/* The ledger's tools are the ones order-ledger-tools.ts already built, so "orders" has one set of tools, not two. */
const built = new Map<ModelTableId, ReturnType<typeof tableTools>>([["orders", ledgerTools]]);

/** A table's spec and its tools, built on first use. */
export function modelTable(id: ModelTableId) {
  const spec = SPECS[id];
  let tools = built.get(id);
  if (!tools) built.set(id, (tools = tableTools(spec)));
  return { ...spec, tools };
}
