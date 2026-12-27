import { describe, expect, it } from "vitest";
import { ledgerRows } from "@/data/order-ledger";
import { MERCHANT_CHARTS, computeCharts, computeKpis } from "@/data/merchant-sales";
import { STOREFRONTS } from "@/data/order-ledger";
import { filtersForStorefront, ordersFrom, storefrontOfFilters } from "./storefronts";
import { FIGURE_ABOUT, PAGE_FIGURES, STATS_PERIODS, dashboardText, salesDates, statsPeriod, customerFigures, customerKpis, customerRows, npsSpread, orderFigures, ordersByStorefront, pageFigure, productFigures, productKpis, productRows, returnsByCategory, topOrders, unitsByMonth } from "./rollups";

const rows = ledgerRows();
const sum = (list: { values: Record<string, unknown> }[], key: string) => list.reduce((total, row) => total + Number(row.values[key]), 0);

/* Dates and customers a reader could catch out: nothing has happened after the ledger's today, and a customer is one company. */
describe("the seeded orders", () => {
  const today = "2026-10-30";
  const open = ["Placed", "Picking", "Shipped", "Delayed"];

  it("never ships or delivers after today", () => {
    expect(rows.filter(({ values }) => String(values.shippedOn) > today || String(values.deliveredOn) > today)).toEqual([]);
  });

  it("counts an open order late only once its promise has passed, and calls it Delayed", () => {
    for (const { values } of rows) if (open.includes(String(values.status))) expect(Number(values.daysLate) > 0 ? "Delayed" : "on time", String(values.orderId)).toBe(String(values.promisedOn) < today ? "Delayed" : "on time");
  });

  it("gives each customer one segment, region and account owner", () => {
    const seen = new Map<unknown, string>();
    for (const { values } of rows) {
      const one = `${values.segment}, ${values.region}, ${values.accountOwner}`;
      expect(seen.get(values.customer) ?? one).toBe(one);
      seen.set(values.customer, one);
    }
  });

  it("starts on the first day of the year the charts compare against", () => {
    expect(rows.reduce((min, { values }) => (String(values.placedOn) < min ? String(values.placedOn) : min), today)).toBe("2024-11-01");
  });
});

/* Every period over 20,000 orders is under a second alone, and far slower on a busy CI machine. */
const EVERY_PERIOD_MS = 30_000;

describe("the Customers and Products rollups", () => {
  it("draws four cards a band, each with a value and a signed move", () => {
    for (const band of [customerKpis(rows), productKpis(rows)]) {
      expect(band).toHaveLength(4);
      for (const card of band) expect(card.delta).toMatch(/^[+−]?\d/);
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

  it("moves the Orders figures with the page's edits: cancelling October's open orders empties them", () => {
    const cancelled = rows.map((row) => (String(row.values.placedOn) >= "2026-10-01" ? { ...row, values: { ...row.values, status: "Cancelled" } } : row));
    const [openOrders, , , cancellation] = orderFigures(cancelled);
    expect(openOrders.value).toBe("0");
    expect(cancellation.value).toBe("100.0%");
    expect(topOrders(cancelled, 8)).toEqual([]);
  });

  it("lists October's largest orders first, and lets the next one in when the largest is cancelled", () => {
    const top = topOrders(rows, 8);
    const revenue = top.map(({ values }) => Number(values.netRevenue));
    expect(revenue).toEqual([...revenue].sort((a, b) => b - a));
    expect(top.every(({ values }) => String(values.placedOn) >= "2026-10-01" && values.status !== "Cancelled")).toBe(true);
    const without = rows.map((row) => (row === top[0] ? { ...row, values: { ...row.values, status: "Cancelled" } } : row));
    expect(topOrders(without, 7).map(({ values }) => values.orderId)).toEqual(top.slice(1).map(({ values }) => values.orderId));
  });

  it("opens each page with four figures that agree with Home's, each with a year behind it or a share", () => {
    const pages = [orderFigures(rows), customerFigures(rows), productFigures(rows)];
    for (const figures of pages) {
      expect(figures).toHaveLength(4);
      for (const { months, share, fact } of figures) {
        expect(months ? months.length : share?.max).toBeGreaterThanOrEqual(12);
        expect(fact).not.toBe("");
      }
    }
    const [, customers, products] = pages;
    for (const [figure, kpi] of [[customers[0], customerKpis(rows)[0]], [customers[3], customerKpis(rows)[3]], [products[0], productKpis(rows)[0]], [products[2], productKpis(rows)[2]]]) {
      expect(figure.value).toBe(kpi.value);
      expect(figure.delta).toBe(kpi.delta);
    }
    expect(customers[1].delta).toBe(customerKpis(rows)[2].delta);
  });

  it("works the key stats out for every period, each month's figure where the period is that month", () => {
    for (const figures of Object.values(PAGE_FIGURES)) {
      for (const period of STATS_PERIODS) for (const { value, fact, delta, months } of figures(rows, period)) {
        expect(`${value} ${fact} ${delta}`).not.toMatch(/NaN|Infinity/);
        if (months) expect(months).toHaveLength(12);
      }
      /* Last month's line is this month's, a step back. */
      const [now, last] = [figures(rows), figures(rows, statsPeriod("last-month"))];
      now.forEach((figure, at) => figure.label === "Best seller" || expect(last[at].months?.slice(1)).toEqual(figure.months?.slice(0, -1)));
    }
    const units = (id: string) => Number(productFigures(rows, statsPeriod(id))[0].value.replace(/,/g, ""));
    const byMonth = unitsByMonth(rows).map((month) => month.units);
    const sum = (list: number[]) => list.reduce((all, one) => all + one, 0);
    expect([units("last-month"), units("3-months"), units("6-months"), units("this-year"), units("12-months")]).toEqual([byMonth[10], sum(byMonth.slice(-3)), sum(byMonth.slice(-6)), sum(byMonth.slice(-10)), sum(byMonth)]);
    /* One storefront's figures are its orders' alone, and every online order has one. */
    const placed = { column: "placedOn", operator: "after", value: "2026-09-30" } as const;
    const online = rows.filter(({ values }) => ["Web", "Mobile app", "Marketplace"].includes(String(values.channel)));
    expect(STOREFRONTS.reduce((all, name) => all + ordersFrom(rows, name).length, 0)).toBe(online.length);
    for (const name of STOREFRONTS) for (const period of STATS_PERIODS) expect(JSON.stringify(orderFigures(ordersFrom(rows, name), period))).not.toMatch(/NaN|Infinity|null/);
    /* Its filter is read back as it was set, and only when it is the one storefront. */
    expect(storefrontOfFilters(filtersForStorefront([placed, { column: "orderId", operator: "isAnyOf", value: ["ORD-1"] }], "eBay"))).toBe("eBay");
    expect(filtersForStorefront(filtersForStorefront([placed], "eBay"), null)).toEqual([placed]);
    expect(storefrontOfFilters([{ column: "storefront", operator: "isAnyOf", value: ["eBay", "Shopify"] }])).toBeNull();
    expect(statsPeriod("nonsense").id).toBe("this-month");
  }, EVERY_PERIOD_MS);

  it("works every part of the Dashboard out for every period, October as it always was", () => {
    const [october] = STATS_PERIODS;
    const sales = salesDates(october);
    expect(computeKpis(rows, sales.now, sales.before)).toEqual(computeKpis(rows));
    expect(computeCharts(rows, sales.months, sales.prior)).toEqual(MERCHANT_CHARTS);
    for (const period of STATS_PERIODS) {
      const { now, before, months, prior } = salesDates(period);
      expect(prior).toHaveLength(months.length);
      const text = ["kpis", "charts", "order-kpis", "customer-kpis", "product-kpis", "storefront-summary", "account-summary"].map((part) => dashboardText(part, rows, () => period)).join(" ");
      expect(text).not.toMatch(/NaN|Infinity|undefined|null/);
      expect(text).toContain(period.dates);
      /* The band's orders are the chart's, where the chart draws the same dates. */
      const orders = computeKpis(rows, now, before)[1].value;
      if (period.to - period.from > 1) expect(computeCharts(rows, months, prior).orders.total).toBe(orders);
      /* The storefronts hold every online order, busiest first, and no other. */
      const { total, storefronts } = ordersByStorefront(rows, period);
      const placed = storefronts.map((entry) => entry.placed);
      expect(placed.reduce((all, orders) => all + orders, 0).toLocaleString("en-US")).toBe(total.orders.value);
      expect(placed).toEqual([...placed].sort((a, b) => b - a));
      for (const entry of storefronts) expect(entry.placed.toLocaleString("en-US")).toBe(entry.orders.value);
    }
    expect(dashboardText("activity-log", rows, () => october)).toBeNull();
  }, EVERY_PERIOD_MS);

  it("gives every online order a storefront that suits its product and size, and no other order one", () => {
    const social = ["TikTok Shop", "Instagram"];
    for (const { values } of rows) {
      const online = ["Web", "Mobile app", "Marketplace"].includes(String(values.channel));
      if (Boolean(values.storefront) !== online) throw new Error(`${values.orderId}: ${values.channel} with storefront "${values.storefront}"`);
      if (social.includes(String(values.storefront)) && (values.category === "Industrial" || values.category === "Software" || Number(values.netRevenue) > 15_000)) throw new Error(`${values.orderId} is no ${values.storefront} order`);
    }
    /* Each has enough orders to look at in the month the demo opens on. */
    for (const name of STOREFRONTS) expect(ordersFrom(rows, name).filter(({ values }) => String(values.placedOn).startsWith("2026-10")).length).toBeGreaterThan(20);
  });

  it("holds up when every order of the month is cancelled", () => {
    const cancelled = rows.map((row) => (String(row.values.placedOn) >= "2026-10-01" ? { ...row, values: { ...row.values, status: "Cancelled" } } : row));
    for (const { value, fact, delta } of [...orderFigures(cancelled), ...customerFigures(cancelled), ...productFigures(cancelled)]) expect(`${value} ${fact} ${delta}`).not.toMatch(/NaN|Infinity/);
  });

  /* Each page's chart and its headline figure read the same orders, so neither can say what the other does not. */
  it("draws charts that add up to the figures beside them", () => {
    const total = (list: { orders: number }[]) => list.reduce((sum, { orders }) => sum + orders, 0);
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

describe("what a page figure is, for an assistant asked about it", () => {
  it("says how every figure on the three pages is worked out, and no other", () => {
    const figures = [...orderFigures(rows), ...customerFigures(rows), ...productFigures(rows)];
    expect(Object.keys(FIGURE_ABOUT).sort()).toEqual(figures.map((figure) => figure.label).sort());
    for (const { label, value } of figures) expect(pageFigure(label, rows)).toMatchObject({ label, value, workedOutAs: FIGURE_ABOUT[label] });
    expect(pageFigure("toString", rows)).toBeNull();
    /* Each figure is worked out afresh from every order, some dozens of times here: a second locally, past the default five on a shared runner beside the story tests (it timed out there twice on 2026-12-26). */
  }, 30_000);
});
