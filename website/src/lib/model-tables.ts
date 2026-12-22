/**
 * The tables the model can drive, by id, across every demo: every row of
 * lib/demos/tables.ts (the order ledger and the Rift demo's rollups of it,
 * worked out here over the ledger as the current request sees it, the visit's
 * edits laid on the seeded rows, lib/order-ledger-tools.ts) and of
 * lib/demos/studio/tables.ts (Fernwork Studio's, over its ledger as of today).
 * Ids are unique across demos; each demo's assistant reaches only its own
 * (lib/demos/table-capabilities.ts lists the Rift demo's). The table command's route, Rift AI's
 * set_table and an agent's demo_show all reach a table through here. Server
 * only: a rollup of the seeded rows is built on first use and kept.
 */

import { DEMO_TABLES, DEMO_TABLE_IDS, type DemoTable, type DemoTableId } from "@/lib/demos/tables";
import { STUDIO_TABLE_IDS, type StudioTableId } from "@/lib/demos/studio/tables";
import { studioTableFor } from "@/lib/demos/studio/access";
import { currentStudioAccess, currentStudioLedger } from "@/lib/demos/studio/current";
import { LEDGER_TODAY, ledgerRows } from "@/data/order-ledger";
import { utcToday } from "@/data/studio-ledger";
import { currentLedgerEdits, currentRows, ledgerTools, tableTools, type ModelTable } from "./order-ledger-tools";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";

/** The ids a request may name, the ledger's first; a request that names none drives the ledger. */
export const MODEL_TABLE_IDS: readonly ModelTableId[] = [...DEMO_TABLE_IDS, ...STUDIO_TABLE_IDS];
export type ModelTableId = DemoTableId | StudioTableId;

/* A rollup follows the request's edits; with none, the rollup of the seeded rows is built once and kept. */
function rowsOf(table: DemoTable): () => DataTableRow[] {
  let seeded: DataTableRow[] | null = null;
  return () => (Object.keys(currentLedgerEdits()).length ? table.rows(currentRows()) : (seeded ??= table.rows(ledgerRows())));
}

type TableSpec = ModelTable & {
  /** The prompt's opening line about the data. */
  about: string;
  /** The row header, kept first in any column list. */
  rowKey: string;
};

/* Every table from its one row in lib/demos/tables.ts. The ledger's rows are the
   current ones, with the visit's edits laid on them, and a rollup follows them. */
const SPECS = Object.fromEntries([
  ...DEMO_TABLE_IDS.map((id) => {
    const table: DemoTable = DEMO_TABLES[id];
    const rows = id === "orders" ? currentRows : rowsOf(table);
    return [id, { columns: table.columns as unknown as ModelTable["columns"], rows, rowNoun: table.rowNoun, about: table.about, rowKey: table.rowKey, chart: table.chart, today: () => LEDGER_TODAY }];
  }),
]) as Record<DemoTableId, TableSpec>;

/* The ledger's tools are the ones order-ledger-tools.ts already built, so "orders" has one set of tools, not two. */
const built = new Map<ModelTableId, ReturnType<typeof tableTools>>([["orders", ledgerTools]]);

/* A studio table's rows as of the server's today, as its page reads them as of the today the server sent, with only what the one asking may see: one set of tools per set of columns. */
const studioBuilt = new Map<string, TableSpec & { tools: ReturnType<typeof tableTools> }>();
function studioModelTable(id: StudioTableId) {
  const { columns, rows, rowNoun, about, rowKey, chart } = studioTableFor(id, currentStudioAccess());
  const key = `${id}:${columns.map((column) => column.key).join(",")}`;
  let made = studioBuilt.get(key);
  if (!made) {
    const spec: TableSpec = { columns: columns as unknown as ModelTable["columns"], rows: () => rows(currentStudioLedger()), rowNoun, about, rowKey, chart, today: utcToday };
    studioBuilt.set(key, (made = { ...spec, tools: tableTools(spec) }));
  }
  return made;
}

const isStudioTable = (id: ModelTableId): id is StudioTableId => (STUDIO_TABLE_IDS as readonly string[]).includes(id);

/** A table's spec and its tools, built on first use. */
export function modelTable(id: ModelTableId) {
  if (isStudioTable(id)) return studioModelTable(id);
  const spec = SPECS[id];
  let tools = built.get(id);
  if (!tools) built.set(id, (tools = tableTools(spec)));
  return { ...spec, tools };
}
