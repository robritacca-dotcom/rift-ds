/** The Rift demo's records: every one has an address of its own, and its figures are its table's. */
import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { customerRows, productRows } from "./rollups";
import { RIFT_RECORD_KINDS, findRiftRecord, riftRecordId, riftRecordName, riftRecordValues } from "./rift-records";

describe("Rift records", () => {
  it.each(["customers", "products"] as const)("gives every one of the %s an address of its own", (page) => {
    const all = new Set(ledgerRows().map((row) => String(row.values[RIFT_RECORD_KINDS[page].column])));
    expect(new Set([...all].map((name) => riftRecordId(page, name))).size).toBe(all.size);
    for (const name of all) expect(riftRecordName(page, riftRecordId(page, name))).toBe(name);
  });

  it("reads the figures the table shows", () => {
    const rows = ledgerRows();
    const customer = customerRows(rows)[3];
    const product = productRows(rows)[3];
    expect(riftRecordValues(rows, "customers", riftRecordId("customers", customer.id))).toEqual(customer.values);
    expect(riftRecordValues(rows, "products", riftRecordId("products", product.id))).toEqual(product.values);
  });

  it("finds one by an id or a name, in any case, and nothing for any other words", () => {
    const { id, values } = ledgerRows()[7];
    expect(findRiftRecord(` ${id.toLowerCase()} `)).toEqual({ page: "orders", id });
    expect(findRiftRecord(String(values.customer).toUpperCase())?.page).toBe("customers");
    expect(findRiftRecord(String(values.product))?.page).toBe("products");
    expect(findRiftRecord("ORD-9999999")).toBeNull();
    expect(findRiftRecord("nobody at all")).toBeNull();
    const edits = { "own-customer-1": { listed: true, name: "Bluebird Bakery" } };
    expect(findRiftRecord("bluebird bakery")).toBeNull();
    expect(findRiftRecord("bluebird bakery", edits)).toEqual({ page: "customers", id: "own-customer-1" });
    expect(riftRecordName("customers", "own-customer-1", edits)).toBe("Bluebird Bakery");
  });
});
