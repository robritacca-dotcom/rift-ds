/**
 * What can be done to the Rift demo's tables, written once for both of its
 * assistants: Rift AI (app/api/merchant-chat) and an agent over MCP
 * (lib/demos/mcp.ts). Every row of lib/demos/tables.ts, the orders table
 * included, can be set and reset, checked against that table's own columns
 * (lib/model-tables.ts), and the same check runs whether the change comes from
 * Rift AI's set_table or an agent's demo_show. Rift AI has one set_table and
 * one reset_table, each naming its table, so a new table adds no tool and the
 * tools stay strict. A table added to lib/demos/tables.ts is in both the moment
 * its page draws it; lib/demos/table-capabilities.test.ts holds the two
 * surfaces to this list. Server only.
 */

import type { TableViewChange } from "@/lib/table-view";
import { modelTable, type ModelTableId } from "@/lib/model-tables";
import { DEMO_TABLES, DEMO_TABLE_IDS, tablePart, type DemoTableId } from "./tables";

/** Every table a change may name, the orders table first. */
export const CHANGEABLE_TABLES = DEMO_TABLE_IDS;

/** What stops a change to this table being applied: that table's one check (order-ledger-tools.ts), the same for Rift AI and for an agent. */
export const tableViewProblems = (table: ModelTableId, view: TableViewChange): string[] => modelTable(table).tools.viewProblems(view);

/** A table's opening setup, named in full so nothing the visitor changed survives a reset. */
export function resetViewOf(id: DemoTableId): TableViewChange {
  const table = DEMO_TABLES[id];
  const opening = "opening" in table ? table.opening : null;
  return {
    search: "",
    filters: [],
    sorts: opening ? [...opening.sorts] : [{ key: table.sortKey, direction: "desc" }],
    visibleColumns: opening ? [...opening.visibleColumns] : table.columns.map((col) => col.key),
    pinnedColumns: opening ? [...opening.pinnedColumns] : null,
    grouping: [],
    density: "default",
  };
}

/** One table's capability. */
export interface TableCapability {
  id: DemoTableId;
  /** The registry part its page reports while drawn. */
  part: string;
  rowNoun: string;
  /** The table's columns as the prompts list them. */
  columnsText: string;
}

/** Every table, the orders table first. */
export const TABLE_CAPABILITIES: TableCapability[] = DEMO_TABLE_IDS.map((id) => ({
  id,
  part: tablePart(id),
  rowNoun: DEMO_TABLES[id].rowNoun,
  columnsText: modelTable(id).tools.COLUMNS_TEXT,
}));

/**
 * set_table's input: the table it changes, then one view change. The column
 * fields are plain strings rather than a list of every table's keys: that list
 * made the strict tools' grammar too large for the API. execute holds each
 * column to the named table's own (tableViewProblems), and the prompt lists
 * them, so a change still names only real columns, and the schema stays the
 * same size however many tables or columns there are.
 */
export const SET_TABLE_SCHEMA: object = (() => {
  const view = JSON.parse(JSON.stringify(modelTable("orders").tools.VIEW_SCHEMA)) as { required: string[]; properties: Record<string, unknown> };
  const ordersKeys = JSON.stringify(modelTable("orders").tools.KEYS);
  const loosen = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(loosen);
    if (node && typeof node === "object") {
      const entries = Object.entries(node).filter(([key, value]) => !(key === "enum" && JSON.stringify(value) === ordersKeys));
      return Object.fromEntries(entries.map(([key, value]) => [key, loosen(value)]));
    }
    return node;
  };
  const loose = loosen(view) as typeof view;
  return { ...loose, required: ["table", ...loose.required], properties: { table: { type: "string", enum: [...DEMO_TABLE_IDS] }, ...loose.properties } };
})();

/** reset_table's input: the table it resets. */
export const RESET_TABLE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["table"],
  properties: { table: { type: "string", enum: [...DEMO_TABLE_IDS] } },
};

/** The tables, as Rift AI's prompt describes them. */
export const TABLES_PROMPT = [
  "The app's tables. Change one with set_table and reset it with reset_table, naming it by its id; off its page, the reader is taken there. The orders table is described above; the others are worked out from the orders, so they follow their changes:",
  ...TABLE_CAPABILITIES.filter((cap) => cap.id !== "orders").map((cap) => `- The ${cap.id} table: ${DEMO_TABLES[cap.id].about}. Its ${cap.columnsText}`),
  "When the reader asks to sort, filter, group, find or reset on \"the table\", change the one on their screen. Their figures come from the orders: answer questions about the other tables with query_data over the orders.",
].join("\n");

/** The columns of every table an agent can change, for demo_overview. */
export const tablesForAgents = () => Object.fromEntries(CHANGEABLE_TABLES.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), page_part: tablePart(id) }]));
