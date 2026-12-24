/**
 * The Rift demo's reports, worked out. A report's settings
 * (report-settings.ts) go in with every order, and one plain result comes out:
 * the figures over it, a chart, and a table whose totals are added up from its
 * own lines' orders, never averaged from their rates. The page draws that
 * result, the CSV is written from it, and Rift AI and an agent read the same
 * one in words (`reportText`), so no two of them can disagree.
 *
 * What each figure counts is the rest of the demo's rule: orders by the day
 * they were placed, cancelled ones out, rates over finished orders only,
 * storefront fees at the fee those sales were charged. The one difference is
 * said in a note: the Dashboard's net revenue is before refunds, and net sales
 * here is after them. Money that left the accounts is read from the money trail
 * (rift-money.ts), so profit and loss agrees with the Accounts page. Pure and
 * client-safe; give it every order, since an account's money is all of them.
 */

import type { DataTableFilter as FilterRule } from "rift-ds/components/DataTable/DataTable";
import { LEDGER_TODAY, STOREFRONTS } from "@/data/order-ledger";
import { isOneMonth, monthAt, monthsFrom, periodName, statsPeriod, type StatsPeriod } from "./periods";
import { catalogueRecord, editsOf, listedRecords, seededRecord, slugOf } from "./rift-catalogue";
import { isSpending, moneyBehind } from "./rift-money";
import { axisDollars } from "./rollups";
import { DIRECT, GROUPS, MEASURES, NONE, REPORT_FILTERS, filterLabels, isAsOfToday, leavesAll, measuresOf, reportAbout, reportName, reportSettings, type GroupId, type MeasureFormat, type MeasureId, type ReportFilter, type ReportSettings } from "./report-settings";

type Values = Record<string, unknown>;
type Row = { values: Values };
export type CellFormat = MeasureFormat | "change" | "points";

export interface ReportColumn {
  key: string;
  label: string;
  /** How its cells are written, unless a row says otherwise. */
  format: CellFormat;
}
export interface ReportRow {
  id: string;
  label: string;
  /** A line; a heading that carries its lines' subtotal; a subtotal under the lines it adds up; or the whole. */
  kind: "line" | "heading" | "subtotal" | "total";
  /** Whether it sits under a heading. */
  under?: boolean;
  values: Record<string, number | null>;
  /** How this row is written, where it is not its columns' way. */
  format?: CellFormat;
  /** What opens the orders it counts, on the Orders page. */
  filters?: FilterRule[];
}
export interface ReportFigure {
  label: string;
  value: number | null;
  format: MeasureFormat;
  /** What it was on the dates compared with, when there are any. */
  before?: number | null;
  good: "up" | "down" | "neither";
  caption?: string;
}
export interface ReportChart {
  title: string;
  kind: "bar" | "line";
  format: MeasureFormat;
  series: { key: string; label: string }[];
  data: ({ label: string } & Record<string, string | number>)[];
}
export interface ReportResult {
  settings: ReportSettings;
  title: string;
  about: string;
  /** The dates it covers, and what they are compared with. */
  covers: string;
  /** What each line is, over the column that names them. */
  first: string;
  columns: ReportColumn[];
  rows: ReportRow[];
  figures: ReportFigure[];
  chart: ReportChart | null;
  notes: string[];
  /** Whether nothing matched its settings. */
  empty: boolean;
}

const num = (value: unknown) => Number(value) || 0;
const cents = (value: number) => Math.round(value * 100) / 100;

/* ------------------------------------------------------------ adding orders up */

/** Everything any measure needs, added up over some orders. */
interface Sums {
  orders: number; units: number; gross: number; net: number; refunds: number; cost: number; fees: number; shipping: number;
  finished: number; returned: number; returnedValue: number; onTime: number; shipDays: number; shipped: number; lateDays: number; late: number;
}
const nothing = (): Sums => ({ orders: 0, units: 0, gross: 0, net: 0, refunds: 0, cost: 0, fees: 0, shipping: 0, finished: 0, returned: 0, returnedValue: 0, onTime: 0, shipDays: 0, shipped: 0, lateDays: 0, late: 0 });

const feeRates = new Map(STOREFRONTS.map((name) => [name as string, num(seededRecord(slugOf(name))?.fee) / 100]));

function count(sums: Sums, values: Values) {
  const net = num(values.netRevenue);
  const refunded = values.payment === "Refunded";
  sums.orders += 1;
  sums.units += num(values.units);
  sums.gross += num(values.grossRevenue);
  sums.net += net;
  /* A refunded order's goods go back to the supplier, so it brought nothing in and cost nothing but its postage and fee. */
  if (refunded) sums.refunds += net;
  else sums.cost += num(values.cost);
  sums.fees += net * (feeRates.get(String(values.storefront)) ?? 0);
  if (values.shippedOn) {
    sums.shipped += 1;
    sums.shipping += num(values.shippingCost);
    sums.shipDays += num(values.daysToShip);
  }
  if (values.status === "Delivered" || values.status === "Returned") {
    sums.finished += 1;
    if (values.onTime) sums.onTime += 1;
  }
  if (values.status === "Returned") {
    sums.returned += 1;
    sums.returnedValue += net;
  }
  if (num(values.daysLate) > 0) {
    sums.late += 1;
    sums.lateDays += num(values.daysLate);
  }
}

const over = (part: number, whole: number) => (whole ? part / whole : null);
const netOf = (sums: Sums) => sums.net - sums.refunds;
const READ: Readonly<Record<MeasureId, (sums: Sums) => number | null>> = {
  orders: (sums) => sums.orders,
  units: (sums) => sums.units,
  "gross-sales": (sums) => sums.gross,
  discounts: (sums) => sums.gross - sums.net,
  refunds: (sums) => sums.refunds,
  "net-sales": netOf,
  cost: (sums) => sums.cost,
  "gross-profit": (sums) => netOf(sums) - sums.cost,
  margin: (sums) => over((netOf(sums) - sums.cost) * 100, netOf(sums)),
  "average-order": (sums) => over(netOf(sums), sums.orders),
  "return-rate": (sums) => over(sums.returned * 100, sums.finished),
  returns: (sums) => sums.returned,
  "returned-value": (sums) => sums.returnedValue,
  fees: (sums) => sums.fees,
  "after-fees": (sums) => netOf(sums) - sums.fees,
  "on-time": (sums) => over(sums.onTime * 100, sums.finished),
  "days-to-ship": (sums) => over(sums.shipDays, sums.shipped),
  "days-late": (sums) => over(sums.lateDays, sums.late),
  "late-orders": (sums) => sums.late,
  shipping: (sums) => sums.shipping,
};
/** A measure over some orders; null where there is nothing to take a rate or an average of. */
const read = (id: MeasureId, sums: Sums | undefined) => {
  const value = READ[id](sums ?? nothing());
  return value === null ? null : MEASURES[id].format === "money" ? cents(value) : value;
};

/* ------------------------------------------------------------ which orders, which dates */

/** The months a report covers, by their place in the ledger, `to` left out. */
type Span = { from: number; to: number };
const spanOf = ({ from, to }: StatsPeriod): Span => ({ from, to });
/** The months it is compared with; null for none. */
function compared(settings: ReportSettings): Span | null {
  const { from, to, before } = statsPeriod(settings.dates);
  if (settings.compare === "before") return { from: before, to: before + to - from };
  return settings.compare === "year" ? { from: from - 12, to: to - 12 } : null;
}
const MONTH = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const YEARED = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const LONG = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayOf = (month: string) => new Date(`${month}-01T00:00:00Z`);
const spanWords = ({ from, to }: Span) => (to - from === 1 ? LONG.format(dayOf(monthAt(from))) : `${LONG.format(dayOf(monthAt(from)))} to ${LONG.format(dayOf(monthAt(to - 1)))}`);
/** A month as its column or line says it: the year is there once two of them could share a name. */
const monthLabel = (month: string, years = false) => (years ? YEARED : MONTH).format(dayOf(month));

const kept = (values: Values) => values.status !== "Cancelled";
/** Whether an order passes the report's filters. */
function matcher(settings: ReportSettings) {
  const passes = (field: ReportFilter, value: unknown) => leavesAll(settings[field]) || settings[field].includes(String(value));
  return (values: Values) =>
    kept(values) &&
    passes("storefront", values.storefront || DIRECT) &&
    passes("category", values.category) &&
    passes("product", values.product) &&
    passes("region", values.region) &&
    passes("segment", values.segment);
}

let rule = 0;
const filter = (column: string, operator: FilterRule["operator"], value: FilterRule["value"]): FilterRule => ({ id: `report-${(rule += 1)}`, column, operator, value });
/* The orders of some storefronts, for the Orders table, where a direct sale has none: with it among them, they are the orders of no other storefront. */
const onStorefronts = (picked: readonly string[]) =>
  !picked.includes(DIRECT) ? filter("storefront", "isAnyOf", [...picked]) : picked.length === 1 ? filter("storefront", "isEmpty", null) : filter("storefront", "isNoneOf", STOREFRONTS.filter((name) => !picked.includes(name)));
/** The Orders table's filters for the orders a report counts. */
function drill(settings: ReportSettings, span: Span | null, more: FilterRule[] = []): FilterRule[] {
  const taken = new Set(more.map(({ column }) => column));
  return [
    ...(span && !taken.has("placedOn") ? [filter("placedOn", "between", [`${monthAt(span.from)}-01`, `${monthAt(span.to - 1)}-31`])] : []),
    ...(taken.has("status") ? [] : [filter("status", "isNoneOf", ["Cancelled"])]),
    ...REPORT_FILTERS.filter((field) => !leavesAll(settings[field]) && !taken.has(field)).map((field) => (field === "storefront" ? onStorefronts(settings.storefront) : filter(field, "isAnyOf", settings[field]))),
    ...more,
  ];
}

/* ------------------------------------------------------------ grouped orders: five of the six, and every custom report */

/** What an order is grouped under, by its own value; a month by its year and month. */
const keyOf = (group: GroupId, values: Values) => (group === "month" ? String(values.placedOn).slice(0, 7) : String(values[GROUPS[group].column] || (group === "storefront" ? DIRECT : "Not set")));
const labelOf = (group: GroupId, key: string) => (group === "month" ? monthLabel(key, true) : key);
const groupFilter = (group: GroupId, key: string): FilterRule =>
  group === "month" ? filter("placedOn", "between", [`${key}-01`, `${key}-31`]) : group === "storefront" && key === DIRECT ? filter("storefront", "isEmpty", null) : filter(GROUPS[group].column, "isAnyOf", [key]);

/** The most lines a group is drawn with before the rest are added into one. */
const MOST_LINES = 25;
const MOST_UNDER = 10;

type Bucket = { now: Sums; before: Sums; under: Map<string, Bucket> };
const bucket = (): Bucket => ({ now: nothing(), before: nothing(), under: new Map() });
const add = (into: Sums, from: Sums) => {
  for (const key of Object.keys(into) as (keyof Sums)[]) into[key] += from[key];
};

/** A move from one value to another: a percentage, or for a rate the points between. */
export const moveOf = (now: number | null, before: number | null | undefined, format: MeasureFormat): number | null =>
  now === null || before === null || before === undefined ? null : format === "percent" ? now - before : before ? ((now - before) / Math.abs(before)) * 100 : null;

function grouped(rows: readonly Row[], settings: ReportSettings): Omit<ReportResult, "settings" | "title" | "about" | "covers" | "empty"> {
  const period = statsPeriod(settings.dates);
  const span = spanOf(period);
  const earlier = compared(settings);
  const fits = matcher(settings);
  const [months, monthsBefore] = [new Set(monthsFrom(span.from, span.to)), new Set(earlier ? monthsFrom(earlier.from, earlier.to) : [])];
  const measures = measuresOf(settings);
  const [lead, ...others] = measures;
  const { group, then } = settings;
  /* Months of now and before are different months, so a comparison lines them up by their place. */
  const shift = earlier ? span.from - earlier.from : 0;
  const placed = new Map(earlier ? monthsFrom(earlier.from, earlier.to).map((month, at) => [month, monthAt(earlier.from + at + shift)]) : []);
  const keyIn = (by: GroupId, values: Values, now: boolean) => {
    const key = keyOf(by, values);
    return by === "month" && !now ? placed.get(key)! : key;
  };

  const whole = bucket();
  const groups = new Map<string, Bucket>();
  const byMonth = new Map<string, Sums>();
  const trend = isOneMonth(period) ? { from: span.to - 12, to: span.to } : span;
  const trendMonths = new Set(monthsFrom(trend.from, trend.to));
  const at = (map: Map<string, Bucket>, key: string) => map.get(key) ?? (map.set(key, bucket()), map.get(key)!);
  for (const { values } of rows) {
    if (!fits(values)) continue;
    const month = String(values.placedOn).slice(0, 7);
    if (trendMonths.has(month)) {
      if (!byMonth.has(month)) byMonth.set(month, nothing());
      count(byMonth.get(month)!, values);
    }
    for (const [side, inside] of [["now", months.has(month)], ["before", monthsBefore.has(month)]] as const) {
      if (!inside) continue;
      const found = at(groups, keyIn(group, values, side === "now"));
      count(whole[side], values);
      count(found[side], values);
      if (then !== NONE) count(at(found.under, keyIn(then, values, side === "now"))[side], values);
    }
  }

  const cells = ({ now, before }: Bucket) => {
    const value = read(lead, now);
    const was = earlier ? read(lead, before) : null;
    return { [lead]: value, ...(earlier ? { before: was, change: moveOf(value, was, MEASURES[lead].format) } : {}), ...Object.fromEntries(others.map((id) => [id, read(id, now)])) };
  };
  /* Months in order; anything else by the first measure, most first, with what sold nothing now at the end. */
  const ranked = (map: Map<string, Bucket>, by: GroupId, most: number): [string, Bucket, boolean][] => {
    const list = [...map].sort(([a, one], [b, two]) => (by === "month" ? a.localeCompare(b) : (read(lead, two.now) ?? -Infinity) - (read(lead, one.now) ?? -Infinity) || a.localeCompare(b)));
    if (by === "month" || list.length <= most + 1) return list.map(([key, each]) => [key, each, true]);
    const rest = bucket();
    for (const [, each] of list.slice(most)) {
      add(rest.now, each.now);
      add(rest.before, each.before);
    }
    return [...list.slice(0, most).map(([key, each]): [string, Bucket, boolean] => [key, each, true]), [`${(list.length - most).toLocaleString("en-US")} other ${GROUPS[by].many}`, rest, false]];
  };
  const lines: ReportRow[] = ranked(groups, group, MOST_LINES).flatMap(([key, each, one]) => {
    const own = one ? [groupFilter(group, key)] : [];
    const label = one ? labelOf(group, key) : key;
    const row: ReportRow = { id: slugOf(key), label, kind: then === NONE || !one ? "line" : "heading", values: cells(each), ...(one ? { filters: drill(settings, span, own) } : {}) };
    if (then === NONE || !one) return [row];
    return [row, ...ranked(each.under, then, MOST_UNDER).map(([sub, inner, single]): ReportRow => ({ id: `${slugOf(key)}-${slugOf(sub)}`, label: single ? labelOf(then, sub) : sub, kind: "line", under: true, values: cells(inner), ...(single ? { filters: drill(settings, span, [...own, groupFilter(then, sub)]) } : {}) }))];
  });
  const words = MEASURES[lead];
  const total: ReportRow = { id: "total", label: "Total", kind: "total", values: cells(whole), filters: drill(settings, span) };
  const top = ranked(groups, group, MOST_CHARTED).filter(([, , one]) => one);

  return {
    first: then === NONE ? GROUPS[group].label : `${GROUPS[group].label} and ${GROUPS[then].label.toLowerCase()}`,
    columns: [
      { key: lead, label: words.label, format: words.format },
      ...(earlier ? ([{ key: "before", label: settings.compare === "year" ? "Year before" : "Before", format: words.format }, { key: "change", label: "Change", format: words.format === "percent" ? "points" : "change" }] as ReportColumn[]) : []),
      ...others.map((id): ReportColumn => ({ key: id, label: MEASURES[id].label, format: MEASURES[id].format })),
    ],
    rows: whole.now.orders || whole.before.orders ? [...lines, total] : [],
    figures: measures.map((id) => ({ label: MEASURES[id].label, value: read(id, whole.now), format: MEASURES[id].format, good: MEASURES[id].good, ...(earlier ? { before: read(id, whole.before) } : {}) })),
    chart: !whole.now.orders
      ? null
      : group === "month" || top.length < 2
        ? { title: `${words.label} by month, ${spanWords(trend)}`, kind: words.format === "money" || words.format === "count" ? "bar" : "line", format: words.format, series: [{ key: "now", label: words.label }], data: monthsFrom(trend.from, trend.to).map((month) => ({ label: monthLabel(month), now: read(lead, byMonth.get(month)) ?? 0 })) }
        : { title: `${words.label} by ${GROUPS[group].label.toLowerCase()}${groups.size > MOST_CHARTED ? `, the first ${MOST_CHARTED}` : ""}`, kind: "bar", format: words.format, series: [{ key: "now", label: periodName(period) }, ...(earlier ? [{ key: "before", label: settings.compare === "year" ? "The year before" : "The dates before" }] : [])], data: top.map(([key, each]) => ({ label: labelOf(group, key), now: read(lead, each.now) ?? 0, ...(earlier ? { before: read(lead, each.before) ?? 0 } : {}) })) },
    notes: [
      ...(measures.some((id) => AFTER_REFUNDS.includes(id)) ? [NET_NOTE] : []),
      ...(measures.some((id) => id === "return-rate" || id === "on-time") ? ["Rates count finished orders only: one still on its way has had no chance to be late or come back."] : []),
      ...(measures.some((id) => id === "fees" || id === "after-fees") ? ["Fees are at the rate each storefront has charged so far. A refund does not bring a fee back."] : []),
    ],
  };
}
/** The most groups a chart draws beside each other. */
const MOST_CHARTED = 8;
const AFTER_REFUNDS: readonly MeasureId[] = ["net-sales", "gross-profit", "margin", "average-order", "after-fees"];
const NET_NOTE = "Net sales is after refunds. Net revenue on the Dashboard and in the Orders table is before them, so it reads higher.";

/* ------------------------------------------------------------ profit and loss */

/* What an account pays for that the statement already counts from the orders themselves, or that comes after profit. */
const COUNTED_ELSEWHERE = ["Stock", "Shipping", "Refund", "Taxes"];
/* The lines that say what a sale comes to; every other line takes something off it. */
const EARNED = ["gross", "net", "profit", "left"];

function profitAndLoss(rows: readonly Row[], settings: ReportSettings): Omit<ReportResult, "settings" | "title" | "about" | "covers" | "empty"> {
  const period = statsPeriod(settings.dates);
  const span = spanOf(period);
  const earlier = compared(settings);
  const fits = matcher(settings);
  const filtered = filterLabels(settings).length > 0;
  const byMonth = new Map<string, Sums>();
  for (const { values } of rows) {
    if (!fits(values)) continue;
    const month = String(values.placedOn).slice(0, 7);
    if (!byMonth.has(month)) byMonth.set(month, nothing());
    count(byMonth.get(month)!, values);
  }
  /* What was spent from the accounts the business has connected, by category and month. */
  const spent = new Map<string, Map<string, number>>();
  if (!filtered) {
    const connected = new Set(listedRecords("accounts", editsOf(rows)).map(({ values }) => String(values.name)));
    for (const one of moneyBehind(rows).movements) {
      if (!isSpending(one) || COUNTED_ELSEWHERE.includes(one.category) || !connected.has(one.account)) continue;
      const months = spent.get(one.category) ?? new Map<string, number>();
      const month = one.date.slice(0, 7);
      months.set(month, (months.get(month) ?? 0) - one.amount);
      spent.set(one.category, months);
    }
  }

  const sumsOver = (months: readonly string[]) => {
    const sums = nothing();
    for (const month of months) if (byMonth.has(month)) add(sums, byMonth.get(month)!);
    return sums;
  };
  const spentOver = (category: string, months: readonly string[]) => months.reduce((sum, month) => sum + (spent.get(category)?.get(month) ?? 0), 0);
  /* Every line over some months, to the cent, so a column adds up as it is read. */
  const statement = (months: readonly string[]) => {
    const sums = sumsOver(months);
    const costs = Object.fromEntries([...spent.keys()].map((category) => [category, cents(spentOver(category, months))]));
    const operating = cents(Object.values(costs).reduce((sum, amount) => sum + amount, 0));
    const [gross, discounts, refunds, cost, fees, shipping] = [sums.gross, sums.gross - sums.net, sums.refunds, sums.cost, sums.fees, sums.shipping].map(cents);
    const net = cents(gross - discounts - refunds);
    const profit = cents(net - cost);
    return { gross, discounts: -discounts, refunds: -refunds, net, cost: -cost, profit, fees: -fees, shipping: -shipping, ...Object.fromEntries(Object.entries(costs).map(([category, amount]) => [`spent-${category}`, -amount])), operating: -operating, left: cents(profit - fees - shipping - operating) } as Record<string, number>;
  };

  const months = monthsFrom(span.from, span.to);
  const wide = !earlier && months.length > 1;
  const now = statement(months);
  const before = earlier ? statement(monthsFrom(earlier.from, earlier.to)) : null;
  const monthly = new Map(months.map((month) => [month, statement([month])]));
  const values = (key: string) => ({
    ...(wide ? Object.fromEntries(months.map((month) => [month, monthly.get(month)![key]])) : {}),
    now: now[key],
    /* A cost is written below nothing, and grew when there was more of it. */
    ...(before ? { before: before[key], change: EARNED.includes(key) ? moveOf(now[key], before[key], "money") : moveOf(-now[key], -before[key], "money") } : {}),
    share: over(now[key] * 100, now.net),
  });
  const line = (id: string, label: string, extra: Partial<ReportRow> = {}): ReportRow => ({ id, label, kind: "line", values: values(id), ...extra });
  const categories = [...spent.keys()].filter((category) => now[`spent-${category}`] || before?.[`spent-${category}`]).sort((a, b) => now[`spent-${a}`] - now[`spent-${b}`]);
  const last = filtered ? "Left after fees and shipping" : "Net profit";
  const orders = drill(settings, span);
  const trend = isOneMonth(period) ? { from: span.to - 12, to: span.to } : span;
  const trendMonths = monthsFrom(trend.from, trend.to);
  const has = now.gross > 0 || Boolean(before?.gross);

  return {
    first: "Line",
    columns: [
      ...(wide ? months.map((month): ReportColumn => ({ key: month, label: monthLabel(month), format: "money" })) : []),
      { key: "now", label: wide ? "Total" : periodName(period), format: "money" },
      ...(before ? ([{ key: "before", label: settings.compare === "year" ? "Year before" : "Before", format: "money" }, { key: "change", label: "Change", format: "change" }] as ReportColumn[]) : []),
      { key: "share", label: "% of net sales", format: "percent" },
    ],
    rows: !has
      ? []
      : [
          line("gross", "Gross sales", { filters: orders }),
          line("discounts", "Discounts", { filters: drill(settings, span, [filter("discountPct", "gt", 0)]) }),
          line("refunds", "Refunds", { filters: drill(settings, span, [filter("payment", "isAnyOf", ["Refunded"])]) }),
          line("net", "Net sales", { kind: "subtotal", filters: orders }),
          line("cost", "Cost of goods", { filters: drill(settings, span, [filter("payment", "isNoneOf", ["Refunded"])]) }),
          line("profit", "Gross profit", { kind: "subtotal" }),
          line("fees", "Storefront fees", leavesAll(settings.storefront) ? { filters: drill(settings, span, [filter("storefront", "isNotEmpty", null)]) } : {}),
          line("shipping", "Shipping"),
          ...(filtered ? [] : [...categories.map((category) => line(`spent-${category}`, category)), line("operating", "Operating expenses", { kind: "subtotal" })]),
          line("left", last, { kind: "total" }),
        ],
    figures: [
      { label: "Net sales", value: now.net, format: "money", good: "up", ...(before ? { before: before.net } : {}) },
      { label: "Gross profit", value: now.profit, format: "money", good: "up", ...(before ? { before: before.profit } : {}) },
      { label: last, value: now.left, format: "money", good: "up", ...(before ? { before: before.left } : {}) },
      { label: filtered ? "Left, of net sales" : "Net margin", value: over(now.left * 100, now.net), format: "percent", good: "up", ...(before ? { before: over(before.left * 100, before.net) } : {}) },
    ],
    chart: has ? { title: `Net sales and ${last.charAt(0).toLowerCase()}${last.slice(1)} by month, ${spanWords(trend)}`, kind: "bar", format: "money", series: [{ key: "net", label: "Net sales" }, { key: "left", label: last }], data: trendMonths.map((month) => { const each = statement([month]); return { label: monthLabel(month), net: each.net, left: each.left }; }) } : null,
    notes: [
      NET_NOTE,
      filtered ? "Rent, payroll and other running costs belong to the whole business, so a filtered statement stops at what is left after fees and shipping." : "Operating expenses are what left the connected accounts in those months. Income tax and dividends come after profit, so neither is here.",
    ],
  };
}

/* ------------------------------------------------------------ receivables aging */

const MS_PER_DAY = 86_400_000;
const daysBetween = (from: unknown, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${String(from)}T00:00:00Z`)) / MS_PER_DAY);
const LATE = [
  { key: "current", label: "Not due yet", most: 0 },
  { key: "to-30", label: "1 to 30 days", most: 30 },
  { key: "to-60", label: "31 to 60", most: 60 },
  { key: "to-90", label: "61 to 90", most: 90 },
  { key: "over-90", label: "Over 90", most: Infinity },
] as const;
/** What an order still to be paid says of its payment. */
export const UNPAID = ["Pending", "Overdue", "Failed"];

/** The days a customer has to pay, from their terms. */
export const termDays = (terms: unknown) => Number(/^Net (\d+)$/.exec(String(terms))?.[1] ?? 0);

function receivables(rows: readonly Row[], settings: ReportSettings): Omit<ReportResult, "settings" | "title" | "about" | "covers" | "empty"> {
  const fits = matcher(settings);
  const edits = editsOf(rows);
  const terms = new Map<string, number>();
  const by = new Map<string, Record<string, number>>();
  const whole: Record<string, number> = { owed: 0 };
  let orders = 0;
  for (const { values } of rows) {
    if (!UNPAID.includes(String(values.payment)) || !fits(values)) continue;
    const customer = String(values.customer);
    if (!terms.has(customer)) terms.set(customer, termDays(catalogueRecord(slugOf(customer), edits)?.terms));
    /* Late once its terms have run out from the day it was placed; one already marked overdue is late whatever they say. */
    const late = Math.max(daysBetween(values.placedOn, LEDGER_TODAY) - terms.get(customer)!, values.payment === "Overdue" ? 1 : -Infinity);
    const { key } = LATE.find(({ most }) => late <= most)!;
    const line = by.get(customer) ?? {};
    const amount = num(values.netRevenue);
    for (const sums of [line, whole]) {
      sums[key] = (sums[key] ?? 0) + amount;
      sums.owed = (sums.owed ?? 0) + amount;
    }
    by.set(customer, line);
    orders += 1;
  }
  const owedBy = (line: Record<string, number>) => ({ ...Object.fromEntries(LATE.map(({ key }) => [key, cents(line[key] ?? 0)])), owed: cents(line.owed ?? 0) });
  const unpaid = filter("payment", "isAnyOf", UNPAID);
  const ranked = [...by].sort(([a, one], [b, two]) => two.owed - one.owed || a.localeCompare(b));
  const shown = ranked.length <= MOST_LINES + 1 ? ranked : ranked.slice(0, MOST_LINES);
  const rest = ranked.slice(shown.length).reduce<Record<string, number>>((sums, [, line]) => {
    for (const [key, amount] of Object.entries(line)) sums[key] = (sums[key] ?? 0) + amount;
    return sums;
  }, {});
  const late = whole.owed - (whole.current ?? 0);
  return {
    first: "Customer",
    columns: [...LATE.map(({ key, label }): ReportColumn => ({ key, label, format: "money" })), { key: "owed", label: "Owed", format: "money" }],
    rows: !orders
      ? []
      : [
          ...shown.map(([customer, line]): ReportRow => ({ id: slugOf(customer), label: customer, kind: "line", values: owedBy(line), filters: drill(settings, null, [unpaid, groupFilter("customer", customer)]) })),
          ...(ranked.length > shown.length ? [{ id: "others", label: `${(ranked.length - shown.length).toLocaleString("en-US")} other customers`, kind: "line" as const, values: owedBy(rest) }] : []),
          { id: "total", label: "Total", kind: "total", values: owedBy(whole), filters: drill(settings, null, [unpaid]) },
          { id: "share", label: "Share of the total", kind: "total", format: "percent", values: Object.fromEntries([...LATE.map(({ key }) => key), "owed"].map((key) => [key, over((whole[key] ?? 0) * 100, whole.owed)])) },
        ],
    figures: [
      { label: "Owed", value: cents(whole.owed), format: "money", good: "neither", caption: `On ${orders.toLocaleString("en-US")} orders` },
      { label: "Past due", value: cents(late), format: "money", good: "down", caption: `${Math.round((over(late, whole.owed) ?? 0) * 100)}% of what is owed` },
      { label: "Over 90 days late", value: cents(whole["over-90"] ?? 0), format: "money", good: "down", caption: `${Math.round((over(whole["over-90"] ?? 0, whole.owed) ?? 0) * 100)}% of what is owed` },
      { label: "Customers who owe", value: by.size, format: "count", good: "neither", caption: "With an unpaid order" },
    ],
    chart: orders ? { title: "What is owed, by how late it is", kind: "bar", format: "money", series: [{ key: "now", label: "Owed" }], data: LATE.map(({ key, label }) => ({ label: label.replace(/ (yet|days)$/, ""), now: cents(whole[key] ?? 0) })) } : null,
    notes: ["An order is due once its customer's payment terms have run out from the day it was placed. Pending, overdue and failed payments all count as owed."],
  };
}

/* ------------------------------------------------------------ one report */

const worked = new WeakMap<readonly Row[], Map<string, ReportResult>>();

/** A report worked out from every order as the visit's edits leave them, once for each set of rows. */
export function runReport(rows: readonly Row[], given: Values | ReportSettings): ReportResult {
  const settings = reportSettings(given as Values);
  const key = JSON.stringify(settings);
  const known = worked.get(rows) ?? new Map<string, ReportResult>();
  worked.set(rows, known);
  const found = known.get(key);
  if (found) return found;
  const body = settings.report === "profit-and-loss" ? profitAndLoss(rows, settings) : settings.report === "receivables-aging" ? receivables(rows, settings) : grouped(rows, settings);
  const earlier = compared(settings);
  const result: ReportResult = {
    settings,
    title: reportName(settings),
    about: reportAbout(settings),
    covers: isAsOfToday(settings.report) ? `As of ${asDate(LEDGER_TODAY)}` : `${spanWords(spanOf(statsPeriod(settings.dates)))}${earlier ? `, against ${spanWords(earlier)}` : ""}`,
    ...body,
    ...(settings.chart === "hidden" ? { chart: null } : {}),
    empty: body.rows.length === 0,
  };
  known.set(key, result);
  return result;
}
const asDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

/* ------------------------------------------------------------ in words */

const MINUS = "−";
/** A cell as it is read: money to the dollar, a rate to one decimal, a move with its sign; a dash where there is nothing to say. */
export function cellText(value: number | null | undefined, format: CellFormat): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "–";
  const digits = format === "money" || format === "count" ? 0 : 1;
  const size = Math.abs(value).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const zero = Number(size.replace(/,/g, "")) === 0;
  const sign = value < 0 && !zero ? MINUS : (format === "change" || format === "points") && !zero ? "+" : "";
  return `${sign}${format === "money" ? "$" : ""}${size}${format === "percent" || format === "change" ? "%" : format === "points" ? " pts" : ""}`;
}

/* From here a sum is written short on a card, as the other pages' key stats are; the table under it has it to the dollar. */
const SHORT_FROM = 10_000;
/** A figure as its card writes it: $159.2M, so four stand in a row. */
export const figureText = ({ value, format }: Pick<ReportFigure, "value" | "format">) => (format === "money" && value !== null && Math.abs(value) >= SHORT_FROM ? axisDollars(value).replace("-", MINUS) : cellText(value, format));

/** A figure's move on the dates it is compared with, in words. */
export const figureMove = ({ value, before, format }: ReportFigure) => {
  const move = before === undefined ? null : moveOf(value, before, format);
  return move === null ? null : { text: cellText(move, format === "percent" ? "points" : "change"), up: move >= 0 };
};

/** The Dashboard's Reports section: the profit and loss statement over its dates, and what customers owe today by how late it is. */
export function reportSummary(rows: readonly Row[], period: StatsPeriod) {
  return {
    profit: runReport(rows, reportSettings({ report: "profit-and-loss", dates: period.id, compare: "before" })),
    owed: runReport(rows, reportSettings({ report: "receivables-aging" })),
  };
}

/** That section in words, for whoever asks. */
export function reportSummaryText(rows: readonly Row[], period: StatsPeriod): string {
  const { profit, owed } = reportSummary(rows, period);
  const said = ({ figures }: ReportResult) => figures.map((figure) => { const move = figureMove(figure); return `${figure.label} ${cellText(figure.value, figure.format)}${move ? ` (${move.text} against ${period.against})` : ""}`; }).join("; ");
  const late = owed.chart?.data.map(({ label, now }) => `${label} ${cellText(Number(now), "money")}`).join(", ");
  return `Profit and loss for ${period.dates}: ${said(profit)}. Owed by customers today: ${said({ ...owed, figures: owed.figures })}. By how late it is: ${late ?? "nothing is owed"}.`;
}

/** The most lines a model is handed: enough for every seeded report, and the total always. */
const LINES_READ = 60;

/** A report in words for whoever asks: Rift AI, an agent, and the page's reading of itself. */
export function reportText(result: ReportResult, lines = LINES_READ): string {
  const { title, covers, about, columns, rows, figures, notes, first, empty } = result;
  if (empty) return `${title}. ${covers}. No orders match these settings, so there is nothing in it.`;
  const read = rows.length > lines ? [...rows.slice(0, lines - 1), rows[rows.length - 1]] : rows;
  return [
    `${title}: ${about} ${covers}.`,
    `Figures: ${figures.map((figure) => { const move = figureMove(figure); return `${figure.label} ${cellText(figure.value, figure.format)}${move ? ` (${move.text})` : ""}${figure.caption ? `, ${figure.caption.charAt(0).toLowerCase()}${figure.caption.slice(1)}` : ""}`; }).join("; ")}.`,
    [first, ...columns.map(({ label }) => label)].join(" | "),
    ...read.map((row) => [`${row.under ? "- " : ""}${row.label}`, ...columns.map(({ key, format }) => cellText(row.values[key], row.format ?? format))].join(" | ")),
    ...(read.length < rows.length ? [`${rows.length - read.length} lines are left out here; the page shows them all.`] : []),
    ...notes.map((note) => `Note: ${note}`),
  ].join("\n");
}

/** One CSV field, quoted when it has to be, and never one a spreadsheet would run as a formula. */
const field = (value: string | number | null | undefined) => {
  const text = value === null || value === undefined ? "" : typeof value === "number" ? String(Math.round(value * 100) / 100) : /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** A report's table as a CSV file: its numbers as numbers, so a spreadsheet can add them up again. */
export function reportCsv({ title, covers, first, columns, rows, notes }: ReportResult): string {
  return [
    [title],
    [covers],
    [],
    [first, ...columns.map(({ label, format }) => (format === "money" ? `${label} (USD)` : (format === "change" || format === "percent") && !label.includes("%") ? `${label} (%)` : format === "points" ? `${label} (points)` : label))],
    ...rows.map((row) => [`${row.under ? "  " : ""}${row.label}`, ...columns.map(({ key }) => row.values[key])]),
    [],
    ...notes.map((note) => [note]),
  ]
    .map((line) => line.map(field).join(","))
    .join("\r\n");
}
