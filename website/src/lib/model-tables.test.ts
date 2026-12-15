import { describe, expect, it } from "vitest";
import { MODEL_TABLE_IDS, modelTable } from "./model-tables";
import { LEDGER_TOOLS, VIEW_SCHEMA, ledgerTools } from "./order-ledger-tools";

describe("the tables the table command drives", () => {
  it.each(MODEL_TABLE_IDS)("%s answers over its own rows and columns", (id) => {
    const table = modelTable(id);
    const rows = table.rows();
    expect(table.tools.queryData({ filters: [], group_by: null, metric: "count", metric_column: null, order: "desc", limit: 10 })).toMatchObject({ matching_orders: rows.length });
    expect(table.tools.KEYS[0]).toBe(table.rowKey);
    expect(table.tools.viewProblems({ search: null, filters: [{ column: "no-such-column", operator: "is", value: "x" }], sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null })).not.toHaveLength(0);
  });

  it("keeps a rollup's answers to its own columns: Customers never names an order's", () => {
    const keys = modelTable("customers").tools.KEYS;
    expect(keys).toContain("overdue");
    expect(keys).not.toContain("orderId");
    expect(modelTable("customers").tools.queryData({ filters: [], group_by: null, metric: "margin_rate", metric_column: null, order: "desc", limit: 1 })).toHaveProperty("error");
  });

  it.each(MODEL_TABLE_IDS)("%s refuses a sort, column, pin or group it does not have, in the one check every caller runs", (id) => {
    const none = { search: null, filters: null, sorts: null, visibleColumns: null, pinnedColumns: null, grouping: null, density: null };
    for (const change of [{ sorts: [{ key: "nope", direction: "asc" as const }] }, { visibleColumns: ["nope"] }, { pinnedColumns: ["nope"] }, { grouping: ["nope"] }]) {
      expect(modelTable(id).tools.viewProblems({ ...none, ...change })).toEqual([`The ${modelTable(id).rowNoun} table has no column nope.`]);
    }
  });

  it("builds the ledger's tools once: every caller of orders gets the same ones", () => {
    expect(modelTable("orders").tools).toBe(ledgerTools);
  });

  it("leaves the ledger's own schema and tools as they were", () => {
    expect(modelTable("orders").tools.VIEW_SCHEMA).toEqual(VIEW_SCHEMA);
    expect(modelTable("orders").tools.TOOLS).toEqual(LEDGER_TOOLS);
  });
});
