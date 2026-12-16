/**
 * What can be done to the Rift demo's tables, written once for both of its
 * assistants: Rift AI (app/api/merchant-chat) and an agent over MCP
 * (lib/demos/mcp.ts). Every row of lib/demos/tables.ts, Orders included, can be
 * set and reset, and Rift AI does both through one set_table and one
 * reset_table that name the table, checked against that table's own columns
 * (lib/model-tables.ts) by the same check an agent's demo_show runs. A table
 * added to lib/demos/tables.ts is in both the moment its page draws it;
 * lib/demos/table-capabilities.test.ts holds the two surfaces to this list.
 * Server only.
 */

import type { TableChange } from "@/lib/demos/engine/table-change";
import { viewSchemaFor } from "@/lib/order-ledger-tools";
import { MODEL_TABLE_IDS, modelTable, type ModelTableId } from "@/lib/model-tables";
import { DEMO_TABLES, DEMO_TABLE_IDS, tablePart, type DemoTableId } from "./tables";

/** Every table a change may name: each row of lib/demos/tables.ts, Orders first. */
export const CHANGEABLE_TABLES = MODEL_TABLE_IDS;

/** What stops a change to this table being applied: that table's one check (order-ledger-tools.ts), the same for Rift AI and for an agent. */
export const tableViewProblems = (table: ModelTableId, view: TableChange): string[] => modelTable(table).tools.viewProblems(view);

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

/** One table's capability, as Rift AI's prompt names it. */
export interface TableCapability {
  id: DemoTableId;
  /** The registry part its page reports while drawn. */
  part: string;
  rowNoun: string;
  /** The table's columns as the prompts list them. */
  columnsText: string;
}

/** Every table, Orders first. */
export const TABLE_CAPABILITIES: TableCapability[] = DEMO_TABLE_IDS.map((id) => ({
  id,
  part: tablePart(id),
  rowNoun: DEMO_TABLES[id].rowNoun,
  columnsText: modelTable(id).tools.COLUMNS_TEXT,
}));

/**
 * Rift AI's set_table input: the table it changes, then the change, over every
 * table's columns. The schema cannot tie a column to its table, so execute holds
 * the change to the named table's own (tableViewProblems) and says what is
 * wrong; one tool for every table keeps it strict within the API's limits.
 */
export const SET_TABLE_SCHEMA = (() => {
  const keys = [...new Set(DEMO_TABLE_IDS.flatMap((id) => modelTable(id).tools.KEYS))];
  const { VIEW_SCHEMA } = viewSchemaFor(keys);
  return {
    ...VIEW_SCHEMA,
    required: ["table", ...VIEW_SCHEMA.required],
    properties: { table: { type: "string", enum: [...CHANGEABLE_TABLES], description: "The table to change, by its id." }, ...VIEW_SCHEMA.properties },
  };
})();

/** Rift AI's reset_table input: the table it resets. */
export const RESET_TABLE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["table"],
  properties: { table: { type: "string", enum: [...CHANGEABLE_TABLES], description: "The table to reset, by its id." } },
};

/** The tables, as Rift AI's prompt describes them. */
export const TABLES_PROMPT = [
  "The app's tables. set_table and reset_table name the one they change by its id in `table`, and a change may name only that table's own columns. Customers and products are worked out from the orders, so they follow their changes:",
  ...TABLE_CAPABILITIES.map((cap) => `- The ${cap.id} table (table: "${cap.id}"): ${DEMO_TABLES[cap.id].about}. Off its page, the reader is taken there. Its ${cap.columnsText}`),
  "When the reader asks to sort, filter, group, find or reset on one of these tables, or on \"the table\" while one of them is the one on their screen, change that table and no other. Their figures come from the orders: answer questions about them with query_data over the orders.",
].join("\n");

/** The columns of every table an agent can change, and the part each page reports it by, for demo_overview. */
export const tablesForAgents = () => Object.fromEntries(CHANGEABLE_TABLES.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), page_part: tablePart(id) }]));
