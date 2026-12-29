import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { CATALOGUE_KINDS, DIRECT_SALES_ID, UNLISTED, catalogueIds, cleanEdit, layEdits, salesSources } from "./rift-catalogue";
import { moneyBehind } from "./rift-money";
import { RECORD_ACTIONS } from "./rift-record-actions";
import { ordersByStorefront, storefrontSummary } from "./rollups";

/*
 * The Shop's catalogue of records, with no server: what names a record, what
 * an edit a browser sends is held to, and what a storefront's edits never move.
 */

it("no two records share an id, so a log names one by its id alone", () => {
  const ids = CATALOGUE_KINDS.flatMap((kind) => catalogueIds(kind));
  expect(ids.filter((id, at) => ids.indexOf(id) !== at)).toEqual([]);
});

describe("an edit a browser sends", () => {
  it("is only as good as its shape, for a customer", () => {
    expect(cleanEdit("customers", { listed: true, name: "Bluebird Bakery", email: "nope", phone: "555 0123 000", contact: "<i>" }, "own-customer-1")).toEqual({ listed: true, name: "Bluebird Bakery", phone: "555 0123 000" });
    expect(cleanEdit("customers", { name: "Wayne Co", contact: "Ada Lin" }, "wayne-industries-ltd")).toEqual({ contact: "Ada Lin" });
  });

  it("names a report from its settings, and keeps only a name a person could have given", () => {
    expect(cleanEdit("reports", { listed: true, group: "region", name: "forged", named: "<img>" })).toMatchObject({ name: "Net sales by region", named: null });
    expect(cleanEdit("reports", { listed: true, group: "region", name: "forged", named: "Board pack" })).toMatchObject({ name: "Board pack", named: "Board pack" });
  });
});

describe("where sales go", () => {
  it("lists direct sales first, and never as a storefront to add or edit", () => {
    expect(salesSources()[0].id).toBe(DIRECT_SALES_ID);
    expect(UNLISTED.storefronts.map(({ value }) => value)).not.toContain(DIRECT_SALES_ID);
    const { values } = salesSources()[0];
    for (const action of ["add-storefront", "edit-storefront", "delete-storefront"] as const) expect(RECORD_ACTIONS[action].skip(values)).not.toBeNull();
  });

  it("moves no money already paid", () => {
    const rows = ledgerRows();
    const into = "Bank of America Savings";
    const after = moneyBehind(layEdits(rows, { [DIRECT_SALES_ID]: { into }, website: { into } }));
    expect(after.balance(into)).toBe(moneyBehind(rows).balance(into));
  });

  it("keeps what a deleted storefront sold in every total", () => {
    const rows = ledgerRows();
    const without = layEdits(rows, { ebay: { listed: false } });
    expect(storefrontSummary(without).figures.map(({ value }) => value)).toEqual(storefrontSummary(rows).figures.map(({ value }) => value));
    expect(ordersByStorefront(without).total).toEqual(ordersByStorefront(rows).total);
  });
});
