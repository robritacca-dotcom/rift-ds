/**
 * What Fernwork Studio's charts show, worked out from the ledger: the one place
 * each chart's data is made. The page draws it (components/demos/studio/
 * StudioVisuals.tsx), and `studioPartReading` says the same numbers in words, so
 * Rift AI and an agent over MCP (demo_overview) know what a chart on screen
 * reads now without working it out a second way. Give every function the ledger
 * as its reader may see it (studio/access.ts): a blocked feature's list is empty
 * there, and its figures go with it. Client-safe.
 */

import { addDecimal, compareDecimal, documentTotals, formatMoney, subtractDecimal, sumDecimal } from "rift-ds/format";
import {
  EXPENSE_CATEGORIES,
  STUDIO_CURRENCY,
  STUDIO_LOCALE,
  STUDIO_PEOPLE,
  isActiveProject,
  STUDIO_PLACES,
  STUDIO_SERVICES,
  addDays,
  aging,
  daysBetween,
  daysOverdue,
  estimateStatus,
  invoiceStatus,
  mondayOf,
  outstanding,
  overdueTotal,
  paidWithin,
  unbilledMinutes,
  type StudioInvoice,
  type StudioLedger,
} from "@/data/studio-ledger";
import { currentPeriod, timeIn } from "./tables";

const money = (value: string | number) => formatMoney(String(value), { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE });
const hoursOf = (minutes: number) => Math.round((minutes / 60) * 10) / 10;
const isOpen = (invoice: StudioInvoice) => invoice.state === "sent" || invoice.state === "viewed" || invoice.state === "partly paid";
const monthName = new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", timeZone: "UTC" });
const weekdayName = new Intl.DateTimeFormat(STUDIO_LOCALE, { weekday: "short", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat(STUDIO_LOCALE, { month: "short", day: "numeric", timeZone: "UTC" });
const atUtc = (date: string) => new Date(`${date}T00:00:00Z`);

/** The last twelve calendar months, oldest first, this one included. */
function lastMonths(today: string): { key: string; month: string }[] {
  const [year, month] = today.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const date = new Date(Date.UTC(year, month - 12 + i, 1));
    return { key: date.toISOString().slice(0, 7), month: monthName.format(date) };
  });
}

/** Money summed by month. */
function byMonth<T>(rows: readonly T[], dateOf: (row: T) => string, amountOf: (row: T) => string) {
  const totals = new Map<string, string>();
  for (const row of rows) {
    const key = dateOf(row).slice(0, 7);
    totals.set(key, addDecimal(totals.get(key) ?? "0.00", amountOf(row)));
  }
  return (key: string) => totals.get(key) ?? "0.00";
}

/** Home: what came in and what was spent, month by month. */
export function cashByMonth(ledger: StudioLedger) {
  const received = byMonth(ledger.payments, (row) => row.paidOn, (row) => row.amount);
  const spent = byMonth(ledger.expenses, (row) => row.date, (row) => row.amount);
  return lastMonths(ledger.today).map(({ key, month }) => ({ month, received: received(key), spent: spent(key) }));
}

/** Home: what is owed, split into what is past due and what is not yet. */
export const owedSplit = (ledger: StudioLedger) => {
  const total = outstanding(ledger);
  const overdue = overdueTotal(ledger);
  return { total, overdue, notDue: subtractDecimal(total, overdue), drafts: ledger.invoices.filter((invoice) => invoice.state === "draft").length };
};

/** Home: hours by kind of work over the last four weeks, the most first. */
export const timeByService = (ledger: StudioLedger) =>
  STUDIO_SERVICES.map((service) => ({ id: service.id, name: service.name, hours: hoursOf(ledger.time.filter((entry) => entry.service === service.id && daysBetween(entry.date, ledger.today) < 28).reduce((total, entry) => total + entry.minutes, 0)) }))
    .filter((row) => row.hours > 0)
    .sort((a, b) => b.hours - a.hours);

/** Home: every overdue invoice, the latest first. */
export const overdueInvoices = (ledger: StudioLedger) =>
  ledger.invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").sort((a, b) => daysOverdue(b, ledger.today) - daysOverdue(a, ledger.today));

/** Home: the hours no invoice carries yet, worth what each service charges before tax, by project, the most first. */
export function readyToBill(ledger: StudioLedger) {
  const rates = new Map(STUDIO_SERVICES.map((service) => [service.id, service.rate]));
  const worth = (entries: StudioLedger["time"]) =>
    documentTotals({ lines: entries.map((entry) => ({ quantity: String(entry.minutes / 60), rate: rates.get(entry.service) ?? "0" })), currency: STUDIO_CURRENCY }).total;
  const open = ledger.time.filter((entry) => !entry.billed);
  const clients = new Map(ledger.clients.map((client) => [client.id, client.name]));
  return {
    total: worth(open),
    projects: ledger.projects
      .map((project) => ({ id: project.id, name: project.name, client: clients.get(project.client) ?? "", value: worth(open.filter((entry) => entry.project === project.id)) }))
      .filter((project) => compareDecimal(project.value, "0") > 0)
      .sort((a, b) => compareDecimal(b.value, a.value)),
  };
}

/** Home's map: each client where it is, with its projects and what it has been billed, owes and is late on. */
export function clientPlaces(ledger: StudioLedger) {
  return ledger.clients.flatMap((client) => {
    const place = STUDIO_PLACES[client.city];
    if (!place) return [];
    const invoices = ledger.invoices.filter((invoice) => invoice.client === client.id);
    const projects = ledger.projects.filter((project) => project.client === client.id);
    return {
      id: client.id,
      name: client.name,
      city: client.city,
      ...place,
      projects,
      active: projects.some(isActiveProject),
      billed: sumDecimal(invoices.filter((invoice) => invoice.state !== "draft" && invoice.state !== "void").map((invoice) => invoice.total)),
      owed: sumDecimal(invoices.filter(isOpen).map((invoice) => invoice.balance)),
      overdue: sumDecimal(invoices.filter((invoice) => invoiceStatus(invoice, ledger.today) === "overdue").map((invoice) => invoice.balance)),
    };
  });
}

const RAIL_CLIENTS = 5;

/** The rail: the clients with a project active, the most hours logged first. */
export function activeClients(ledger: StudioLedger) {
  const busy = hoursByProject(ledger).map((project) => project.client);
  return [...new Set(busy)].slice(0, RAIL_CLIENTS).flatMap((name) => ledger.clients.filter((client) => client.name === name));
}

/** Clients: the totals the page opens with, the same sums its table's total row gives. */
export function clientTotals(ledger: StudioLedger) {
  const owing = owedByClient(ledger);
  return {
    clients: ledger.clients.length,
    owing: owing.length,
    late: owing.filter((client) => client.late).length,
    billed: sumDecimal(ledger.invoices.filter((invoice) => invoice.state !== "draft" && invoice.state !== "void").map((invoice) => invoice.total)),
    outstanding: outstanding(ledger),
    overdue: overdueTotal(ledger),
  };
}

/** Clients: who owes what, the most first, with whether any of it is late. */
export function owedByClient(ledger: StudioLedger) {
  return ledger.clients
    .map((client) => {
      const open = ledger.invoices.filter((invoice) => invoice.client === client.id && isOpen(invoice));
      return { id: client.id, name: client.name, owed: sumDecimal(open.map((invoice) => invoice.balance)), late: open.some((invoice) => invoiceStatus(invoice, ledger.today) === "overdue") };
    })
    .filter((client) => compareDecimal(client.owed, "0") > 0)
    .sort((a, b) => compareDecimal(b.owed, a.owed));
}

/** Projects: each active project's hours over the twelve weeks kept, billed and not, the most first. */
export function hoursByProject(ledger: StudioLedger) {
  const clients = new Map(ledger.clients.map((client) => [client.id, client.name]));
  return ledger.projects
    .filter(isActiveProject)
    .map((project) => {
      const entries = ledger.time.filter((entry) => entry.project === project.id);
      const sum = (billed: boolean) => hoursOf(entries.filter((entry) => entry.billed === billed).reduce((total, entry) => total + entry.minutes, 0));
      return { id: project.id, name: project.name, client: clients.get(project.client) ?? "", billed: sum(true), unbilled: sum(false) };
    })
    .sort((a, b) => b.billed + b.unbilled - (a.billed + a.unbilled));
}

/** Projects: each one as the board's card and its side panel show it, with who has logged time on it and the last day any was. */
export function projectCards(ledger: StudioLedger) {
  const clients = new Map(ledger.clients.map((client) => [client.id, client]));
  return ledger.projects.flatMap((project) => {
    const client = clients.get(project.client);
    if (!client) return [];
    const time = ledger.time.filter((entry) => entry.project === project.id);
    const invoices = ledger.invoices.filter((invoice) => invoice.project === project.id);
    const minutes = (entries: typeof time) => entries.reduce((total, entry) => total + entry.minutes, 0);
    const issued = invoices.filter((invoice) => invoice.state !== "draft" && invoice.state !== "void");
    return {
      ...project,
      client,
      people: STUDIO_PEOPLE.map((person) => ({ person, hours: hoursOf(minutes(time.filter((entry) => entry.person === person))) })).filter((row) => row.hours > 0),
      lastWorked: time.reduce((latest, entry) => (entry.date > latest ? entry.date : latest), ""),
      hours: hoursOf(minutes(time)),
      unbilled: hoursOf(minutes(time.filter((entry) => !entry.billed))),
      billed: sumDecimal(issued.map((invoice) => invoice.total)),
      outstanding: sumDecimal(invoices.filter(isOpen).map((invoice) => invoice.balance)),
      invoices,
    };
  });
}

/** Timesheet: each day with time in a period, its hours by person. */
export function hoursByDay(ledger: StudioLedger, days: readonly string[]) {
  const entries = timeIn(ledger, days);
  return days
    .filter((date) => entries.some((entry) => entry.date === date))
    .map((date) => ({ day: `${weekdayName.format(atUtc(date))} ${dayName.format(atUtc(date))}`, people: hoursByPerson(ledger, [date]) }));
}

/** Timesheet: each person's hours over a pay period, in the team's order. */
export function hoursByPerson(ledger: StudioLedger, days: readonly string[]) {
  const entries = timeIn(ledger, days);
  return STUDIO_PEOPLE.map((person) => ({ person, hours: hoursOf(entries.filter((entry) => entry.person === person).reduce((total, entry) => total + entry.minutes, 0)) }));
}

const WEEKS_SHOWN = 12;

/** Timesheet: the team's hours week by week, this one last, split into billed and not. */
export function hoursByWeek(ledger: StudioLedger) {
  const monday = mondayOf(ledger.today);
  return Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const start = addDays(monday, (i - WEEKS_SHOWN + 1) * 7);
    const entries = ledger.time.filter((entry) => mondayOf(entry.date) === start);
    const sum = (billed: boolean) => hoursOf(entries.filter((entry) => entry.billed === billed).reduce((total, entry) => total + entry.minutes, 0));
    return { week: dayName.format(atUtc(start)), billed: sum(true), unbilled: sum(false) };
  });
}

/** Estimates: the share won of those decided, and the ones waiting on an answer, the soonest to lapse first. */
export function estimatePipeline(ledger: StudioLedger) {
  const of = (wanted: string) => ledger.estimates.filter((estimate) => estimateStatus(estimate, ledger.today) === wanted);
  const accepted = of("accepted").length;
  const decided = accepted + of("declined").length;
  const waiting = of("sent").sort((a, b) => a.validUntil.localeCompare(b.validUntil));
  return {
    accepted,
    decided,
    winRate: decided ? Math.round((accepted / decided) * 100) : 0,
    waiting,
    out: { count: waiting.length, value: sumDecimal(waiting.map((estimate) => estimate.total)) },
  };
}

/** Estimates: what was quoted each month, by how it turned out. A draft has not been quoted yet. */
export function quotedByMonth(ledger: StudioLedger) {
  const of = (...wanted: string[]) => byMonth(ledger.estimates.filter((estimate) => wanted.includes(estimateStatus(estimate, ledger.today))), (row) => row.issued, (row) => row.total);
  const accepted = of("accepted");
  const waiting = of("sent");
  const lost = of("declined", "expired");
  return lastMonths(ledger.today).map(({ key, month }) => ({ month, accepted: accepted(key), waiting: waiting(key), lost: lost(key) }));
}

/** Invoices: what was billed each month beside what was received in it. Drafts are not billed yet, and a voided one was taken back. */
export function billedByMonth(ledger: StudioLedger) {
  const billed = byMonth(ledger.invoices.filter((invoice) => invoice.state !== "draft" && invoice.state !== "void"), (row) => row.issued, (row) => row.total);
  const received = byMonth(ledger.payments, (row) => row.paidOn, (row) => row.amount);
  return lastMonths(ledger.today).map(({ key, month }) => ({ month, billed: billed(key), received: received(key) }));
}

const OPEN_STATUSES = [
  { status: "sent", label: "Sent" },
  { status: "viewed", label: "Viewed" },
  { status: "partly paid", label: "Partly paid" },
  { status: "overdue", label: "Overdue" },
] as const;

/** Invoices: what is still owed, by where each invoice stands. */
export const openByStatus = (ledger: StudioLedger) =>
  OPEN_STATUSES.map(({ status, label }) => {
    const rows = ledger.invoices.filter((invoice) => isOpen(invoice) && invoiceStatus(invoice, ledger.today) === status);
    return { label, count: rows.length, amount: sumDecimal(rows.map((invoice) => invoice.balance)) };
  });

const PAY_BUCKETS = [
  { label: "0–15", to: 15 },
  { label: "16–30", to: 30 },
  { label: "31–45", to: 45 },
  { label: "46–60", to: 60 },
  { label: "61+", to: Infinity },
] as const;

/** Payments: how many days paid invoices took, from issued to the last payment. */
export function daysToPay(ledger: StudioLedger) {
  const last = new Map<string, string>();
  for (const payment of ledger.payments) if (payment.paidOn > (last.get(payment.invoice) ?? "")) last.set(payment.invoice, payment.paidOn);
  const days = ledger.invoices.filter((invoice) => invoice.state === "paid" && last.has(invoice.id)).map((invoice) => daysBetween(invoice.issued, last.get(invoice.id)!));
  return {
    buckets: PAY_BUCKETS.map(({ label, to }, i) => ({ days: label, invoices: days.filter((n) => n <= to && (i === 0 || n > PAY_BUCKETS[i - 1].to)).length })),
    average: days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : 0,
  };
}

const METHODS = [
  { method: "transfer", label: "Transfer" },
  { method: "card", label: "Card" },
  { method: "cheque", label: "Cheque" },
] as const;

/** Payments: the last twelve months' money by how it was paid. */
export const paidByMethod = (ledger: StudioLedger) =>
  METHODS.map(({ method, label }) => ({ label, amount: sumDecimal(ledger.payments.filter((payment) => payment.method === method && daysBetween(payment.paidOn, ledger.today) < 365).map((payment) => payment.amount)) }));

/** Expenses: spending each month, split by category. */
export function spentByMonth(ledger: StudioLedger) {
  const sums = EXPENSE_CATEGORIES.map((category) => [category, byMonth(ledger.expenses.filter((expense) => expense.category === category), (row) => row.date, (row) => row.amount)] as const);
  return lastMonths(ledger.today).map(({ key, month }) => ({ month, ...Object.fromEntries(sums.map(([category, of]) => [category, of(key)])) })) as ({ month: string } & Record<string, string>)[];
}

/** Expenses: what went in the last 30 days and the year, and how many have a receipt on file. */
export const spending = (ledger: StudioLedger) => {
  const within = (days: number) => sumDecimal(ledger.expenses.filter((expense) => daysBetween(expense.date, ledger.today) < days).map((expense) => expense.amount));
  return { month: within(30), year: within(365), total: ledger.expenses.length, receipts: ledger.expenses.filter((expense) => expense.receipt).length };
};

/* ------------------------------------------------------------ in words */

const list = (rows: readonly string[]) => rows.join("; ");

/** What each part reads, in words, with every feature its numbers come from. */
const READINGS: Record<string, { features: readonly string[]; read: (ledger: StudioLedger) => string }> = {
  "cash-chart": {
    features: ["payments", "expenses"],
    read: (ledger) => `By month, received and spent: ${list(cashByMonth(ledger).map((row) => `${row.month} ${money(row.received)} in, ${money(row.spent)} out`))}.`,
  },
  "overdue-list": {
    features: ["invoices"],
    read: (ledger) => {
      const rows = overdueInvoices(ledger);
      return rows.length === 0 ? "No invoice is overdue." : `${rows.length} overdue, ${money(sumDecimal(rows.map((row) => row.balance)))} in all. The longest late is ${rows[0].id}, by ${daysOverdue(rows[0], ledger.today)} days.`;
    },
  },
  "studio-kpis": {
    features: ["invoices"],
    read: (ledger) => {
      const { total, overdue, notDue, drafts } = owedSplit(ledger);
      return `${money(total)} outstanding: ${money(overdue)} overdue and ${money(notDue)} not due yet. ${drafts} drafts wait to be sent.`;
    },
  },
  "aging-chart": { features: ["invoices"], read: (ledger) => `${list(aging(ledger).map((row) => `${row.bucket} ${money(row.amount)} on ${row.count}`))}.` },
  "work-chart": { features: ["time"], read: (ledger) => `Last four weeks: ${list(timeByService(ledger).map((row) => `${row.name} ${row.hours} h`))}.` },
  "client-map": {
    features: ["clients", "projects", "invoices"],
    read: (ledger) => `${list(clientPlaces(ledger).map((client) => `${client.name} in ${client.city}, ${client.active ? "a project active" : "projects complete"}, ${money(client.billed)} billed, ${money(client.overdue)} overdue`))}.`,
  },
  "ready-card": {
    features: ["time"],
    read: (ledger) => {
      const { total, projects } = readyToBill(ledger);
      return `${money(total)} of logged work is not on an invoice yet, before tax: ${list(projects.map((project) => `${project.name} for ${project.client} ${money(project.value)}`)) || "nothing"}.`;
    },
  },
  "client-kpis": {
    features: ["clients", "invoices"],
    read: (ledger) => {
      const owing = owedByClient(ledger);
      const totals = clientTotals(ledger);
      return `${totals.clients} clients, billed ${money(totals.billed)} over 18 months. ${money(totals.outstanding)} outstanding from ${totals.owing} of them, ${money(totals.overdue)} of it overdue from ${totals.late}. Owing: ${list(owing.map((row) => `${row.name} ${money(row.owed)}${row.late ? " (some late)" : ""}`)) || "nobody"}.`;
    },
  },
  "project-kpis": {
    features: ["projects", "time"],
    read: (ledger) => `Last twelve weeks: ${list(hoursByProject(ledger).map((row) => `${row.name} for ${row.client} ${row.billed} h billed, ${row.unbilled} h unbilled`))}. ${hoursOf(unbilledMinutes(ledger))} h unbilled in all.`,
  },
  "timesheet-kpis": {
    features: ["time"],
    read: (ledger) => `This pay period, two weeks: ${list(hoursByPerson(ledger, currentPeriod(ledger.today)).map((row) => `${row.person} ${row.hours} h`))}. By day: ${list(hoursByDay(ledger, currentPeriod(ledger.today)).map(({ day, people }) => `${day} ${people.filter((row) => row.hours > 0).map((row) => `${row.person} ${row.hours} h`).join(", ")}`))}. By week, the last twelve: ${list(hoursByWeek(ledger).map((row) => `week of ${row.week} ${row.billed} h billed, ${row.unbilled} h unbilled`))}.`,
  },
  "estimate-kpis": {
    features: ["estimates"],
    read: (ledger) => {
      const { accepted, decided, winRate, waiting, out } = estimatePipeline(ledger);
      return `${accepted} of ${decided} decided were accepted, ${winRate}%. Waiting on an answer: ${out.count}, worth ${money(out.value)}: ${list(waiting.map((row) => `${row.id} ${money(row.total)}, valid until ${row.validUntil}`)) || "none"}. Quoted by month: ${list(quotedByMonth(ledger).map((row) => `${row.month} ${money(row.accepted)} accepted, ${money(row.waiting)} waiting, ${money(row.lost)} declined or expired`))}.`;
    },
  },
  "win-rate": {
    features: ["estimates"],
    read: (ledger) => {
      const { winRate, out } = estimatePipeline(ledger);
      return `${winRate}% of the estimates decided were accepted. Out now: ${out.count}, worth ${money(out.value)}.`;
    },
  },
  "invoice-kpis": {
    features: ["invoices"],
    read: (ledger) => `Still owed: ${list(openByStatus(ledger).map((row) => `${row.label} ${money(row.amount)} on ${row.count}`))}.`,
  },
  "billing-chart": {
    features: ["invoices", "payments"],
    read: (ledger) => `By month, billed and received: ${list(billedByMonth(ledger).map((row) => `${row.month} ${money(row.billed)}, ${money(row.received)}`))}.`,
  },
  "payment-kpis": {
    features: ["payments", "invoices"],
    read: (ledger) => {
      const { buckets, average } = daysToPay(ledger);
      return `${money(paidWithin(ledger, 30))} in the last 30 days. Days to pay: ${average} on average; ${list(buckets.map((row) => `${row.days} days ${row.invoices}`))} invoices. By method over a year: ${list(paidByMethod(ledger).map((row) => `${row.label} ${money(row.amount)}`))}.`;
    },
  },
  "expense-kpis": {
    features: ["expenses"],
    read: (ledger) => {
      const { month, year, total, receipts } = spending(ledger);
      const months = spentByMonth(ledger);
      return `${money(month)} in the last 30 days, ${money(year)} in the last year: ${list(EXPENSE_CATEGORIES.map((category) => `${category} ${money(sumDecimal(months.map((row) => row[category])))}`))}. ${receipts} of ${total} have a receipt.`;
    },
  },
};

/** The parts with a reading, and the features each is worked out from. */
export const STUDIO_READING_PARTS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(Object.entries(READINGS).map(([id, row]) => [id, row.features]));

/**
 * A chart or a band's numbers now, in words, or undefined for a part that has
 * none (a table, read with the table tools) or that is worked out from a feature
 * `mayRead` refuses: one blocked, or one whose reader must be asked first.
 */
export function studioPartReading(part: string, ledger: StudioLedger, mayRead: (feature: string) => boolean): string | undefined {
  const row = READINGS[part];
  return row && row.features.every(mayRead) ? row.read(ledger) : undefined;
}
