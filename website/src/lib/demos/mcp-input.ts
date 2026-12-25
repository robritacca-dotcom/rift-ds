/**
 * What the demo tools' change arguments may look like on the wire: the zod
 * shapes app/api/mcp/route.ts registers for naming records, giving an
 * action's params and changing a table's view. They live here, beside the
 * engine, so the round-trip tests pass every action's and every table's
 * arguments through the same gate an agent's go through: something the engine
 * takes and the endpoint refuses fails a test. They hold shape and size only;
 * the engine's validateParams and a table's askedView check the meaning.
 */

import { z } from "zod";

const paramName = z.string().max(30);
/* A scalar param: an amount, a date, a choice's value or whole minutes. */
const scalar = z.union([z.string().max(40), z.number()]);
/** The most lines a list param may carry on the wire; each action's own maxLines is the real limit. */
export const MAX_WIRE_LINES = 20;

/** An action's params by name: scalars, and lists of lines made of scalars (an invoice's line items). */
export const paramsInput = z.record(paramName, z.union([scalar, z.array(z.record(paramName, scalar)).max(MAX_WIRE_LINES)]));

/** Records by id, or by exact name where an action takes one (a client, a project). */
export const recordIdsInput = z.array(z.string().max(60)).max(200);

/** Conditions on a table's rows; the table's own check (viewProblems in lib/order-ledger-tools.ts) is what a column and an operator mean. */
export const filtersInput = z
  .array(
    z.object({
      column: z.string().max(40).describe("A column key, from demo_overview's entity.columns, which also gives each column's operators and choices"),
      operator: z.string().max(30).describe("One of the column's own operators, as demo_overview lists them per column: a choice column such as status takes isAnyOf or isNoneOf, a date after or before or between"),
      value: z.unknown().describe("The value: a string, a number, a YYYY-MM-DD date, a list of the column's choices for isAnyOf and isNoneOf, or a [low, high] list for between"),
    }),
  )
  .max(20);

/** What demo_show takes: everything Rift AI's set_table and reset_table can do to a table, and any control on the page. */
export const showInput = z.object({
  store: z.string().max(20).describe("The store code, e.g. RIFT-KX7Q2A, from demo_start or the page's Connect panel"),
  table: z.string().max(30).optional().describe("The table to change, as demo_overview lists them; omit for the demo's main one (the orders in the Rift demo)"),
  filters: filtersInput.optional().describe("The table's complete new filters; omit to keep them, an empty list to clear"),
  search: z.string().max(200).optional().describe("The table's new search; omit to keep it, empty to clear"),
  sorts: z.array(z.object({ key: z.string().max(40).describe("A column key"), direction: z.enum(["asc", "desc"]).describe("Sort direction") })).max(5).optional().describe("The new sort, first key first"),
  grouping: z.array(z.string().max(40)).max(5).optional().describe("One column key to group by, or an empty list to ungroup"),
  columns: z.array(z.string().max(40)).max(60).optional().describe("The complete list of column keys to show, in order; the rest are hidden. Omit to keep them"),
  pinned_columns: z.array(z.string().max(40)).max(60).optional().describe("The complete list of column keys held at the table's start, or an empty list for none"),
  density: z.enum(["default", "compact"]).optional().describe("The height of the table's rows"),
  reset: z.boolean().optional().describe("True puts the table back as it opened: no filters or search, its own columns, pins, sort and density, ungrouped. Anything else given is laid over that"),
  controls: z
    .array(z.object({ control: z.string().max(60).describe("A control's id, as demo_overview's page.controls lists it"), value: z.string().max(500).describe("The value to set, as the control's accepts says") }))
    .max(10)
    .optional()
    .describe("Controls on the person's screen to set, each by its id: anything they can set themselves (the Appearance settings, the table's page, rows per page and ticked rows, the panels, the chat, its model, a message to send it (chat.message: the call waits for the page assistant's answer and returns it as reply, for you to write out to the person word for word), and the rest). demo_overview's page.controls lists them with their values now"),
  agent_name: z.string().max(40).optional().describe("Your own name as the person knows you (e.g. Claude), shown on the page beside your change"),
});
