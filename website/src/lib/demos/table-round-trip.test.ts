import { beforeAll, describe, expect, it } from "vitest";
import type { DataTableView } from "rift-ds/components/DataTable/DataTable";
import { modelTable } from "@/lib/model-tables";
import { NO_TABLE_CHANGE, nextView, type TableChange } from "./engine/table-change";
import { demoShow, startOnStore } from "./mcp";
import { showInput } from "./mcp-input";
import { readStore } from "./store";
import { SET_TABLE_SCHEMA, askedView, resetViewOf } from "./table-capabilities";
import { DEMO_TABLE_IDS, type DemoTableId } from "./tables";

/*
 * Every table, changed the way each assistant changes it: Rift AI's set_table
 * and reset_table (askedView and resetViewOf, which the merchant chat's tools
 * run) and an agent's demo_show, through the endpoint's own input shape and the
 * in-memory store its page reads. The same request gives the same view and the
 * same rows from either, and a bad one is refused in the same words. A table
 * added to lib/demos/tables.ts is covered here the day it lands.
 */

type Result = { content: { text: string }[]; isError?: boolean };
const read = (result: Result) => ({ error: Boolean(result.isError), body: JSON.parse(result.content[0].text) });

/* One request in an agent's words: demo_show's names for the fields of a table change. */
const AGENT_FIELDS = { search: "search", filters: "filters", sorts: "sorts", visibleColumns: "columns", pinnedColumns: "pinned_columns", grouping: "grouping", density: "density" } as const;
const agentArgs = (asked: Partial<TableChange>) => Object.fromEntries(Object.entries(asked).map(([key, value]) => [AGENT_FIELDS[key as keyof TableChange], value]));

let store = "";
beforeAll(async () => {
  store = read((await startOnStore({ demo: "rift", agent_name: "Test agent" })) as Result).body.store;
});

const show = async (table: string, args: Record<string, unknown>) => read((await demoShow(showInput.parse({ store, table, agent_name: "Test agent", ...args }) as never)) as Result);
/* What the page is handed, which it lays over the table it draws. */
const shown = async () => (await readStore(store)).show!;

const setUp = (id: DemoTableId) => {
  const { columns, tools } = modelTable(id);
  const keys = columns.map(({ key }) => key);
  const rows = tools.matchingRows([]);
  const choice = columns.find((col) => col.options?.length && !Array.isArray(rows[0].values[col.key]) && rows.some((row) => row.values[col.key]))!;
  const chosen = String(rows.find((row) => row.values[choice.key])!.values[choice.key]);
  const name = String(rows[0].values[keys[0]]);
  /* The table as a person left it: searched, sorted, regrouped, two columns hidden and another pinned. */
  const left: DataTableView = { version: 1, search: "left over", filters: [], sorts: [{ key: keys[1], direction: "asc" }], columnOrder: [...keys].reverse(), hiddenColumns: keys.slice(-2), columnPinning: { start: [keys[1]], end: [] }, grouping: [], size: "compact" };
  const groupable = columns.find((col) => col.groupable)?.key;
  const requests: Record<string, Partial<TableChange>> = {
    filter: { filters: [{ column: choice.key, operator: "isAnyOf", value: [chosen] }] },
    search: { search: name },
    "clear the search": { search: '""' },
    sort: { sorts: [{ key: keys[1], direction: "desc" }, { key: keys[0], direction: "asc" }] },
    ...(groupable ? { group: { grouping: [groupable] } } : {}),
    columns: { visibleColumns: [keys[0], keys[2]] },
    pin: { pinnedColumns: [keys[0], keys[2]] },
    density: { density: "compact" },
    "all at once": { search: "", filters: [{ column: choice.key, operator: "isAnyOf", value: [chosen] }], sorts: [{ key: keys[1], direction: "asc" }], visibleColumns: [keys[0], choice.key], pinnedColumns: [], grouping: [], density: "default" },
  };
  return { keys, columns, tools, left, requests, choice };
};

describe.each(DEMO_TABLE_IDS)("the %s table", (id) => {
  const { keys, columns, tools, left, requests, choice } = setUp(id);

  it.each(Object.keys(requests))("%s: the same view and rows from Rift AI and from an agent", async (kind) => {
    const asked = requests[kind];
    const rift = askedView(id, { ...NO_TABLE_CHANGE, ...asked });
    if ("problem" in rift) throw new Error(rift.problem);
    expect((await show(id, agentArgs(asked))).body).toMatchObject({ requested: true });
    const agent = await shown();
    expect(agent.table).toBe(id);
    expect(agent.view).toEqual(rift.view);

    /* What was asked is what lands, and nothing else moves. */
    const landed = nextView(left, agent.view);
    expect(landed).toEqual(nextView(left, rift.view));
    for (const field of Object.keys(asked) as (keyof TableChange)[]) if (kind !== "clear the search") expect(agent.view[field]).toEqual(asked[field]);
    for (const field of Object.keys(AGENT_FIELDS) as (keyof TableChange)[]) if (!(field in asked)) expect(agent.view[field]).toBeNull();
    if (kind === "clear the search") expect(landed.search).toBe("");
    if (kind === "columns") expect(keys.filter((key) => !landed.hiddenColumns!.includes(key))).toEqual([keys[0], keys[2]]);
    if (kind === "filter" || kind === "search") {
      const rows = tools.matchingRows(agent.view.filters ?? [], agent.view.search);
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.length).toBeLessThanOrEqual(tools.matchingRows([]).length);
      if (kind === "filter") for (const row of rows) expect(asked.filters![0].value).toContain(row.values[choice.key]);
    }
  });

  it("reset: both put back everything a person changed", async () => {
    await show(id, { reset: true });
    const { view } = await shown();
    expect(view).toEqual(resetViewOf(id));
    expect(Object.values(view)).not.toContain(null);
    const landed = nextView(left, view);
    expect(landed).toMatchObject({ search: "", filters: [], sorts: resetViewOf(id).sorts, grouping: [], size: "default" });
    expect(landed.columnPinning!.start).toEqual((columns as readonly { key: string; pin?: string }[]).filter((col) => col.pin === "start").map((col) => col.key));
  });

  it("reset, with something asked on top of it", async () => {
    await show(id, { reset: true, search: "a" });
    expect((await shown()).view).toEqual({ ...resetViewOf(id), search: "a" });
  });

  const ungroupable = columns.find((col) => !col.groupable)!.key;
  it.each<[string, Partial<TableChange>]>([
    ["a filter on no such column", { filters: [{ column: "nope", operator: "is", value: "x" }] }],
    ["an operator the column does not take", { filters: [{ column: choice.key, operator: "between", value: ["a", "b"] }] }],
    ["a list operator with no list", { filters: [{ column: choice.key, operator: "isAnyOf", value: "one" }] }],
    ["a sort on no such column", { sorts: [{ key: "nope", direction: "asc" }] }],
    ["a column that does not exist", { visibleColumns: [keys[0], "nope"] }],
    ["no columns at all", { visibleColumns: [] }],
    ["a pin on no such column", { pinnedColumns: ["nope"] }],
    ["a group on a column that takes none", { grouping: [ungroupable] }],
    ["two groups", { grouping: [keys[0], keys[1]] }],
  ])("refuses %s in the same words, and moves nothing", async (_, asked) => {
    const before = await shown();
    const rift = askedView(id, { ...NO_TABLE_CHANGE, ...asked });
    const agent = await show(id, agentArgs(asked));
    expect(agent.error).toBe(true);
    expect("problem" in rift && rift.problem).toBeTruthy();
    expect(agent.body.error).toBe("problem" in rift && rift.problem);
    expect((await shown()).id).toBe(before.id);
  });
});

it("gives an agent a field for every one Rift AI has", () => {
  const { table, ...fields } = (SET_TABLE_SCHEMA as { properties: Record<string, unknown> }).properties;
  expect(table).toBeDefined();
  expect(Object.keys(fields).sort()).toEqual(Object.keys(AGENT_FIELDS).sort());
  for (const name of [...Object.values(AGENT_FIELDS), "reset"]) expect(Object.keys(showInput.shape)).toContain(name);
});

it("refuses a table that does not exist from both", async () => {
  expect(askedView("nope", {})).toHaveProperty("problem");
  expect((await show("nope", { search: "a" })).error).toBe(true);
});
