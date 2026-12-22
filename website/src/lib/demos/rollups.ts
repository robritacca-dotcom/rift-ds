/**
 * The Rift demo's Customers and Products pages, read off the order ledger
 * (data/order-ledger.ts): the ledger holds orders only, so a customer or a
 * product is every order that names it, added up. Pure, with no React, so the
 * pages and their tests read the same figures.
 *
 * The rules are the Sales dashboard's (data/merchant-sales.ts), so a figure here
 * never disagrees with one there: each band is October against September, by the
 * day an order was placed; cancelled orders count as orders and stay out of the
 * money; a margin rate is the margin over the net revenue. The tables cover the
 * twelve months to October, the same span as the Sales charts.
 *
 * A return rate is read over finished orders only (Delivered or Returned), since
 * an order still on its way has had no chance to come back; counting it would
 * make the latest month look better than it is.
 */

import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { LEDGER_COLUMNS, LEDGER_TODAY } from "@/data/order-ledger";

type Values = Record<string, unknown>;
type Row = { values: Values };

/** The months each band compares, placed on these days, inclusive. */
export const ROLLUP_PERIOD = "October";
const OCTOBER = ["2026-10-01", "2026-10-30"] as const;
const SEPTEMBER = ["2026-09-01", "2026-09-30"] as const;
/** The tables' span: the twelve months to October, as the Sales charts draw. */
export const ROLLUP_YEAR = ["2025-11-01", "2026-10-30"] as const;

export type RollupKpi = { icon: string; label: string; value: string; /** Its move on September; none for a figure September has nothing like. */ delta?: string; trend?: "up" | "down"; /** What the figure is a share of, said in place of a move. */ note?: string };

const within = (values: Values, [from, to]: readonly [string, string]) => {
  const placed = String(values.placedOn);
  return placed >= from && placed <= to;
};
/** Whether an order was placed in the twelve months the Customers and Products tables cover. */
export const inRollupYear = (values: Values) => within(values, ROLLUP_YEAR);
const kept = (values: Values) => values.status !== "Cancelled";
const finished = (values: Values) => values.status === "Delivered" || values.status === "Returned";
const num = (value: unknown) => Number(value) || 0;
const change = (now: number, before: number) => (before ? ((now - before) / before) * 100 : 0);
const signed = (value: number, digits: number, unit: string) => `${value >= 0 ? "+" : "−"}${Math.abs(value).toFixed(digits)}${unit}`;
const dollars = (value: number) => `$${Math.round(value).toLocaleString("en-US")}`;
const ratio = (part: number, whole: number) => (whole ? part / whole : 0);

/** One card: a value, and its move on September as a percentage or in points. */
/* The arrow follows the figure's direction, as on the Sales band; whether that is good news is the label's to say. */
function kpi(icon: string, label: string, value: string, delta: number, unit: "%" | " pts", digits = 1): RollupKpi {
  return { icon, label, value, delta: signed(delta, digits, unit), trend: delta >= 0 ? "up" : "down" };
}

/* ---------------------------------------------------------------- customers */

/** How many of the largest customers the concentration card adds up. */
export const TOP_CUSTOMERS = 10;

function customerMonth(rows: readonly Row[], period: readonly [string, string]) {
  const spend = new Map<string, number>();
  let revenue = 0;
  let nps = 0;
  let rated = 0;
  for (const { values } of rows) {
    if (!within(values, period)) continue;
    const name = String(values.customer);
    const amount = kept(values) ? num(values.netRevenue) : 0;
    spend.set(name, (spend.get(name) ?? 0) + amount);
    revenue += amount;
    if (finished(values)) {
      nps += num(values.nps);
      rated += 1;
    }
  }
  const top = [...spend.values()].sort((a, b) => b - a).slice(0, TOP_CUSTOMERS).reduce((total, amount) => total + amount, 0);
  return { active: spend.size, perCustomer: ratio(revenue, spend.size), topShare: ratio(top, revenue) * 100, nps: ratio(nps, rated) };
}

/**
 * The Customers band: who ordered in October, how much of the month the largest
 * few carried, what each spent, and how happy they were, against September. There
 * is no new-customer card: the ledger's customers are a fixed set, every one with
 * orders across the two years, so none is ever new.
 */
export function customerKpis(rows: readonly Row[]): RollupKpi[] {
  const now = customerMonth(rows, OCTOBER);
  const before = customerMonth(rows, SEPTEMBER);
  return [
    kpi("group", "Active customers", now.active.toLocaleString("en-US"), change(now.active, before.active), "%"),
    kpi("pie_chart", `Top ${TOP_CUSTOMERS} share`, `${now.topShare.toFixed(1)}%`, now.topShare - before.topShare, " pts"),
    kpi("payments", "Revenue per customer", dollars(now.perCustomer), change(now.perCustomer, before.perCustomer), "%"),
    kpi("sentiment_satisfied", "Average NPS", now.nps.toFixed(1), now.nps - before.nps, " pts"),
  ];
}

/** October's largest customers by net revenue, the first `shown` of them. */
export function largestCustomers(rows: readonly Row[], shown: number) {
  const totals = new Map<string, number>();
  for (const { values } of rows) if (within(values, OCTOBER) && kept(values)) totals.set(String(values.customer), (totals.get(String(values.customer)) ?? 0) + num(values.netRevenue));
  return [...totals].map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue).slice(0, shown);
}

/** How many of October's finished orders were given each score, 0 to 10: what the average NPS averages. */
export function npsSpread(rows: readonly Row[]) {
  const spread = Array.from({ length: 11 }, (_, score) => ({ score: String(score), orders: 0 }));
  for (const { values } of rows) if (within(values, OCTOBER) && finished(values)) spread[num(values.nps)].orders += 1;
  return spread;
}

/** One row per customer who ordered in the last twelve months, for the Customers table. */
export function customerRows(rows: readonly Row[]): DataTableRow[] {
  const byName = new Map<string, { values: Values; orders: number; revenue: number; margin: number; overdue: number; nps: number; rated: number; last: string }>();
  for (const { values } of rows) {
    if (!within(values, ROLLUP_YEAR)) continue;
    const name = String(values.customer);
    let entry = byName.get(name);
    if (!entry) {
      entry = { values, orders: 0, revenue: 0, margin: 0, overdue: 0, nps: 0, rated: 0, last: "" };
      byName.set(name, entry);
    }
    entry.orders += 1;
    const placed = String(values.placedOn);
    if (placed > entry.last) entry.last = placed;
    if (kept(values)) {
      entry.revenue += num(values.netRevenue);
      entry.margin += num(values.margin);
      /* A cancelled order is owed nothing, as in the Orders band. */
      if (values.payment === "Overdue") entry.overdue += num(values.netRevenue);
    }
    if (finished(values)) {
      entry.nps += num(values.nps);
      entry.rated += 1;
    }
  }
  return [...byName.entries()].map(([name, entry]) => ({
    id: name,
    values: {
      customer: name,
      segment: String(entry.values.segment),
      region: String(entry.values.region),
      accountOwner: String(entry.values.accountOwner),
      orders: entry.orders,
      netRevenue: Math.round(entry.revenue),
      marginPct: Math.round(ratio(entry.margin, entry.revenue) * 1000) / 10,
      overdue: Math.round(entry.overdue),
      nps: entry.rated ? Math.round((entry.nps / entry.rated) * 10) / 10 : null,
      lastOrder: entry.last,
    },
  }));
}

/* ---------------------------------------------------------------- products */

function productMonth(rows: readonly Row[], period: readonly [string, string]) {
  let units = 0;
  let revenue = 0;
  let discount = 0;
  let sold = 0;
  let done = 0;
  let back = 0;
  for (const { values } of rows) {
    if (!within(values, period) || !kept(values)) continue;
    sold += 1;
    units += num(values.units);
    revenue += num(values.netRevenue);
    discount += num(values.discountPct);
    if (finished(values)) {
      done += 1;
      if (values.status === "Returned") back += 1;
    }
  }
  return { units, perUnit: ratio(revenue, units), discount: ratio(discount, sold), returns: ratio(back, done) * 100 };
}

/** The Products band: units sold in October, what a unit fetched, how many came back, and the average discount, against September. */
export function productKpis(rows: readonly Row[]): RollupKpi[] {
  const now = productMonth(rows, OCTOBER);
  const before = productMonth(rows, SEPTEMBER);
  return [
    kpi("inventory_2", "Units sold", now.units.toLocaleString("en-US"), change(now.units, before.units), "%"),
    kpi("sell", "Revenue per unit", `$${now.perUnit.toFixed(2)}`, change(now.perUnit, before.perUnit), "%"),
    kpi("assignment_return", "Return rate", `${now.returns.toFixed(1)}%`, now.returns - before.returns, " pts"),
    kpi("percent", "Average discount", `${now.discount.toFixed(1)}%`, now.discount - before.discount, " pts"),
  ];
}

/** The share of October's finished orders that came back, by category, most returned first: what the return rate averages. */
export function returnsByCategory(rows: readonly Row[]) {
  const byCategory = new Map<string, { finished: number; returned: number }>();
  for (const { values } of rows) {
    if (!within(values, OCTOBER) || !finished(values)) continue;
    const entry = byCategory.get(String(values.category)) ?? { finished: 0, returned: 0 };
    entry.finished += 1;
    if (values.status === "Returned") entry.returned += 1;
    byCategory.set(String(values.category), entry);
  }
  return [...byCategory].map(([category, entry]) => ({ category, ...entry, rate: ratio(entry.returned, entry.finished) * 100 })).sort((a, b) => b.rate - a.rate);
}

/** Units sold in each of the twelve months to October, oldest first, beside the same month a year before, cancelled orders out. */
export function unitsByMonth(rows: readonly Row[]) {
  const totals = new Map<string, number>();
  for (const { values } of rows) if (kept(values)) totals.set(String(values.placedOn).slice(0, 7), (totals.get(String(values.placedOn).slice(0, 7)) ?? 0) + num(values.units));
  const [from] = ROLLUP_YEAR;
  return Array.from({ length: 12 }, (_, at) => {
    const month = new Date(Date.UTC(Number(from.slice(0, 4)), Number(from.slice(5, 7)) - 1 + at, 1));
    const unitsIn = (back: number) => totals.get(`${month.getUTCFullYear() - back}-${String(month.getUTCMonth() + 1).padStart(2, "0")}`) ?? 0;
    return { month: month.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }), units: unitsIn(0), before: unitsIn(1) };
  });
}

/** One row per product sold in the last twelve months, for the Products table. */
export function productRows(rows: readonly Row[]): DataTableRow[] {
  const byName = new Map<string, { category: unknown; orders: number; sold: number; units: number; revenue: number; margin: number; discount: number; done: number; back: number }>();
  for (const { values } of rows) {
    if (!within(values, ROLLUP_YEAR)) continue;
    const name = String(values.product);
    let entry = byName.get(name);
    if (!entry) {
      entry = { category: values.category, orders: 0, sold: 0, units: 0, revenue: 0, margin: 0, discount: 0, done: 0, back: 0 };
      byName.set(name, entry);
    }
    entry.orders += 1;
    if (!kept(values)) continue;
    entry.sold += 1;
    entry.units += num(values.units);
    entry.revenue += num(values.netRevenue);
    entry.margin += num(values.margin);
    entry.discount += num(values.discountPct);
    if (finished(values)) {
      entry.done += 1;
      if (values.status === "Returned") entry.back += 1;
    }
  }
  return [...byName.entries()].map(([name, entry]) => ({
    id: name,
    values: {
      product: name,
      category: String(entry.category),
      orders: entry.orders,
      units: entry.units,
      netRevenue: Math.round(entry.revenue),
      marginPct: Math.round(ratio(entry.margin, entry.revenue) * 1000) / 10,
      discountPct: Math.round(ratio(entry.discount, entry.sold) * 10) / 10,
      returnPct: Math.round(ratio(entry.back, entry.done) * 1000) / 10,
    },
  }));
}

/* ---------------------------------------------------------------- orders */

/** The statuses of an order still on its way (placed and not yet delivered, returned or cancelled), in the order it passes through them. */
const OPEN_STATUSES = ["Placed", "Picking", "Shipped", "Delayed"] as const;
const open = (values: Values) => (OPEN_STATUSES as readonly unknown[]).includes(values.status);

/** October's open orders, counted at each status: what the open orders figure adds up. */
export const openByStatus = (rows: readonly Row[]) =>
  OPEN_STATUSES.map((status) => ({ status, orders: rows.filter(({ values }) => values.status === status && within(values, OCTOBER)).length }));

/** October's open orders by the day they were placed, up to today, each day split by status: how far back the ones still on their way go. */
export function openByDay(rows: readonly Row[]) {
  const days = Array.from({ length: Number(LEDGER_TODAY.slice(8)) }, (_, at) => ({ day: `Oct ${at + 1}`, Placed: 0, Picking: 0, Shipped: 0, Delayed: 0 }));
  for (const { values } of rows) {
    if (!open(values) || !within(values, OCTOBER)) continue;
    const entry = days[Number(String(values.placedOn).slice(8, 10)) - 1];
    if (entry) entry[values.status as (typeof OPEN_STATUSES)[number]] += 1;
  }
  return days;
}

/** The share of October's finished orders that arrived late, by carrier, latest first: what the on-time figure leaves over. */
export function lateByCarrier(rows: readonly Row[]) {
  const byCarrier = new Map<string, { done: number; late: number }>();
  for (const { values } of rows) {
    if (!within(values, OCTOBER) || !finished(values)) continue;
    const entry = byCarrier.get(String(values.carrier)) ?? { done: 0, late: 0 };
    entry.done += 1;
    if (values.onTime !== true) entry.late += 1;
    byCarrier.set(String(values.carrier), entry);
  }
  return [...byCarrier].map(([carrier, entry]) => ({ carrier, late: Math.round(ratio(entry.late, entry.done) * 1000) / 10 })).sort((a, b) => b.late - a.late);
}

function orderMonth(rows: readonly Row[], period: readonly [string, string]) {
  let placed = 0;
  let stillOpen = 0;
  let overdue = 0;
  let done = 0;
  let onTime = 0;
  let cancelled = 0;
  for (const { values } of rows) {
    if (!within(values, period)) continue;
    placed += 1;
    if (open(values)) stillOpen += 1;
    if (values.status === "Cancelled") cancelled += 1;
    else if (values.payment === "Overdue") overdue += num(values.netRevenue);
    if (finished(values)) {
      done += 1;
      if (values.onTime === true) onTime += 1;
    }
  }
  return { placed, stillOpen, overdue, onTime: ratio(onTime, done) * 100, cancelled: ratio(cancelled, placed) * 100 };
}

/**
 * The Orders page's band: the month's orders still open, the money overdue on
 * its orders, the share of finished orders that arrived on time and the share
 * cancelled, against September. Each one moves with the page's actions
 * (fulfilling, cancelling, refunding), as the table above them does.
 */
export function orderKpis(rows: readonly Row[]): RollupKpi[] {
  const now = orderMonth(rows, OCTOBER);
  const before = orderMonth(rows, SEPTEMBER);
  return [
    /* September's orders have had a month longer to arrive, so a move on it would say nothing: the share of October's says how much is still on its way. */
    { icon: "pending_actions", label: "Open orders", value: now.stillOpen.toLocaleString("en-US"), note: `${Math.round(ratio(now.stillOpen, now.placed) * 100)}% of October's orders` },
    kpi("schedule", "Overdue payments", dollars(now.overdue), change(now.overdue, before.overdue), "%"),
    kpi("local_shipping", "On-time delivery", `${now.onTime.toFixed(1)}%`, now.onTime - before.onTime, " pts"),
    kpi("cancel", "Cancellation rate", `${now.cancelled.toFixed(1)}%`, now.cancelled - before.cancelled, " pts"),
  ];
}

/** What went wrong with the month's orders beyond the band's own figures: the money that failed to go through and the money given back, against September. */
export function orderTrouble(rows: readonly Row[]): RollupKpi[] {
  const month = (period: readonly [string, string]) => {
    let failed = 0;
    let refunded = 0;
    for (const { values } of rows) {
      if (!within(values, period)) continue;
      if (kept(values) && values.payment === "Failed") failed += num(values.netRevenue);
      refunded += num(values.refund);
    }
    return { failed, refunded };
  };
  const now = month(OCTOBER);
  const before = month(SEPTEMBER);
  return [
    kpi("credit_card_off", "Failed payments", dollars(now.failed), change(now.failed, before.failed), "%"),
    kpi("undo", "Refunds", dollars(now.refunded), change(now.refunded, before.refunded), "%"),
  ];
}

/* ---------------------------------------------------------------- columns */

/* The two tables' columns live here, beside the rows they read, so the page draws them and the table command's route reads them alike. */
/** A ledger column's choices, so a filter here offers what the Orders table does. */
const optionsOf = (key: string) => (LEDGER_COLUMNS as readonly DataTableColumn[]).find((column) => column.key === key)?.options;

export const CUSTOMER_COLUMNS: DataTableColumn[] = [
  /* Pinned and wide enough for the longest name on one line, so the row's name stays in view as the figures scroll. */
  { key: "customer", header: "Customer", rowHeader: true, sortable: true, width: "280px", pin: "start", locked: true },
  { key: "segment", header: "Segment", sortable: true, groupable: true, width: "150px", options: optionsOf("segment") },
  { key: "region", header: "Region", sortable: true, groupable: true, width: "180px", options: optionsOf("region") },
  { key: "accountOwner", header: "Account owner", type: "person", sortable: true, groupable: true, width: "204px", options: optionsOf("accountOwner") },
  { key: "orders", header: "Orders", type: "number", sortable: true, width: "100px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "netRevenue", header: "Net revenue", type: "currency", sortable: true, width: "180px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "marginPct", header: "Margin %", type: "number", sortable: true, width: "110px", aggregate: "avg", format: { fractionDigits: 1 } },
  { key: "overdue", header: "Overdue", type: "currency", sortable: true, width: "140px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "nps", header: "NPS", type: "number", sortable: true, width: "90px", aggregate: "avg", format: { fractionDigits: 1 } },
  { key: "lastOrder", header: "Last order", type: "date", sortable: true, width: "130px" },
];

export const PRODUCT_COLUMNS: DataTableColumn[] = [
  { key: "product", header: "Product", rowHeader: true, sortable: true, width: "220px", pin: "start", locked: true },
  { key: "category", header: "Category", sortable: true, groupable: true, width: "160px", options: optionsOf("category") },
  { key: "orders", header: "Orders", type: "number", sortable: true, width: "100px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "units", header: "Units", type: "number", sortable: true, width: "110px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "netRevenue", header: "Net revenue", type: "currency", sortable: true, width: "180px", aggregate: "sum", format: { fractionDigits: 0 } },
  { key: "marginPct", header: "Margin %", type: "number", sortable: true, width: "110px", aggregate: "avg", format: { fractionDigits: 1 } },
  { key: "discountPct", header: "Discount %", type: "number", sortable: true, width: "176px", aggregate: "avg", format: { fractionDigits: 1 } },
  { key: "returnPct", header: "Return %", type: "number", sortable: true, width: "110px", aggregate: "avg", format: { fractionDigits: 1 } },
];

