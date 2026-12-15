import { describe, expect, it } from "vitest";
import { MODEL_TABLE_IDS, modelTable } from "./model-tables";
import { LEDGER_TOOLS, VIEW_SCHEMA } from "./order-ledger-tools";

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

  it("leaves the ledger's own schema and tools as they were", () => {
    expect(modelTable("orders").tools.VIEW_SCHEMA).toEqual(VIEW_SCHEMA);
    expect(modelTable("orders").tools.TOOLS).toEqual(LEDGER_TOOLS);
  });
});
