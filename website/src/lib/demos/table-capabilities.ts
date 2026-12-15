/**
 * What can be done to the Rift demo's tables, written once for both of its
 * assistants: Rift AI (app/api/merchant-chat) and an agent over MCP
 * (lib/demos/mcp.ts). Each table of lib/demos/tables.ts gets a set and a reset,
 * checked against that table's own columns (lib/model-tables.ts), and the same
 * check runs whether the change comes from Rift AI's tool or demo_show. A table
 * added to lib/demos/tables.ts is in both the moment its page draws it;
 * lib/demos/table-capabilities.test.ts holds the two surfaces to this list.
 * Server only.
 */

import type { LedgerViewChange } from "@/lib/order-ledger-view";
import { MODEL_TABLE_IDS, modelTable, type ModelTableId } from "@/lib/model-tables";
import { viewProblems as ledgerViewProblems } from "@/lib/order-ledger-tools";
import { DEMO_TABLES, DEMO_TABLE_IDS, tablePart, type DemoTableId } from "./tables";

/** Every table a change may name: the orders table and each of lib/demos/tables.ts. */
export const CHANGEABLE_TABLES = MODEL_TABLE_IDS;

/** What stops a change to this table being applied: the same check for Rift AI and for an agent. */
export function tableViewProblems(table: ModelTableId, view: LedgerViewChange): string[] {
  const problems = table === "orders" ? ledgerViewProblems(view) : modelTable(table).tools.viewProblems(view);
  const keys = new Set(modelTable(table).columns.map((col) => col.key));
  for (const key of [...(view.sorts ?? []).map((sort) => sort.key), ...(view.visibleColumns ?? []), ...(view.pinnedColumns ?? []), ...(view.grouping ?? [])]) {
    if (!keys.has(key)) problems.push(`The ${table} table has no column ${key}.`);
  }
  return [...new Set(problems)];
}

/** A table's opening setup, named in full so nothing the visitor changed survives a reset. */
export function resetViewOf(id: DemoTableId): LedgerViewChange {
  const table = DEMO_TABLES[id];
  return {
    search: "",
    filters: [],
    sorts: [{ key: table.sortKey, direction: "desc" }],
    visibleColumns: table.columns.map((col) => col.key),
    pinnedColumns: null,
    grouping: [],
    density: "default",
  };
}

/** One table's capability, as Rift AI's tools name it. */
export interface TableCapability {
  id: DemoTableId;
  /** The registry part its page reports while drawn. */
  part: string;
  setTool: string;
  resetTool: string;
  rowNoun: string;
  /** The table's own view schema: it can only name the table's columns. */
  schema: object;
  /** The table's columns as the prompts list them. */
  columnsText: string;
}

/** Every table besides the orders table, with its tools' names. */
export const TABLE_CAPABILITIES: TableCapability[] = DEMO_TABLE_IDS.map((id) => {
  const { tools } = modelTable(id);
  return {
    id,
    part: tablePart(id),
    setTool: `set_${id}_table`,
    resetTool: `reset_${id}_table`,
    rowNoun: DEMO_TABLES[id].rowNoun,
    schema: tools.VIEW_SCHEMA,
    columnsText: tools.COLUMNS_TEXT,
  };
});

/** The tables, as Rift AI's prompt describes them. */
export const TABLES_PROMPT = [
  "The app's other tables, besides the orders table. Each is worked out from the orders, so it follows their changes:",
  ...TABLE_CAPABILITIES.map(
    (cap) =>
      `- The ${cap.id} table: ${DEMO_TABLES[cap.id].about}. Change it with ${cap.setTool} and reset it with ${cap.resetTool}, by the same rules as set_table and reset_table; off its page, the reader is taken there. Its ${cap.columnsText}`,
  ),
  "When the reader asks to sort, filter, group, find or reset on one of these tables (or on \"the table\" while one of them is the one on their screen), change that table, never the orders table. Their figures come from the orders: answer questions about them with query_data over the orders.",
].join("\n");

/** The columns of every table an agent can change, for demo_overview. */
export const tablesForAgents = () =>
  Object.fromEntries(CHANGEABLE_TABLES.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), ...(id === "orders" ? {} : { page_part: tablePart(id) }) }]));
