import { describe, expect, it } from "vitest";
import { MODEL_TABLE_IDS, modelTable } from "./model-tables";
import { LEDGER_TOOLS, VIEW_SCHEMA, ledgerTools, withLedgerEdits, withoutStorefront } from "./order-ledger-tools";
import { ledgerRows } from "@/data/order-ledger";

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

  it("works a rollup out from the visit's edits: an overdue order marked paid leaves its customer's overdue", () => {
    const overdueOf = (name: string) => modelTable("customers").rows().find((row) => row.id === name)?.values.overdue as number;
    const counted = new Set(modelTable("customers").rows().map((row) => row.id));
    const order = ledgerRows().find((row) => row.values.payment === "Overdue" && counted.has(String(row.values.customer)))!;
    const name = String(order.values.customer);
    const before = overdueOf(name);
    const after = withLedgerEdits({ [order.id]: { payment: "Paid" } }, () => overdueOf(name));
    expect(after).toBeLessThan(before);
    expect(overdueOf(name)).toBe(before);
  });

  it("builds the ledger's tools once: every caller of orders gets the same ones", () => {
    expect(modelTable("orders").tools).toBe(ledgerTools);
  });

  it("leaves the ledger's own schema and tools as they were", () => {
    expect(modelTable("orders").tools.VIEW_SCHEMA).toEqual(VIEW_SCHEMA);
    expect(modelTable("orders").tools.TOOLS).toEqual(LEDGER_TOOLS);
  });

  it("leaves the storefront column out of everything a page without it offers", () => {
    expect(JSON.stringify([VIEW_SCHEMA, LEDGER_TOOLS])).toContain('"storefront"');
    expect(JSON.stringify(withoutStorefront([VIEW_SCHEMA, LEDGER_TOOLS]))).not.toContain('"storefront"');
    expect(JSON.stringify(withoutStorefront(VIEW_SCHEMA))).toContain('"netRevenue"');
  });
});
