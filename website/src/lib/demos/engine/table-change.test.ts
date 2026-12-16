import { describe, expect, it } from "vitest";
import { NO_TABLE_CHANGE as nothing, nextView } from "./table-change";
import { MODEL_TABLE_IDS, modelTable } from "../../model-tables";
import { resetViewOf } from "../table-capabilities";

/* A table's view as DataTable reports it: every one of its columns, in order. */
const drawn = (keys: string[]) => ({ version: 1 as const, columnOrder: keys, hiddenColumns: [] });

describe("nextView", () => {
  it.each(MODEL_TABLE_IDS)("hides only the %s table's own columns", (id) => {
    const keys = modelTable(id).columns.map((col) => col.key);
    const shown = keys.slice(0, 2);
    const next = nextView(drawn(keys), { ...nothing, visibleColumns: shown });
    expect(next.columnOrder).toEqual([...shown, ...keys.slice(2)]);
    expect(next.hiddenColumns).toEqual(keys.slice(2));
    expect([...next.columnOrder!].sort()).toEqual([...keys].sort());
  });

  it.each(MODEL_TABLE_IDS)("resets the %s table to its opening columns, the rest hidden", (id) => {
    const keys = modelTable(id).columns.map((col) => col.key);
    const reset = resetViewOf(id);
    const next = nextView({ ...drawn(keys), hiddenColumns: keys.slice(1) }, reset);
    expect(next.columnOrder).toEqual([...reset.visibleColumns!, ...keys.filter((key) => !reset.visibleColumns!.includes(key))]);
    expect(next.hiddenColumns).toEqual(keys.filter((key) => !reset.visibleColumns!.includes(key)));
    expect(next.filters).toEqual([]);
    expect(next.search).toBe("");
  });

  it("takes the table's keys when it has no drawn view", () => {
    const keys = modelTable("products").columns.map((col) => col.key);
    const next = nextView({ version: 1 }, { ...nothing, visibleColumns: keys.slice(0, 1) }, keys);
    expect(next.hiddenColumns).toEqual(keys.slice(1));
  });

  it("leaves what a change does not name", () => {
    const keys = modelTable("customers").columns.map((col) => col.key);
    const current = { ...drawn(keys), search: "acme", sorts: [{ key: keys[1], direction: "asc" as const }] };
    expect(nextView(current, nothing)).toMatchObject({ search: "acme", sorts: current.sorts, columnOrder: keys });
  });
});
