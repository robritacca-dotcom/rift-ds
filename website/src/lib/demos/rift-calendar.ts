/**
 * The Rift demo's calendar: what the business has coming, a day at a time, in
 * three layers. Deliveries are the orders by the day they were promised, and
 * how many ran late. Money is what storefronts pay out, the costs that fall on
 * a set day (rent, payroll, taxes and the like) and what customers owe under
 * their terms. Plans are what a person puts there (rift-plans.ts).
 *
 * Everything up to the ledger's today happened. Past it, a delivery and a
 * customer's payment are dates the orders already carry; a payout and a cost
 * are worked out from how each storefront pays out and what each bill last
 * came to, and say they are expected. Read through a visit's edits, so a
 * refund, new terms or a new payout day moves it. Pure, client-safe and worked
 * out once for each set of rows.
 */

import { LEDGER_TODAY } from "@/data/order-ledger";
import { ACCOUNT_SEEDS, fixedCosts } from "./rift-accounts";
import { catalogueRecord, editsOf, fieldText, listedRecords, slugOf } from "./rift-catalogue";
import { moneyBehind, payoutDay } from "./rift-money";
import { beforeOf, isOneMonth, monthsFrom, nowOf, STATS_PERIODS, type StatsPeriod } from "./periods";
import { CALENDAR_END, dayAfter } from "./rift-plans";
import { UNPAID, termDays } from "./rift-reports";

type Row = { id?: string; values: Record<string, unknown> };

export const CALENDAR_LAYERS = [
  { id: "deliveries", label: "Deliveries", color: "cobalt" },
  { id: "money", label: "Money", color: "mint" },
  { id: "plans", label: "Plans", color: "violet" },
] as const;
export type CalendarLayer = (typeof CALENDAR_LAYERS)[number]["id"];
export const isCalendarLayer = (id: unknown): id is CalendarLayer => CALENDAR_LAYERS.some((layer) => layer.id === id);

/** The orders promised for a day, cancelled ones left out. */
export interface DeliveriesDue {
  due: number;
  /** Delivered after the day, or still out once it has passed. */
  late: number;
  /** Not delivered yet. */
  open: number;
  value: number;
}
/** Money on a day: what each came from or goes to, the most first. */
export interface MoneyDue {
  amount: number;
  /** Worked out ahead rather than read from the accounts. */
  expected: boolean;
  each: { name: string; amount: number }[];
}
export interface CalendarDay {
  date: string;
  deliveries?: DeliveriesDue;
  /** What the storefronts pay in. */
  payouts?: MoneyDue;
  /** What goes out on a set day. */
  costs: { name: string; category: string; amount: number; expected: boolean }[];
  /** What customers have still to pay, on the day their terms run out. */
  owed?: MoneyDue & { payments: number; /** The orders they are for, by id. */ orders: string[] };
}
export interface CalendarPlan {
  id: string;
  name: string;
  kind: string;
  about: string;
  date: string;
  days: number;
}

const MS_PER_DAY = 86_400_000;
const dayOf = (date: string) => Math.round(Date.parse(`${date}T00:00:00Z`) / MS_PER_DAY);
const dateOf = (day: number) => new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
const num = (value: unknown) => Number(value) || 0;
const cents = (value: number) => Math.round(value * 100) / 100;
/* How far back a storefront's usual day is averaged over: eight weeks. */
const USUAL_DAYS = 56;
/* The one set cost the savings account pays, on the 15th of each quarter's first month. */
const QUARTERLY_TAX = "Income tax, quarterly";

function build(rows: readonly Row[]): Map<string, CalendarDay> {
  const edits = editsOf(rows);
  const days = new Map<string, CalendarDay>();
  const on = (date: string) => {
    let day = days.get(date);
    if (!day) days.set(date, (day = { date, costs: [] }));
    return day;
  };
  const pay = (line: MoneyDue, name: string, amount: number) => {
    line.amount += amount;
    const from = line.each.find((entry) => entry.name === name);
    if (from) from.amount += amount;
    else line.each.push({ name, amount });
  };
  const payOut = (date: string, name: string, amount: number, expected: boolean) => pay((on(date).payouts ??= { amount: 0, expected, each: [] }), name, amount);

  /* ---- the orders: when each was promised, and when what is unpaid falls due */
  const terms = new Map<string, number>();
  for (const { values } of rows) {
    if (values.status !== "Cancelled") {
      const promised = String(values.promisedOn);
      const line = (on(promised).deliveries ??= { due: 0, late: 0, open: 0, value: 0 });
      const delivered = values.deliveredOn ? String(values.deliveredOn) : null;
      line.due += 1;
      line.value += num(values.netRevenue);
      if (!delivered) line.open += 1;
      if (delivered ? delivered > promised : promised < LEDGER_TODAY) line.late += 1;
    }
    if (values.status !== "Cancelled" && UNPAID.includes(String(values.payment))) {
      const customer = String(values.customer);
      if (!terms.has(customer)) terms.set(customer, termDays(catalogueRecord(slugOf(customer), edits)?.terms));
      const line = (on(dayAfter(String(values.placedOn), terms.get(customer)!)).owed ??= { amount: 0, expected: false, each: [], payments: 0, orders: [] });
      pay(line, customer, num(values.netRevenue));
      line.payments += 1;
      line.orders.push(String(values.orderId));
    }
  }

  /* ---- what has already been paid, and the payouts on their way */
  const { movements } = moneyBehind(rows);
  const TODAY = dayOf(LEDGER_TODAY);
  const fixed = ACCOUNT_SEEDS.flatMap((seed) => (catalogueRecord(slugOf(seed.name), edits)?.listed ? fixedCosts(seed.use).map((cost) => ({ ...cost, account: seed.name })) : []));
  const onADay = new Set([...fixed.map(({ to }) => to), QUARTERLY_TAX]);
  const last = new Map<string, { category: string; amount: number }>();
  const usual = new Map<string, number>();
  for (const { date, name, category, amount, status, storefront } of movements) {
    if (category === "Payout" && storefront) {
      payOut(date, storefront, amount, status !== "Done");
      if (status === "Done" && dayOf(date) > TODAY - USUAL_DAYS) usual.set(storefront, (usual.get(storefront) ?? 0) + amount / USUAL_DAYS);
    } else if (onADay.has(name) && status === "Done") {
      on(date).costs.push({ name, category, amount: -amount, expected: false });
      /* Newest first, so the first one met is what it last came to. */
      if (!last.has(name)) last.set(name, { category, amount: -amount });
    }
  }

  /* ---- ahead: what each storefront will have collected by each payout, and the bills on their day */
  const END = dayOf(CALENDAR_END);
  for (const { values } of listedRecords("storefronts", edits)) {
    const each = usual.get(String(values.name)) ?? 0;
    if (values.status !== "Open" || each <= 0) continue;
    for (let day = TODAY + 1; day <= END; day += 1) {
      const due = payoutDay(values.payout, day);
      if (due <= END) payOut(dateOf(due), String(values.name), each, true);
    }
  }
  for (let day = TODAY + 1; day <= END; day += 1) {
    const date = new Date(day * MS_PER_DAY);
    const [month, dom] = [date.getUTCMonth(), date.getUTCDate()];
    for (const { to, category, day: set } of fixed) if (set === dom && last.has(to)) on(dateOf(day)).costs.push({ name: to, category, amount: last.get(to)!.amount, expected: true });
    if (dom === 15 && month % 3 === 0 && last.has(QUARTERLY_TAX)) on(dateOf(day)).costs.push({ name: QUARTERLY_TAX, ...last.get(QUARTERLY_TAX)!, expected: true });
  }

  for (const { payouts, owed, deliveries } of days.values()) {
    if (deliveries) deliveries.value = cents(deliveries.value);
    for (const line of [payouts, owed]) {
      if (!line) continue;
      line.amount = cents(line.amount);
      line.each = line.each.map(({ name, amount }) => ({ name, amount: cents(amount) })).sort((a, b) => b.amount - a.amount);
    }
  }
  return days;
}

const calendars = new WeakMap<readonly unknown[], Map<string, CalendarDay>>();

/** Every day with something on it, by date. Every order, never some of them. */
export function calendarOf(rows: readonly Row[]): Map<string, CalendarDay> {
  let days = calendars.get(rows);
  if (!days) calendars.set(rows, (days = build(rows)));
  return days;
}

/** The plans on the calendar now, the soonest first. */
export const plansOn = (rows: readonly unknown[]): CalendarPlan[] =>
  listedRecords("plans", editsOf(rows))
    .map(({ id, values }) => ({ id, name: String(values.name), kind: String(values.kind), about: String(values.about), date: String(values.date), days: num(values.days) || 1 }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));

/** Whether any day of a plan falls in some dates. */
const running = ({ date, days }: CalendarPlan, from: string, to: string) => date <= to && dayAfter(date, days - 1) >= from;

export interface CalendarSpan {
  days: CalendarDay[];
  plans: CalendarPlan[];
  due: number;
  late: number;
  open: number;
  payouts: number;
  costs: number;
  owed: number;
}
/** What some dates hold, both ends in, and what they add up to. */
export function calendarBetween(rows: readonly Row[], from: string, to: string): CalendarSpan {
  const all = calendarOf(rows);
  const days: CalendarDay[] = [];
  for (let day = from; day <= to; day = dayAfter(day, 1)) {
    const found = all.get(day);
    if (found) days.push(found);
  }
  const sum = (of: (day: CalendarDay) => number) => cents(days.reduce((total, day) => total + of(day), 0));
  return {
    days,
    plans: plansOn(rows).filter((plan) => running(plan, from, to)),
    due: sum(({ deliveries }) => deliveries?.due ?? 0),
    late: sum(({ deliveries }) => deliveries?.late ?? 0),
    open: sum(({ deliveries }) => deliveries?.open ?? 0),
    payouts: sum(({ payouts }) => payouts?.amount ?? 0),
    costs: sum(({ costs }) => costs.reduce((total, { amount }) => total + amount, 0)),
    owed: sum(({ owed }) => owed?.amount ?? 0),
  };
}

/* ------------------------------------------------------------ in words */

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value: unknown): value is string => typeof value === "string" && DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
/** The most days read out one at a time; a longer span says so and gives its totals. */
export const MOST_DAYS = 45;
/** The first day the calendar has anything on. */
const FIRST_DAY = "2024-11-01";
const NAMED = 4;

export const wholeDollars = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
/** A few of a list, then how many more there are. */
export const someNamed = (each: MoneyDue["each"], most = NAMED) => `${each.slice(0, most).map(({ name, amount }) => `${name} ${wholeDollars(amount)}`).join(", ")}${each.length > most ? ` and ${each.length - most} more` : ""}`;
const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

function dayText({ date, deliveries, payouts, costs, owed }: CalendarDay): string {
  const said = [
    deliveries && `${deliveries.due} deliveries due worth ${wholeDollars(deliveries.value)}, ${deliveries.open} still open, ${deliveries.late} late`,
    payouts && `payouts in ${wholeDollars(payouts.amount)}${payouts.expected ? " expected" : ""} (${someNamed(payouts.each)})`,
    ...costs.map(({ name, category, amount, expected }) => `${category.toLowerCase()} out ${wholeDollars(amount)}${expected ? " expected" : ""} to ${name}`),
    owed && `${owed.payments} customer ${owed.payments === 1 ? "payment" : "payments"} due and unpaid, ${wholeDollars(owed.amount)} (${someNamed(owed.each)})`,
  ].filter(Boolean);
  return `- ${weekdayOf(date)} ${date}: ${said.join("; ")}`;
}

/** The dates asked for, or why they can't be read. One date alone is that day. */
export function calendarDates(input: { from?: unknown; to?: unknown }): { from: string; to: string } | { problem: string } {
  const from = input.from ?? input.to ?? LEDGER_TODAY;
  const to = input.to ?? from;
  if (!isDate(from) || !isDate(to)) return { problem: "Give from and to as dates, YYYY-MM-DD." };
  if (from > to) return { problem: "from is after to." };
  if (from > CALENDAR_END || to < FIRST_DAY) return { problem: `The calendar runs from ${FIRST_DAY} to ${CALENDAR_END}.` };
  return { from: from < FIRST_DAY ? FIRST_DAY : from, to: to > CALENDAR_END ? CALENDAR_END : to };
}

/** What some dates hold, for Rift AI and an agent: the totals, the plans, then each day. */
export function calendarText(rows: readonly Row[], from: string, to: string, each = true): string {
  const { days, plans, due, late, open, payouts, costs, owed } = calendarBetween(rows, from, to);
  return [
    `The calendar for ${from === to ? `${weekdayOf(from)} ${from}` : `${from} to ${to}`} (today is ${weekdayOf(LEDGER_TODAY)} ${LEDGER_TODAY}). In all: ${due} deliveries due, ${open} still open, ${late} late; ${wholeDollars(payouts)} in payouts in; ${wholeDollars(costs)} in set costs out (rent, payroll, taxes, insurance, utilities; not stock, postage or cards); ${wholeDollars(owed)} due from customers and unpaid.`,
    `Payouts and costs after today are expected, worked out from how each storefront pays out and what each bill last came to.`,
    plans.length ? `Plans: ${plans.map((plan) => `${plan.name} (${fieldText("plans", "kind", plan.kind)}, ${plan.date}${plan.days > 1 ? ` for ${plan.days} days` : ""})`).join("; ")}.` : "No plans on these dates.",
    ...(!each ? [] : days.length > MOST_DAYS ? [`Ask for ${MOST_DAYS} days or fewer to have each day.`] : days.map(dayText)),
  ].join("\n");
}

/* ------------------------------------------------------------ the Dashboard's section */

const monthName = (month: string) => new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
/** How many days ahead the Dashboard's section looks. */
export const COMING_DAYS = 7;
const share = (late: number, due: number) => (due ? (late / due) * 100 : 0);

/** The Dashboard's Calendar section: deliveries due and late over its dates, by month, and what the next week holds. */
export function calendarSummary(rows: readonly Row[], period: StatsPeriod) {
  const [from, to] = nowOf(period);
  const [was, until] = beforeOf(period);
  /* A delivery still to come has had no chance to be late. */
  const now = calendarBetween(rows, from, to > LEDGER_TODAY ? LEDGER_TODAY : to);
  const before = calendarBetween(rows, was, until);
  /* One month is a single bar, so its chart covers the year to it, as every other section's does. */
  const trend = isOneMonth(period) ? STATS_PERIODS[STATS_PERIODS.length - 1] : period;
  const months = new Map(monthsFrom(trend.from, trend.to).map((month) => [month, { month: monthName(month), onTime: 0, late: 0 }]));
  for (const { date, deliveries } of calendarOf(rows).values()) {
    const month = date <= LEDGER_TODAY && deliveries ? months.get(date.slice(0, 7)) : undefined;
    if (!month) continue;
    month.onTime += deliveries!.due - deliveries!.late;
    month.late += deliveries!.late;
  }
  const [lateNow, lateBefore] = [share(now.late, now.due), share(before.late, before.due)];
  return { due: now.due, late: now.late, lateShare: lateNow, move: lateNow - lateBefore, months: [...months.values()], over: trend.label, ahead: calendarBetween(rows, dayAfter(LEDGER_TODAY, 1), dayAfter(LEDGER_TODAY, COMING_DAYS)) };
}

/** That section in words. */
export function calendarSummaryText(rows: readonly Row[], period: StatsPeriod): string {
  const { due, late, lateShare, move, months } = calendarSummary(rows, period);
  return `Deliveries due in ${period.dates}: ${due.toLocaleString("en-US")}, of which ${late.toLocaleString("en-US")} ran late, ${lateShare.toFixed(1)}% (${move >= 0 ? "+" : "−"}${Math.abs(move).toFixed(1)} points against ${period.against}). Late by month: ${months.map(({ month, late: ran, onTime }) => `${month} ${ran} of ${ran + onTime}`).join(", ")}. The next ${COMING_DAYS} days: ${calendarText(rows, dayAfter(LEDGER_TODAY, 1), dayAfter(LEDGER_TODAY, COMING_DAYS), false)}`;
}
