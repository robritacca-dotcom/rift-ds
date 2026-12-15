import { describe, expect, it } from "vitest";
import { describeViewChange, nextView, viewChangeFacts, type LedgerViewChange } from "./order-ledger-view";
import { MODEL_TABLE_IDS, modelTable } from "./model-tables";
import { DEMO_TABLE_IDS } from "./demos/tables";
import { resetViewOf } from "./demos/table-capabilities";

const nothing: LedgerViewChange = { search: null, filters: null, sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null };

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

  it.each(DEMO_TABLE_IDS)("resets the %s table to every one of its columns, none hidden", (id) => {
    const keys = modelTable(id).columns.map((col) => col.key);
    const next = nextView({ ...drawn(keys), hiddenColumns: keys.slice(1) }, resetViewOf(id));
    expect(next.hiddenColumns).toEqual([]);
    expect(next.columnOrder).toEqual(keys);
    expect(next.filters).toEqual([]);
    expect(next.search).toBe("");
  });

  it("leaves what a change does not name", () => {
    const keys = modelTable("customers").columns.map((col) => col.key);
    const current = { ...drawn(keys), search: "acme", sorts: [{ key: keys[1], direction: "asc" as const }] };
    expect(nextView(current, nothing)).toMatchObject({ search: "acme", sorts: current.sorts, columnOrder: keys });
  });
});

describe("describeViewChange", () => {
  it("says only what the change touches", () => {
    expect(
      describeViewChange({
        ...nothing,
        filters: [{ column: "status", operator: "isAnyOf", value: ["paid"] }, { column: "total", operator: "gt", value: 100 }],
        sorts: [{ key: "created_at", direction: "desc" }],
      }),
    ).toBe("Filtered by status and total · Sorted by created at, high to low");
  });

  it("says what a reset clears", () => {
    expect(describeViewChange({ ...nothing, search: "", filters: [], sorts: [], grouping: [] })).toBe("Search cleared · No filters · Default order · Not grouped");
  });

  it("never comes back empty", () => {
    expect(describeViewChange(nothing)).toBe("The table's view changed");
  });
});

describe("viewChangeFacts", () => {
  const before = { version: 1 as const, columnOrder: ["status", "total", "customer"], hiddenColumns: [], sorts: [{ key: "total", direction: "desc" as const }] };
  const change: LedgerViewChange = { ...nothing, filters: [{ column: "status", operator: "isAnyOf", value: ["Paid", "Refunded"] }], sorts: [{ key: "total", direction: "desc" }] };

  it("says each setting the change moved, before → after, and leaves out one it left the same", () => {
    expect(viewChangeFacts(before, change)).toEqual([{ label: "Filter", value: "None → status is Paid or Refunded" }]);
  });

  it("reads the other way once undone", () => {
    expect(viewChangeFacts(before, change, { undone: true })).toEqual([{ label: "Filter", value: "status is Paid or Refunded → None" }]);
  });

  it("says only where it landed when the view before is not known", () => {
    expect(viewChangeFacts(null, change)).toEqual([
      { label: "Filter", value: "status is Paid or Refunded" },
      { label: "Sort", value: "total, high to low" },
    ]);
  });
});
