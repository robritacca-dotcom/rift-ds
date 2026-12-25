/**
 * The ledger under scrutiny (spec.md, "The numbers add up"): each order holds
 * together on its own, and agrees with its product's price, its customer's terms
 * and credit limit, and the dates of what happened to it. Everything the demo
 * shows is worked out from these rows, so what is false here is false everywhere.
 */
import { describe, expect, it } from "vitest";
import { computeKpis } from "@/data/merchant-sales";
import { queryData, withLedgerEdits } from "@/lib/order-ledger-tools";
import { ORDER_ACTIONS } from "@/lib/order-actions";
import { CATEGORIES, LEDGER_TODAY, LIST_PRICES, PRICE_RISES, creditOf, ledgerRows, priceOn, termDays } from "@/data/order-ledger";
import { catalogueRecord, layEdits, slugOf } from "./rift-catalogue";
import { riftHistory } from "./rift-history";
import { moneyBehind, spentThisMonth } from "./rift-money";
import { calendarBetween } from "./rift-calendar";
import { paymentsFor, paymentsText } from "./rift-payments";
import { runReport } from "./rift-reports";
import { accountRows, customerFigures, customerRows, inRollupYear, ordersByStorefront, productRows, storefrontFigures, storefrontRows } from "./rollups";

const rows = ledgerRows();
const days = (from: unknown, to: unknown) => Math.round((Date.parse(String(to)) - Date.parse(String(from))) / 86_400_000);
/** The orders that break a rule, by number: none, or a name to look up. */
const breaking = (rule: (values: Record<string, unknown>) => boolean) => rows.filter(({ values }) => !rule(values)).slice(0, 3).map(({ id }) => id);
const near = (a: unknown, b: number) => Math.abs(Number(a) - b) < 0.011;

describe("every order adds up", () => {
  it("in its money: units at a price, less a discount, less what it cost", () => {
    expect(breaking((v) => near(v.grossRevenue, Number(v.units) * Number(v.unitPrice)))).toEqual([]);
    expect(breaking((v) => near(v.netRevenue, Number(v.grossRevenue) * (1 - Number(v.discountPct) / 100)))).toEqual([]);
    expect(breaking((v) => near(v.margin, Number(v.netRevenue) - Number(v.cost)))).toEqual([]);
    expect(breaking((v) => Number(v.refund) === (v.payment === "Refunded" ? Number(v.netRevenue) : 0))).toEqual([]);
  });

  it("at its product's price: the list price, or what it was before the year's rise", () => {
    expect(breaking((v) => v.unitPrice === priceOn(String(v.product), String(v.category), String(v.placedOn)))).toEqual([]);
    for (const { products } of Object.values(CATEGORIES)) for (const name of products) expect(catalogueRecord(slugOf(name), {})?.price).toBe(LIST_PRICES[name]);
    const codes = new Map(rows.map(({ values }) => [values.product, values.sku]));
    expect(breaking((v) => v.sku === codes.get(v.product as never))).toEqual([]);
    expect(new Set(codes.values()).size).toBe(codes.size);
  });

  it("in its dates: nothing is shipped, timed, tracked or rated before it happens", () => {
    expect(breaking((v) => !v.shippedOn || (v.shippedOn >= String(v.placedOn) && String(v.shippedOn) <= LEDGER_TODAY))).toEqual([]);
    expect(breaking((v) => !v.deliveredOn || (v.deliveredOn >= String(v.shippedOn) && String(v.deliveredOn) <= LEDGER_TODAY))).toEqual([]);
    expect(breaking((v) => (v.deliveredOn ? v.transitDays === days(v.shippedOn, v.deliveredOn) && v.nps !== null : v.transitDays === null && v.nps === null))).toEqual([]);
    expect(breaking((v) => Boolean(v.shippedOn) === (v.daysToShip !== null) && Boolean(v.shippedOn) === Boolean(v.tracking))).toEqual([]);
    expect(breaking((v) => !v.deliveredOn || v.daysLate === Math.max(0, days(v.promisedOn, v.deliveredOn)))).toEqual([]);
    expect(rows.every(({ id, values }, at) => !at || (id > rows[at - 1].id && String(values.placedOn) >= String(rows[at - 1].values.placedOn)))).toBe(true);
  });

  it("in what is owed: by the customer's own terms, and never over its credit limit", () => {
    const owed = new Map<string, number>();
    for (const { id, values: v } of rows) {
      if (!["Pending", "Overdue", "Failed"].includes(String(v.payment))) continue;
      /* A storefront has taken the money by the time an order ships. */
      if (v.storefront) {
        expect(v.shippedOn, id).toBe("");
        continue;
      }
      const { terms, creditLimit } = creditOf(String(v.customer), String(v.segment));
      if (v.payment !== "Failed") expect(v.payment, id).toBe(days(v.placedOn, LEDGER_TODAY) > termDays(terms) ? "Overdue" : "Pending");
      owed.set(String(v.customer), (owed.get(String(v.customer)) ?? 0) + Number(v.netRevenue));
      expect(owed.get(String(v.customer))!, id).toBeLessThanOrEqual(creditLimit);
    }
    expect(owed.size).toBeGreaterThan(50);
  });

  it("in its tags: a first order is the customer's first", () => {
    const first = new Map<unknown, unknown>();
    for (const { values } of rows) if (!first.has(values.customer)) first.set(values.customer, values.placedOn);
    expect(breaking((v) => !(v.tags as string[]).includes("first-order") || v.placedOn === first.get(v.customer))).toEqual([]);
  });
});

describe("every page agrees with the orders", () => {
  const cents = (list: readonly { values: Record<string, unknown> }[], key: string) => list.reduce((sum, { values }) => sum + (Number(values[key]) || 0), 0);

  it("counts a customer's and a product's year as their own orders do", () => {
    const year = rows.filter(({ values }) => inRollupYear(values));
    const kept = cents(year.filter(({ values }) => values.status !== "Cancelled"), "netRevenue");
    for (const table of [customerRows(rows), productRows(rows)]) {
      expect(cents(table, "orders")).toBe(year.length);
      expect(Math.abs(cents(table, "netRevenue") - kept)).toBeLessThan(table.length);
    }
  });

  it("brings in what each paid order was worth, once, and gives back what was refunded", () => {
    const money = moneyBehind(rows);
    for (const { id, values: v } of rows.filter((_, at) => at % 7 === 0)) {
      const { received, refunded, fee } = money.order(id) ?? {};
      if (!received) continue;
      if (!v.storefront) expect(received.amount, id).toBe(v.netRevenue);
      else expect(fee, id).toBeLessThan(Number(v.netRevenue));
      expect(Boolean(refunded), id).toBe(v.payment === "Refunded");
    }
  });

  it("logs each price rise on the day the orders' prices changed", () => {
    const today = Date.parse(LEDGER_TODAY);
    const rises = riftHistory(today).filter(({ entry }) => entry.action === "adjust-price");
    expect(rises.map(({ entry }) => entry.at!.slice(0, 10)).sort()).toEqual(Object.values(PRICE_RISES).map(({ on }) => on).sort());
  });

  /* An unpaid order still to ship is cancelled, and a paid one that arrived is refunded: every page must move by exactly those two. */
  const waiting = rows.find(({ values: v }) => v.payment === "Pending" && ["Placed", "Picking"].includes(String(v.status)) && String(v.placedOn) >= "2026-10-01")!;
  const paid = rows.find(({ values: v }) => v.payment === "Paid" && v.status === "Delivered" && !v.storefront && String(v.placedOn) >= "2026-10-01")!;
  const edits = { [waiting.id]: ORDER_ACTIONS.cancel.apply(waiting.values), [paid.id]: ORDER_ACTIONS.refund.apply(paid.values) } as never;
  const unpaidOf = (list: typeof rows) => list.filter(({ values: v }) => v.status !== "Cancelled" && ["Pending", "Overdue", "Failed"].includes(String(v.payment)));
  const october = (list: typeof rows) => list.filter(({ values: v }) => String(v.placedOn) >= "2026-10-01");
  const total = (report: ReturnType<typeof runReport>, id: string, column = "now") => Number(report.rows.find((row) => row.id === id)!.values[column]);

  it.each([
    ["as seeded", {}],
    ["after a cancellation and a refund", edits],
  ])("gives one figure for one thing, on every page, %s", (_, made) => {
    const now = Object.keys(made).length ? layEdits([...rows], made) : rows;
    const [month, year] = [october(now), now.filter(({ values }) => inRollupYear(values))];
    const kept = month.filter(({ values }) => values.status !== "Cancelled");
    const revenue = cents(kept, "netRevenue");
    const refunds = kept.filter(({ values }) => values.payment === "Refunded").reduce((sum, { values }) => sum + Number(values.netRevenue), 0);

    /* October's revenue: the Dashboard, a question to Rift AI, and the reports less what was refunded. */
    expect(computeKpis(now)[0].value).toBe(`$${(revenue / 1e6).toFixed(1)}M`);
    const notCancelled = [{ column: "placedOn", operator: "after", value: "2026-09-30" }, { column: "status", operator: "isNoneOf", value: ["Cancelled"] }] as never;
    const asked = withLedgerEdits(made, () => queryData({ filters: notCancelled, group_by: null, metric: "sum", metric_column: "netRevenue", order: "desc", limit: 1 })) as { value: number };
    expect(Math.abs(asked.value - revenue)).toBeLessThan(1);
    const statement = runReport(now, { report: "profit-and-loss", dates: "this-month" });
    expect(Math.abs(total(statement, "net") - (revenue - refunds))).toBeLessThan(1);
    for (const report of ["sales-by-product", "sales-by-storefront"]) {
      const { rows: lines, columns } = runReport(now, { report, dates: "this-month" });
      const net = columns.find(({ label }) => label === "Net sales")!.key;
      expect(Math.abs(Number(lines.find(({ kind }) => kind === "total")!.values[net]) - (revenue - refunds)), report).toBeLessThan(1);
    }

    /* The year's orders: Customers, Products and Storefronts. */
    expect(cents(customerRows(now), "orders")).toBe(year.length);
    /* Everyone the business knows is on the list, and the card above it counts the same people. */
    const known = customerRows(now);
    expect(known.map(({ id }) => id)).toEqual(expect.arrayContaining([...new Set(now.map(({ values }) => String(values.customer)))]));
    expect(JSON.stringify(customerFigures(now))).toContain(`Of ${known.length} customers`);
    expect(cents(productRows(now), "orders")).toBe(year.length);
    const online = year.filter(({ values }) => values.storefront);
    expect(cents(storefrontRows(now), "orders")).toBe(online.length);
    expect(ordersByStorefront(now).total.orders.value).toBe(month.filter(({ values }) => values.storefront).length.toLocaleString("en-US"));

    /* What is owed: the orders, the aging report, the Customers page and the calendar. */
    const owed = cents(unpaidOf(now), "netRevenue");
    expect(Math.abs(total(runReport(now, { report: "receivables-aging" }), "total", "owed") - owed)).toBeLessThan(1);
    const overdue = unpaidOf(year).filter(({ values }) => values.payment === "Overdue");
    expect(Math.abs(cents(customerRows(now), "overdue") - cents(overdue, "netRevenue"))).toBeLessThan(customerRows(now).length);
    expect(calendarBetween(now, "2026-10-31", "2026-12-31").owed).toBeLessThanOrEqual(owed + 1);

    /* What was spent: the payments an assistant reads are the Accounts page's. */
    const read = paymentsFor(now, { from: "2026-10-01" });
    if ("problem" in read) throw new Error(read.problem);
    for (const { values } of accountRows(now)) {
      const own = read.movements.filter(({ account, amount, category }) => account === values.account && amount < 0 && !["Payout", "Dividend", "Transfer", "Card payment"].includes(category));
      expect(Math.abs(own.reduce((sum, { amount }) => sum - amount, 0) - spentThisMonth(now, String(values.account))), String(values.account)).toBeLessThan(1);
    }
    const rent = -total(statement, "spent-Rent");
    expect(JSON.stringify(paymentsText(now, { category: "rent", from: "2026-10-01" }))).toContain(rent.toLocaleString("en-US", { minimumFractionDigits: 2 }));
  });

  /* A record removed or added changes the lists, never what was already earned, spent or owed. */
  it.each([
    ["a storefront is removed", { ebay: { listed: false } }],
    ["a customer and a product are deleted", { "wayne-industries-ltd": { listed: false }, "task-chair": { listed: false } }],
    ["a storefront and an account are connected", { etsy: { listed: true }, "paypal-business": { listed: true } }],
    ["a product of their own is added", { "own-product-1": { listed: true, name: "Tent", price: 120 } }],
  ])("keeps every total when %s", (_, made) => {
    const now = layEdits([...rows], made as never);
    const earned = (list: typeof rows) => [storefrontFigures(list)[0].value, storefrontFigures(list)[2].value, computeKpis(list)[0].value, ordersByStorefront(list).total.revenue.value, JSON.stringify(customerFigures(list)[1]), total(runReport(list, { report: "sales-by-storefront", dates: "12-months" }), "total", "orders")];
    expect(earned(now)).toEqual(earned(rows));
    /* The Storefronts page's year is its orders' own. */
    const online = rows.filter(({ values: v }) => inRollupYear(v) && v.storefront && v.status !== "Cancelled").reduce((sum, { values }) => sum + Number(values.netRevenue), 0);
    expect(Math.abs(Number(String(storefrontFigures(now)[0].value).replace(/[$,]/g, "")) - online)).toBeLessThan(5);
  });

  it("answers a payment it does not keep with what it does", () => {
    expect(paymentsText(rows, { category: "Bribes" })).toHaveProperty("problem");
    expect(paymentsText(rows, { account: "PayPal Business" })).toHaveProperty("problem");
    expect(JSON.stringify(paymentsText(rows, { payee: "Nobody at all" }))).toContain("No payments");
  });
});
