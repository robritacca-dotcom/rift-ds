import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { customerKpis, customerRows, npsSpread, openByStatus, orderKpis, productKpis, productRows, returnsByCategory, unitsByMonth } from "./rollups";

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

  /* Each page's chart and its headline figure read the same orders, so neither can say what the other does not. */
  it("draws charts that add up to the figures beside them", () => {
    const total = (list: { orders: number }[]) => list.reduce((sum, { orders }) => sum + orders, 0);
    expect(total(openByStatus(rows)).toLocaleString("en-US")).toBe(orderKpis(rows)[0].value);
    const spread = npsSpread(rows);
    expect((spread.reduce((sum, { score, orders }) => sum + Number(score) * orders, 0) / total(spread)).toFixed(1)).toBe(customerKpis(rows)[3].value);
    const units = unitsByMonth(rows);
    expect(units).toHaveLength(12);
    expect(units.at(-1)!.units.toLocaleString("en-US")).toBe(productKpis(rows)[0].value);
    expect(units.every(({ before }) => before > 0), "the ledger holds the year before too").toBe(true);
    const returns = returnsByCategory(rows);
    const all = (key: "finished" | "returned") => returns.reduce((sum, row) => sum + row[key], 0);
    expect(`${((all("returned") / all("finished")) * 100).toFixed(1)}%`).toBe(productKpis(rows)[2].value);
  });
});
