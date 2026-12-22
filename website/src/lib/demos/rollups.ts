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

import { ordersFrom } from "./storefronts";
import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { chartFacts, computeCharts, computeKpis } from "@/data/merchant-sales";
import { LEDGER_COLUMNS, STOREFRONTS } from "@/data/order-ledger";

type Values = Record<string, unknown>;
type Row = { values: Values };

/** The tables' span: the twelve months to October, as the Sales charts draw. */
export const ROLLUP_YEAR = ["2025-11-01", "2026-10-30"] as const;

export type RollupKpi = { icon: string; label: string; value: string; /** Its move on September; none for a figure September has nothing like. */ delta?: string; trend?: "up" | "down"; };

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

/* ---------------------------------------------------------------- dates */

/* The ledger's first month, which every span below counts from; the last of them is October 2026. */
const LEDGER_START = [2024, 11] as const;
const LEDGER_MONTHS = 24;
const LEDGER_SPAN = ["2024-11-01", "2026-10-30"] as const;

/**
 * The dates a page's key stats, or a section of the Dashboard, can cover, October first as it opens. Each
 * is whole months of the ledger, `from` up to but not including `to`, beside as
 * many months it is measured against: the ones just before, or the same ones a
 * year earlier where the dates are a year's.
 */
export const STATS_PERIODS = [
  { id: "this-month", label: "This month", dates: "October 2026", against: "September", from: 23, to: 24, before: 22 },
  { id: "last-month", label: "Last month", dates: "September 2026", against: "August", from: 22, to: 23, before: 21 },
  { id: "3-months", label: "Last 3 months", dates: "August to October 2026", against: "May to July", from: 21, to: 24, before: 18 },
  { id: "6-months", label: "Last 6 months", dates: "May to October 2026", against: "November to April", from: 18, to: 24, before: 12 },
  { id: "this-year", label: "This year", dates: "January to October 2026", against: "the same months of 2025", from: 14, to: 24, before: 2 },
  { id: "12-months", label: "Last 12 months", dates: "November 2025 to October 2026", against: "the 12 months before", from: 12, to: 24, before: 0 },
] as const;
export type StatsPeriod = (typeof STATS_PERIODS)[number];
export type StatsPeriodId = StatsPeriod["id"];
/** The control the filter registers, which an assistant and an agent set and the server reads the dates from. */
export const STATS_PERIOD_CONTROL = "stats.dates";
/** The dates by their id; October for anything else. */
export const statsPeriod = (id: unknown): StatsPeriod => STATS_PERIODS.find((period) => period.id === id) ?? STATS_PERIODS[0];

const monthAt = (index: number) => {
  const months = LEDGER_START[0] * 12 + LEDGER_START[1] - 1 + index;
  return `${Math.floor(months / 12)}-${String((months % 12) + 1).padStart(2, "0")}`;
};
const monthsFrom = (from: number, to: number) => Array.from({ length: to - from }, (_, at) => monthAt(from + at));
const daysOf = (from: number, to: number) => [`${monthAt(from)}-01`, `${monthAt(to - 1)}-31`] as const;
/** The days a period covers, and those it is measured against, inclusive. */
const nowOf = ({ from, to }: StatsPeriod) => daysOf(from, to);
const beforeOf = ({ from, to, before }: StatsPeriod) => daysOf(before, before + to - from);
const isOneMonth = ({ from, to }: StatsPeriod) => to - from === 1;
/** What a card calls its dates: the month, or the filter's own words for more than one. */
export const periodName = (period: StatsPeriod) => (isOneMonth(period) ? period.dates.split(" ")[0] : period.label);
const lowerFirst = (words: string) => words.charAt(0).toLowerCase() + words.slice(1);

/** The months a chart by month draws: the period's own, or the twelve to October for a single month, which would be one bar. */
export const trendOf = (period: StatsPeriod): StatsPeriod => (isOneMonth(period) ? STATS_PERIODS[STATS_PERIODS.length - 1] : period);

/** The dates the Sales section's band and charts cover, in SalesFigures's shape. */
export function salesDates(period: StatsPeriod) {
  const trend = trendOf(period);
  return {
    name: periodName(period),
    against: period.against,
    now: nowOf(period),
    before: beforeOf(period),
    months: monthsFrom(trend.from, trend.to),
    prior: monthsFrom(trend.before, trend.before + trend.to - trend.from),
    over: lowerFirst(trend.label),
  };
}

/** The dates filter over each of the Dashboard's sections, by the control it registers. */
export const SECTION_DATES = { sales: "sales.dates", orders: "orders.dates", customers: "customers.dates", products: "products.dates" } as const;
export type DashboardSection = keyof typeof SECTION_DATES;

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
export function customerKpis(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]): RollupKpi[] {
  const now = customerMonth(rows, nowOf(period));
  const before = customerMonth(rows, beforeOf(period));
  return [
    kpi("group", "Active customers", now.active.toLocaleString("en-US"), change(now.active, before.active), "%"),
    kpi("pie_chart", `Top ${TOP_CUSTOMERS} share`, `${now.topShare.toFixed(1)}%`, now.topShare - before.topShare, " pts"),
    kpi("payments", "Revenue per customer", dollars(now.perCustomer), change(now.perCustomer, before.perCustomer), "%"),
    kpi("sentiment_satisfied", "Average NPS", now.nps.toFixed(1), now.nps - before.nps, " pts"),
  ];
}

/** October's largest customers by net revenue, the first `shown` of them. */
export function largestCustomers(rows: readonly Row[], shown: number, period: StatsPeriod = STATS_PERIODS[0]) {
  const days = nowOf(period);
  const totals = new Map<string, number>();
  for (const { values } of rows) if (within(values, days) && kept(values)) totals.set(String(values.customer), (totals.get(String(values.customer)) ?? 0) + num(values.netRevenue));
  return [...totals].map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue).slice(0, shown);
}

/** How many of October's finished orders were given each score, 0 to 10: what the average NPS averages. */
export function npsSpread(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]) {
  const days = nowOf(period);
  const spread = Array.from({ length: 11 }, (_, score) => ({ score: String(score), orders: 0 }));
  for (const { values } of rows) if (within(values, days) && finished(values)) spread[num(values.nps)].orders += 1;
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
export function productKpis(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]): RollupKpi[] {
  const now = productMonth(rows, nowOf(period));
  const before = productMonth(rows, beforeOf(period));
  return [
    kpi("inventory_2", "Units sold", now.units.toLocaleString("en-US"), change(now.units, before.units), "%"),
    kpi("sell", "Revenue per unit", `$${now.perUnit.toFixed(2)}`, change(now.perUnit, before.perUnit), "%"),
    kpi("assignment_return", "Return rate", `${now.returns.toFixed(1)}%`, now.returns - before.returns, " pts"),
    kpi("percent", "Average discount", `${now.discount.toFixed(1)}%`, now.discount - before.discount, " pts"),
  ];
}

/** The share of a period's finished orders (October's by default) that came back, by category, most returned first: what the return rate averages. */
export function returnsByCategory(rows: readonly Row[], period: readonly [string, string] = nowOf(STATS_PERIODS[0])) {
  const byCategory = new Map<string, { finished: number; returned: number }>();
  for (const { values } of rows) {
    if (!within(values, period) || !finished(values)) continue;
    const entry = byCategory.get(String(values.category)) ?? { finished: 0, returned: 0 };
    entry.finished += 1;
    if (values.status === "Returned") entry.returned += 1;
    byCategory.set(String(values.category), entry);
  }
  return [...byCategory].map(([category, entry]) => ({ category, ...entry, rate: ratio(entry.returned, entry.finished) * 100 })).sort((a, b) => b.rate - a.rate);
}

/** Units sold in each of the months a chart draws (trendOf), oldest first, beside the month in the same place before them, cancelled orders out. */
export function unitsByMonth(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]) {
  const { from, to, before } = trendOf(period);
  const totals = new Map<string, number>();
  for (const { values } of rows) if (kept(values)) totals.set(String(values.placedOn).slice(0, 7), (totals.get(String(values.placedOn).slice(0, 7)) ?? 0) + num(values.units));
  return Array.from({ length: to - from }, (_, at) => ({
    month: new Date(`${monthAt(from + at)}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
    units: totals.get(monthAt(from + at)) ?? 0,
    before: totals.get(monthAt(before + at)) ?? 0,
  }));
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
 * A period's online orders by the storefront they were bought on, the busiest first,
 * and all of them together against the dates before. Orders counts every one placed;
 * the money leaves cancelled orders out, as the Sales band does.
 */
export function ordersByStorefront(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]) {
  const online = rows.filter(({ values }) => values.storefront);
  const read = (list: readonly Row[]) => {
    const [revenue, orders, average, margin] = computeKpis(list, nowOf(period), beforeOf(period));
    return { orders, revenue, average, margin };
  };
  const placed = (name: string) => online.filter(({ values }) => values.storefront === name && within(values, nowOf(period))).length;
  return {
    total: read(online),
    storefronts: STOREFRONTS.map((name) => ({ name, placed: placed(name), ...read(ordersFrom(online, name)) })).sort((a, b) => b.placed - a.placed),
  };
}

/** October's largest orders by net revenue, the first `shown` of them, cancelled orders out. */
export const topOrders = <R extends Row>(rows: readonly R[], shown: number, period: StatsPeriod = STATS_PERIODS[0]): R[] =>
  rows
    .filter(({ values }) => within(values, nowOf(period)) && kept(values))
    .sort((a, b) => num(b.values.netRevenue) - num(a.values.netRevenue))
    .slice(0, shown);

/* ---------------------------------------------------------------- the pages' own figures */

/** One of the four key stats a list page opens with, over the dates its filter is set to: its value, its move on the dates before, one fact that explains it, and either the twelve months to the end of those dates or its share of a whole. */
export type PageFigure = Pick<RollupKpi, "label" | "value" | "delta" | "trend"> & {
  fact: string;
  /** The direction that is good news; unset for a figure that is only a level. */
  good?: "up" | "down";
  /** The figure in each of the twelve months to the end of the dates, oldest first. */
  months?: number[];
  /** What the figure is out of, drawn as a bar. */
  share?: { value: number; max: number };
};

/** The orders a key stat reads: those of its dates, those it is measured against, and each of the twelve months to its end. */
function spanOf<R extends Row>(rows: readonly R[], { from, to, before }: StatsPeriod) {
  const months: R[][] = Array.from({ length: LEDGER_MONTHS }, () => []);
  for (const row of rows) {
    const [y, m] = String(row.values.placedOn).split("-").map(Number);
    months[(y - LEDGER_START[0]) * 12 + m - LEDGER_START[1]]?.push(row);
  }
  return { now: months.slice(from, to).flat(), before: months.slice(before, before + to - from).flat(), year: months.slice(to - 12, to) };
}
type Span = ReturnType<typeof spanOf<Row>>;

/** The value of a column with the highest rate among these orders, such as the carrier most often late. */
function highestRate(rows: readonly Row[], column: string, part: (values: Values) => number, whole: (values: Values) => number) {
  const totals = new Map<string, { part: number; whole: number }>();
  for (const { values } of rows) {
    const entry = totals.get(String(values[column])) ?? { part: 0, whole: 0 };
    entry.part += part(values);
    entry.whole += whole(values);
    totals.set(String(values[column]), entry);
  }
  const [top] = [...totals].map(([name, entry]) => ({ name, rate: ratio(entry.part, entry.whole) * 100 })).sort((a, b) => b.rate - a.rate);
  return top ?? { name: "None", rate: 0 };
}

/** A sum of money short enough for a small card: $1.9M, $68.7K. */
const shortDollars = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 }).format(value);
const counted = (n: number, one: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : `${one}s`}`;
const total = (rows: readonly Row[], column: string) => rows.reduce((sum, { values }) => sum + (kept(values) ? num(values[column]) : 0), 0);
const owing = (rows: readonly Row[]) => rows.filter(({ values }) => kept(values) && values.payment === "Overdue");

/** A figure read the same way off its dates, the dates before, and each of twelve months. */
function measured(label: string, { now, before, year }: Span, measure: (rows: readonly Row[]) => number, write: (value: number) => string, unit: "%" | " pts", good: "up" | "down", fact: string): PageFigure {
  const [value, was] = [measure(now), measure(before)];
  const { delta, trend } = kpi("", label, "", unit === "%" ? change(value, was) : value - was, unit);
  return { label, value: write(value), delta, trend, good, fact, months: year.map(measure) };
}
const percent = (value: number) => `${value.toFixed(1)}%`;
const whole = (value: number) => value.toLocaleString("en-US");
const orderSums = (rows: readonly Row[]) => orderMonth(rows, LEDGER_SPAN);
const customerSums = (rows: readonly Row[]) => customerMonth(rows, LEDGER_SPAN);
const productSums = (rows: readonly Row[]) => productMonth(rows, LEDGER_SPAN);
const different = (rows: readonly Row[], column: string) => new Set(rows.map(({ values }) => values[column])).size;

/** What the Orders page opens with: what is still on its way, whether it arrives on time, what is owed and what fell through. */
export function orderFigures(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]): PageFigure[] {
  const span = spanOf(rows, period);
  const { now } = span;
  const { stillOpen, placed } = orderSums(now);
  const slowest = highestRate(now, "carrier", (values) => (finished(values) && values.onTime !== true ? 1 : 0), (values) => (finished(values) ? 1 : 0));
  return [
    /* Older orders have had longer to arrive, so this one has no move on the dates before. */
    { label: "Open orders", value: whole(stillOpen), fact: `${whole(now.filter(({ values }) => values.status === "Delayed").length)} running late`, share: { value: stillOpen, max: placed } },
    measured("On-time delivery", span, (list) => orderSums(list).onTime, percent, " pts", "up", `${slowest.name} is late most, ${percent(slowest.rate)}`),
    measured("Overdue payments", span, (list) => orderSums(list).overdue, shortDollars, "%", "down", `Owed on ${counted(owing(now).length, "order")}`),
    measured("Cancelled", span, (list) => orderSums(list).cancelled, percent, " pts", "down", counted(now.filter(({ values }) => !kept(values)).length, "order")),
  ];
}

/** What the Customers page opens with: how many are buying, what each is worth, who owes, and how happy they are. */
export function customerFigures(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]): PageFigure[] {
  const span = spanOf(rows, period);
  const { now } = span;
  const scores = now.filter(({ values }) => finished(values));
  const promoters = scores.filter(({ values }) => num(values.nps) >= 9).length;
  return [
    measured("Active customers", span, (list) => customerSums(list).active, whole, "%", "up", `Of ${whole(different(rows, "customer"))} customers`),
    measured("Revenue per customer", span, (list) => customerSums(list).perCustomer, shortDollars, "%", "up", `Top ${TOP_CUSTOMERS} bring ${percent(customerSums(now).topShare)}`),
    measured("Customers overdue", span, (list) => different(owing(list), "customer"), whole, "%", "down", `${shortDollars(total(owing(now), "netRevenue"))} owed`),
    measured("Average NPS", span, (list) => customerSums(list).nps, (value) => value.toFixed(1), " pts", "up", `${Math.round(ratio(promoters, scores.length) * 100)}% gave 9 or 10`),
  ];
}

/** What the Products page opens with: how much sold, what sold best, what came back, and what was kept of it. */
export function productFigures(rows: readonly Row[], period: StatsPeriod = STATS_PERIODS[0]): PageFigure[] {
  const span = spanOf(rows, period);
  const { now } = span;
  const sales = new Map<string, number>();
  for (const { values } of now) if (kept(values)) sales.set(String(values.product), (sales.get(String(values.product)) ?? 0) + num(values.netRevenue));
  const best = [...sales].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None";
  const richest = highestRate(now, "category", (values) => (kept(values) ? num(values.margin) : 0), (values) => (kept(values) ? num(values.netRevenue) : 0));
  const [returned] = returnsByCategory(now, LEDGER_SPAN);
  return [
    measured("Units sold", span, (list) => productSums(list).units, whole, "%", "up", `Across ${counted(sales.size, "product")}`),
    measured("Best seller", span, (list) => total(list.filter(({ values }) => values.product === best), "netRevenue"), shortDollars, "%", "up", best),
    measured("Return rate", span, (list) => productSums(list).returns, percent, " pts", "down", returned ? `${returned.category} most, ${percent(returned.rate)}` : "None returned"),
    measured("Margin", span, (list) => ratio(total(list, "margin"), total(list, "netRevenue")) * 100, percent, " pts", "up", `${richest.name} highest, ${percent(richest.rate)}`),
  ];
}

/** Each page's key stats, by the registry part its row of cards is. */
export const PAGE_FIGURES = { "order-page-kpis": orderFigures, "customer-page-kpis": customerFigures, "product-page-kpis": productFigures } as const;
export type PageFiguresPart = keyof typeof PAGE_FIGURES;

/** How each key stat is worked out, said where the figures are, for an assistant asked what one means. "The period" is the dates the page's filter is set to. */
export const FIGURE_ABOUT: Record<string, string> = {
  "Open orders": "Orders placed in the period that are not yet delivered, returned or cancelled, out of every order placed in it.",
  "On-time delivery": "Of the period's orders that were delivered or returned, the share that arrived by their due date.",
  "Overdue payments": "Net revenue of the period's orders whose payment is Overdue, cancelled orders left out.",
  Cancelled: "The share of the orders placed in the period that were cancelled.",
  "Active customers": "How many different customers placed at least one order in the period.",
  "Revenue per customer": "The period's net revenue, cancelled orders left out, divided by the customers who ordered in it.",
  "Customers overdue": "How many different customers have an order from the period whose payment is Overdue, cancelled orders left out.",
  "Average NPS": "The average score, 0 to 10, on the period's orders that were delivered or returned.",
  "Units sold": "Units on the period's orders, cancelled orders left out.",
  "Best seller": "The period's net revenue from the product that earned the most in it, cancelled orders left out.",
  "Return rate": "Of the period's orders that were delivered or returned, the share that came back.",
  Margin: "The period's margin as a share of its net revenue, cancelled orders left out.",
};

/** A key stat by its label, as the page shows it for these dates, with what it counts; null for a label no page has. */
export function pageFigure(label: string, every: readonly Row[], period: StatsPeriod = STATS_PERIODS[0], storefront: string | null = null) {
  const rows = ordersFrom(every, storefront);
  if (!Object.hasOwn(FIGURE_ABOUT, label)) return null;
  const figure = Object.values(PAGE_FIGURES).flatMap((figures) => figures(rows, period)).find((entry) => entry.label === label);
  return figure
    ? {
        label,
        value: figure.value,
        period: period.dates,
        ...(storefront ? { storefront: `${storefront} only` } : {}),
        ...(figure.delta ? { change: `${figure.delta} against ${period.against}` } : {}),
        fact: figure.fact,
        workedOutAs: FIGURE_ABOUT[label],
        ...(figure.months ? { twelveMonthsToTheEndOfThePeriod: figure.months.map((value) => Math.round(value * 10) / 10) } : {}),
      }
    : null;
}

/** What a part of the Dashboard reads now, for an assistant: its figures over the dates its section's filter is set to, and what its cards list; null for a part that is no part of it. */
export function dashboardText(part: string, rows: readonly Row[], periodOf: (section: DashboardSection) => StatsPeriod): string | null {
  const said = (figures: readonly { label: string; value: string; delta?: string }[], { against }: StatsPeriod) => figures.map(({ label, value, delta }) => `${label} ${value}${delta ? ` (${delta} against ${against})` : ""}`).join("; ");
  const others = (now: StatsPeriod, figures: (period: StatsPeriod) => readonly { label: string; value: string; delta?: string }[]) => `Set to its other dates, the section's filter shows: ${STATS_PERIODS.filter(({ id }) => id !== now.id).map((other) => `${other.label} (${other.dates}): ${said(figures(other), other)}`).join(". ")}.`;
  if (part === "kpis") {
    const period = periodOf("sales");
    const figures = (over: StatsPeriod) => computeKpis(rows, nowOf(over), beforeOf(over));
    return `Sales for ${period.dates}: ${said(figures(period), period)}. ${others(period, figures)}`;
  }
  if (part === "charts") {
    const period = periodOf("sales");
    const { months, prior, over } = salesDates(period);
    return chartFacts(computeCharts(rows, months, prior), over, trendOf(period).against).join(" ");
  }
  if (part === "order-kpis") {
    const period = periodOf("orders");
    const { total: online, storefronts } = ordersByStorefront(rows, period);
    const figures = (over: StatsPeriod) => Object.values(ordersByStorefront(rows, over).total);
    return `Orders by storefront for ${period.dates}, online orders only: ${said(Object.values(online), period)}. Busiest first: ${storefronts.map(({ name, orders, revenue, margin }) => `${name} ${orders.value} orders, ${revenue.value} net revenue, ${margin.value} margin`).join("; ")}. ${others(period, figures)} Top orders, largest first: ${topOrders(rows, TOP_ORDERS_SHOWN, period).map(({ values }) => `${values.orderId} ${values.customer} ${values.status} ${dollars(num(values.netRevenue))}`).join("; ")}.`;
  }
  if (part === "customer-kpis") {
    const period = periodOf("customers");
    return `Customers for ${period.dates}: ${said(customerKpis(rows, period), period)}. Largest customers: ${largestCustomers(rows, LARGEST_CUSTOMERS_SHOWN, period).map(({ name, revenue }) => `${name} ${dollars(revenue)}`).join("; ")}. ${others(period, (over) => customerKpis(rows, over))}`;
  }
  if (part === "product-kpis") {
    const period = periodOf("products");
    return `Products for ${period.dates}: ${said(productKpis(rows, period), period)}. Return rate by category: ${returnsByCategory(rows, nowOf(period)).map(({ category, rate }) => `${category} ${percent(rate)}`).join(", ")}. ${others(period, (over) => productKpis(rows, over))}`;
  }
  return null;
}
/** How many rows the Dashboard's two lists show. */
export const TOP_ORDERS_SHOWN = 8;
export const LARGEST_CUSTOMERS_SHOWN = 6;
/** How often a period's orders in each category came back. */
export const returnsIn = (rows: readonly Row[], period: StatsPeriod) => returnsByCategory(rows, nowOf(period));

/** The Dashboard section whose filter a figure's dates come from, by the figure's label. */
export const sectionOfFigure = (label: string): DashboardSection | null =>
  label in CUSTOMER_FIGURE_LABELS ? "customers" : label in PRODUCT_FIGURE_LABELS ? "products" : null;
const CUSTOMER_FIGURE_LABELS: Record<string, true> = { "Active customers": true, "Revenue per customer": true, "Average NPS": true };
const PRODUCT_FIGURE_LABELS: Record<string, true> = { "Units sold": true, "Return rate": true };

/** A page's key stats for an assistant: what the cards on screen read now, and for which dates, then what they read for each of the filter's other dates, so changing the filter and answering about it is one reply. */
export function pageFiguresText(part: PageFiguresPart, every: readonly Row[], period: StatsPeriod, storefront: string | null = null): string {
  const rows = ordersFrom(every, storefront);
  return `Key stats for ${period.dates}${storefront ? `, ${storefront} orders only` : ""}, each move against ${period.against}: ${PAGE_FIGURES[part](rows, period).map(({ label, value, delta, fact }) => `${label} ${value}${delta ? ` (${delta})` : ""}, ${fact}`).join("; ")}. Set to its other dates, the filter shows: ${STATS_PERIODS.filter(({ id }) => id !== period.id).map((other) => `${other.label} (${other.dates}): ${PAGE_FIGURES[part](rows, other).map(({ label, value, delta }) => `${label} ${value}${delta ? ` (${delta} against ${other.against})` : ""}`).join(", ")}`).join("; ")}.`;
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

