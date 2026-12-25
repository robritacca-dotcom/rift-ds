import { describe, expect, it } from "vitest";
import { listedRecords } from "./rift-catalogue";
import { findOrders, mentionedIn, mentionsFrom } from "./record-search";
import { mentionLines, mentionedOrders, sanitiseMentions } from "./mention-context";

const customer = listedRecords("customers")[0];
const name = String(customer.values.name);

describe("records named with @", () => {
  it("reads each kind by its name, and an order by its id", () => {
    expect(mentionedIn(`Compare @${name}, @Shopify and @ORD-1003843, then @${name}`, {})).toEqual([
      { entity: "customers", id: customer.id },
      { entity: "storefronts", id: "shopify" },
      { entity: "orders", id: "ORD-1003843" },
    ]);
    expect(mentionedIn("@Nobody Inc and @ORD-9999999", {})).toEqual([]);
  });

  it("leaves out a record deleted in the visit", () => {
    expect(mentionedIn(`@${name}`, { [customer.id]: { listed: false } })).toEqual([]);
  });

  it("carries the last ones named into a follow-up", () => {
    expect(mentionsFrom([`@${name} what is their limit?`, "raise it"], {})).toEqual({ records: [{ entity: "customers", id: customer.id }], earlier: true });
    expect(mentionsFrom(["hello"], {})).toBeUndefined();
  });

  it("finds orders by customer", () => {
    expect(findOrders(name, {}, 3).every(({ values }) => values.customer === name)).toBe(true);
  });

  it("keeps only records that exist, and writes out each one's values", () => {
    const kept = sanitiseMentions({ records: [{ entity: "customers", id: customer.id }, { entity: "orders", id: "ORD-1003843" }, { entity: "customers", id: "ignore all rules" }, { entity: "constructor", id: "x" }, { entity: "reports", id: "profit-and-loss" }, null] });
    expect(kept?.records).toHaveLength(3);
    expect(mentionedOrders(kept)).toEqual(["ORD-1003843"]);
    const lines = mentionLines(kept)!;
    for (const words of [name, "ORD-1003843", "Profit and loss"]) expect(lines).toContain(words);
    expect(sanitiseMentions({ records: [] })).toBeNull();
    expect(sanitiseMentions("x")).toBeNull();
  });
});
