import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { customerKpis, customerRows, orderKpis, productKpis, productRows } from "./rollups";

const rows = ledgerRows();
const sum = (list: { values: Record<string, unknown> }[], key: string) => list.reduce((total, row) => total + Number(row.values[key]), 0);

describe("the Customers and Products rollups", () => {
  it("draws four cards a band, each with a value and a signed move", () => {
    for (const band of [orderKpis(rows), customerKpis(rows), productKpis(rows)]) {
      expect(band).toHaveLength(4);
      for (const card of band) expect(card.delta).toMatch(/^[+−]\d/);
    }
  });

  it("adds every order of the year to exactly one customer and one product", () => {
    const year = rows.filter(({ values }) => String(values.placedOn) >= "2025-11-01");
    expect(sum(customerRows(rows), "orders")).toBe(year.length);
    expect(sum(productRows(rows), "orders")).toBe(year.length);
  });

  it("agrees with Sales on the year's money, cancelled orders out", () => {
    const year = rows.filter(({ values }) => String(values.placedOn) >= "2025-11-01" && values.status !== "Cancelled");
    const revenue = sum(year, "netRevenue");
    /* Each row is rounded to the dollar, so the totals agree to within a dollar a row. */
    expect(Math.abs(sum(customerRows(rows), "netRevenue") - revenue)).toBeLessThan(customerRows(rows).length);
    expect(Math.abs(sum(productRows(rows), "netRevenue") - revenue)).toBeLessThan(productRows(rows).length);
  });

  it("follows the page's edits: cancelling a customer's orders takes them out of its revenue", () => {
    const top = [...customerRows(rows)].sort((a, b) => Number(b.values.netRevenue) - Number(a.values.netRevenue))[0];
    const cancelled = rows.map((row) => (row.values.customer === top.id ? { ...row, values: { ...row.values, status: "Cancelled" } } : row));
    expect(customerRows(cancelled).find((row) => row.id === top.id)?.values.netRevenue).toBe(0);
  });

  it("moves the Orders band with the page's edits: cancelling October's open orders empties them", () => {
    const cancelled = rows.map((row) => (String(row.values.placedOn) >= "2026-10-01" ? { ...row, values: { ...row.values, status: "Cancelled" } } : row));
    const [openOrders, , , cancellation] = orderKpis(cancelled);
    expect(openOrders.value).toBe("0");
    expect(cancellation.value).toBe("100.0%");
  });
});
