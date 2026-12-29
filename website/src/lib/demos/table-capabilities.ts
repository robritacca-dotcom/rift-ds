/**
 * What can be done to the Rift demo's tables, written once for both of its
 * assistants: Rift AI (app/api/merchant-chat) and an agent over MCP
 * (lib/demos/mcp.ts). Every row of lib/demos/tables.ts, the orders table
 * included, can be set and reset, checked against that table's own columns
 * (lib/model-tables.ts), by the one check the table command runs. Since
 * December 2026 Rift AI and an agent set a table through the controls its
 * DataTable registers (the engine's use_control and use_controls, and the
 * bridge's demo_show, which says its table fields to them), so the set and
 * reset schemas below are held by the test alone, as the shape those controls
 * must keep covering. A table added to lib/demos/tables.ts is in both the moment
 * its page draws it; lib/demos/table-capabilities.test.ts holds the two
 * surfaces to this list. Server only.
 */

import { NO_TABLE_CHANGE, type TableChange } from "@/lib/demos/engine/table-change";
import { modelTable, type ModelTableId } from "@/lib/model-tables";
import { DEMO_TABLES, DEMO_TABLE_IDS, isDemoTable, resetViewOf, tablePart, type DemoTableId } from "./tables";

export { resetViewOf };

/** Every table a change may name, the orders table first. */
export const CHANGEABLE_TABLES = DEMO_TABLE_IDS;

/** What stops a change to this table being applied: that table's one check (order-ledger-tools.ts), the same for Rift AI and for an agent. */
export const tableViewProblems = (table: ModelTableId, view: TableChange): string[] => modelTable(table).tools.viewProblems(view);

/**
 * What an assistant asked of a table, as the change its page makes, or what
 * stops it: the one way in for Rift AI's set_table and an agent's demo_show, so
 * the same words give the same view from either and a bad one is refused in the
 * same words. A field left out stays as it is, and a table that does not exist
 * is refused by name.
 */
export function askedView(table: string, asked: Partial<TableChange>): { view: TableChange } | { problem: string } {
  if (!isDemoTable(table)) return { problem: `There is no ${table} table. The tables are ${DEMO_TABLE_IDS.join(", ")}.` };
  const view = { ...NO_TABLE_CHANGE, ...asked };
  /* A cleared search can arrive as a pair of quotes, which would search for them and match nothing. */
  if (view.search !== null) view.search = view.search.trim().replace(/^["']+|["']+$/g, "");
  const problems = tableViewProblems(table, view);
  return problems.length ? { problem: problems.join(" ") } : { view };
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
 * set_table's input for a set of tables: the table it changes, then one view change. The column
 * fields are plain strings rather than a list of every table's keys: that list
 * made the strict tools' grammar too large for the API. execute holds each
 * column to the named table's own (tableViewProblems), and the prompt lists
 * them, so a change still names only real columns, and the schema stays the
 * same size however many tables or columns there are.
 */
export function setTableSchemaFor(ids: readonly string[]): object {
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
  return { ...loose, required: ["table", ...loose.required], properties: { table: { type: "string", enum: [...ids] }, ...loose.properties } };
}

/** reset_table's input for a set of tables: the table it resets. */
export const resetTableSchemaFor = (ids: readonly string[]) => ({
  type: "object",
  additionalProperties: false,
  required: ["table"],
  properties: { table: { type: "string", enum: [...ids] } },
});

/** The Rift demo's set_table input. */
export const SET_TABLE_SCHEMA: object = setTableSchemaFor(DEMO_TABLE_IDS);

/** The Rift demo's reset_table input. */
export const RESET_TABLE_SCHEMA = resetTableSchemaFor(DEMO_TABLE_IDS);

/** The tables, as Rift AI's prompt describes them. */
export const TABLES_PROMPT = [
  "The app's tables. Change one with set_table and reset it with reset_table, naming it by its id; off its page, the reader is taken there. The orders table is described above; the others are worked out from the orders, so they follow their changes:",
  ...TABLE_CAPABILITIES.filter((cap) => cap.id !== "orders").map((cap) => `- The ${cap.id} table: ${DEMO_TABLES[cap.id].about}. Its ${cap.columnsText}`),
  "When the reader asks to sort, filter, group, find or reset on \"the table\", change the one on their screen. Their figures come from the orders: answer questions about the other tables with query_data over the orders.",
].join("\n");

/** The columns of every table an agent can change, for demo_overview. */
export const tablesForAgents = () => Object.fromEntries(CHANGEABLE_TABLES.map((id) => [id, { columns: modelTable(id).tools.columnsForAgents(), page_part: tablePart(id) }]));
