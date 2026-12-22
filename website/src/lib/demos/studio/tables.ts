/**
 * Fernwork Studio's tables, one row each, in the shape of the Rift demo's
 * (lib/demos/tables.ts): the one place a studio table is defined, so the page
 * draws it, the table command's route drives it (Describe, lib/model-tables.ts)
 * and the assistant's tools can reach it, from the same row. Table ids are
 * unique across demos, so a route can name one without naming its demo.
 *
 * Rows are worked out from the ledger as of a `today` (data/studio-ledger.ts):
 * the page uses the one its server sent, the route its own. Money columns hold
 * numbers for the table to filter, sort and total; the ledger itself keeps
 * decimal strings. Client-safe.
 */

import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { STUDIO_CURRENCY, STUDIO_LOCALE, STUDIO_SERVICES, EXPENSE_CATEGORIES, addDays, mondayOf, daysOverdue, estimateStatus, invoiceStatus, type StudioLedger, PROJECT_STAGES } from "@/data/studio-ledger";
import { sumDecimal } from "rift-ds/format";
import type { ChartRules } from "@/lib/demos/engine/chart";

/** One studio table, as the Rift demo's rows are. */
export interface StudioTable {
  rowNoun: string;
  rowKey: string;
  about: string;
  columns: DataTableColumn[];
  rows: (ledger: StudioLedger) => DataTableRow[];
  /** The feature a column is worked out from, when not the table's own: without it, the column is gone (lib/demos/studio/access.ts). */
  columnFeatures?: Partial<Record<string, string>>;
  sort: { key: string; direction: "asc" | "desc" };
  drawn: { caption: string; searchPlaceholder: string; describePlaceholder: string; totals?: boolean };
  /** The rules its charts keep (engine/chart.ts); none when its money counts every row. */
  chart?: ChartRules;
}

const money = { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE };

/**
 * Column widths by what a column holds, so a two-digit count is not given a
 * name's room and a name never wraps: every column is sized to its content.
 */
const WIDTH = {
  /** A client's name with its mark before it: the longest words in a row. */
  lead: "15rem",
  /** A project's name, a table's main one pinned at its start: no mark, and shorter words than a client's. */
  title: "12rem",
  /** A record's id: INV-0140. */
  id: "6.5rem",
  /** A person's or a company's name beside the table's main one. */
  name: "10rem",
  /** A short place or category word. */
  word: "7.5rem",
  /** A status badge. */
  status: "7rem",
  /** A date written short: Nov 29, 2026. */
  date: "8.5rem",
  /** Money up to tens of thousands: $10,124.80. */
  money: "7.5rem",
  /** Money in a pinned column whose bold total runs to six figures: $257,340.55. */
  sum: "8.5rem",
  /** A count or a few digits. */
  count: "5rem",
  /** Hours with a decimal, under a longer header. */
  hours: "8rem",
} as const;

/*
 * A column's width and floor: what its content needs, or what its header
 * needs (its label beside its sort glyph and menu button, about 96px of
 * controls and padding), whichever is wider. The floor is set too, since by
 * default it is the header's controls with two letters of label, which would
 * hold every small column at one width.
 */
const REM = 16;
const HEADER_CONTROLS = 96;
/* Per character of label at the default density, the wider one (compact text is smaller). */
const LABEL_CHAR = 9;
const sized = (role: keyof typeof WIDTH, header: string) => {
  const px = Math.max(Math.round(parseFloat(WIDTH[role]) * REM), Math.ceil(header.length * LABEL_CHAR) + HEADER_CONTROLS);
  return { width: `${px}px`, minWidth: px };
};

/** An invoice's status as a Badge reads it, in the order its lifecycle runs. */
export const INVOICE_STATUS_OPTIONS = [
  { value: "draft", label: "Draft", status: "neutral" },
  { value: "sent", label: "Sent", status: "info" },
  { value: "viewed", label: "Viewed", status: "info" },
  { value: "partly paid", label: "Partly paid", status: "warning" },
  { value: "overdue", label: "Overdue", status: "error" },
  { value: "paid", label: "Paid", status: "positive" },
  { value: "void", label: "Void", status: "neutral" },
] as const;

export const INVOICE_COLUMNS: DataTableColumn[] = [
  { key: "invoice", header: "Invoice", rowHeader: true, sortable: true, pin: "start", ...sized("id", "Invoice") },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, ...sized("lead", "Client") },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true, ...sized("name", "Project") },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [...INVOICE_STATUS_OPTIONS], ...sized("status", "Status") },
  { key: "issued", header: "Issued", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Issued") },
  { key: "due", header: "Due", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Due") },
  { key: "daysOverdue", header: "Days late", type: "number", sortable: true, ...sized("count", "Days late") },
  { key: "total", header: "Total", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Total") },
  { key: "balance", header: "Balance", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Balance"), pin: "end" },
];

/** Every invoice as a row: its client and project by name, its status as the reader sees it (overdue worked out from today). */
export function invoiceRows(ledger: StudioLedger): DataTableRow[] {
  const today = ledger.today;
  const clientName = new Map(ledger.clients.map((client) => [client.id, client.name]));
  const projectName = new Map(ledger.projects.map((project) => [project.id, project.name]));
  return ledger.invoices.map((invoice) => ({
    id: invoice.id,
    values: {
      invoice: invoice.id,
      client: clientName.get(invoice.client) ?? invoice.client,
      project: projectName.get(invoice.project) ?? invoice.project,
      status: invoiceStatus(invoice, today),
      issued: invoice.issued,
      due: invoice.due,
      /* Blank for an invoice that is not late, so the column reads as the late ones. */
      daysOverdue: daysOverdue(invoice, today) || null,
      total: Number(invoice.total),
      balance: Number(invoice.balance),
    },
  }));
}

const names = (ledger: StudioLedger) => {
  return {
    ledger,
    client: new Map(ledger.clients.map((client) => [client.id, client.name])),
    project: new Map(ledger.projects.map((project) => [project.id, project.name])),
  };
};
const open = (state: string) => state === "sent" || state === "viewed" || state === "partly paid";

export const CLIENT_COLUMNS: DataTableColumn[] = [
  { key: "client", header: "Client", rowHeader: true, sortable: true, pin: "start", ...sized("lead", "Client") },
  { key: "contact", header: "Contact", type: "text", sortable: true, ...sized("name", "Contact") },
  { key: "city", header: "City", type: "text", sortable: true, groupable: true, ...sized("word", "City"), defaultHidden: true },
  { key: "terms", header: "Terms, days", type: "number", sortable: true, groupable: true, ...sized("count", "Terms, days") },
  { key: "projects", header: "Projects", type: "number", sortable: true, ...sized("count", "Projects"), defaultHidden: true },
  { key: "invoices", header: "Invoices", type: "number", sortable: true, ...sized("count", "Invoices") },
  { key: "billed", header: "Billed", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Billed") },
  { key: "outstanding", header: "Outstanding", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Outstanding"), pin: "end" },
  { key: "overdue", header: "Overdue", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Overdue") },
];

/** Every client with what it has been billed, what it owes and what of that is overdue, from its invoices. */
export function clientRows(ledger: StudioLedger): DataTableRow[] {
  const today = ledger.today;
  
  return ledger.clients.map((client) => {
    const invoices = ledger.invoices.filter((invoice) => invoice.client === client.id && invoice.state !== "void" && invoice.state !== "draft");
    return {
      id: client.id,
      values: {
        client: client.name,
        contact: client.contact,
        city: client.city,
        terms: client.terms,
        projects: ledger.projects.filter((project) => project.client === client.id).length,
        invoices: invoices.length,
        billed: Number(sumDecimal(invoices.map((invoice) => invoice.total))),
        outstanding: Number(sumDecimal(invoices.filter((invoice) => open(invoice.state)).map((invoice) => invoice.balance))),
        overdue: Number(sumDecimal(invoices.filter((invoice) => invoiceStatus(invoice, today) === "overdue").map((invoice) => invoice.balance))),
      },
    };
  });
}

export const PROJECT_COLUMNS: DataTableColumn[] = [
  { key: "project", header: "Project", rowHeader: true, sortable: true, pin: "start", ...sized("title", "Project") },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, ...sized("lead", "Client") },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [...PROJECT_STAGES], ...sized("status", "Status") },
  { key: "hours", header: "Hours logged", type: "number", sortable: true, format: { fractionDigits: 1 }, aggregate: "sum", ...sized("hours", "Hours logged") },
  { key: "unbilled", header: "Unbilled hours", type: "number", sortable: true, format: { fractionDigits: 1 }, aggregate: "sum", ...sized("hours", "Unbilled hours") },
  { key: "people", header: "Worked on by", type: "text", defaultHidden: true, ...sized("title", "Worked on by") },
  { key: "billed", header: "Billed", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Billed") },
  { key: "outstanding", header: "Outstanding", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Outstanding"), pin: "end" },
];

/** Every project with its time and its money. */
export function projectRows(ledger: StudioLedger): DataTableRow[] {
  const { client } = names(ledger);
  return ledger.projects.map((project) => {
    const invoices = ledger.invoices.filter((invoice) => invoice.project === project.id && invoice.state !== "void" && invoice.state !== "draft");
    const time = ledger.time.filter((entry) => entry.project === project.id);
    const hours = (entries: typeof time) => Math.round((entries.reduce((total, entry) => total + entry.minutes, 0) / 60) * 10) / 10;
    /* Everyone with time on it and their hours, most first, so who worked on a project is answered over all of its time and not one pay period's. */
    const people = [...new Set(time.map((entry) => entry.person))]
      .map((person) => ({ person, logged: hours(time.filter((entry) => entry.person === person)) }))
      .sort((a, b) => b.logged - a.logged);
    return {
      id: project.id,
      values: {
        project: project.name,
        client: client.get(project.client),
        status: project.status,
        hours: hours(time),
        unbilled: hours(time.filter((entry) => !entry.billed)),
        people: people.map(({ person, logged }) => `${person} ${logged} h`).join(", "),
        billed: Number(sumDecimal(invoices.map((invoice) => invoice.total))),
        outstanding: Number(sumDecimal(invoices.filter((invoice) => open(invoice.state)).map((invoice) => invoice.balance))),
      },
    };
  });
}

export const ESTIMATE_STATUS_OPTIONS = [
  { value: "draft", label: "Draft", status: "neutral" },
  { value: "sent", label: "Sent", status: "info" },
  { value: "accepted", label: "Accepted", status: "positive" },
  { value: "declined", label: "Declined", status: "error" },
  { value: "expired", label: "Expired", status: "warning" },
] as const;

export const ESTIMATE_COLUMNS: DataTableColumn[] = [
  { key: "estimate", header: "Estimate", rowHeader: true, sortable: true, pin: "start", ...sized("id", "Estimate") },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, ...sized("lead", "Client") },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true, ...sized("name", "Project") },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [...ESTIMATE_STATUS_OPTIONS], ...sized("status", "Status") },
  { key: "issued", header: "Issued", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Issued") },
  { key: "validUntil", header: "Valid until", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Valid until") },
  { key: "total", header: "Total", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("sum", "Total"), pin: "end" },
];

export function estimateRows(ledger: StudioLedger): DataTableRow[] {
  const today = ledger.today;
  const { client, project } = names(ledger);
  return ledger.estimates.map((estimate) => ({
    id: estimate.id,
    values: {
      estimate: estimate.id,
      client: client.get(estimate.client),
      project: project.get(estimate.project),
      status: estimateStatus(estimate, today),
      issued: estimate.issued,
      validUntil: estimate.validUntil,
      total: Number(estimate.total),
    },
  }));
}

export const PAYMENT_METHOD_LABELS = { transfer: "Bank transfer", card: "Card", cheque: "Cheque" } as const;

export const PAYMENT_COLUMNS: DataTableColumn[] = [
  { key: "payment", header: "Payment", rowHeader: true, sortable: true, pin: "start", ...sized("id", "Payment") },
  { key: "paidOn", header: "Paid on", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Paid on") },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, ...sized("lead", "Client") },
  { key: "invoice", header: "Invoice", type: "text", sortable: true, ...sized("id", "Invoice") },
  { key: "method", header: "Method", type: "status", sortable: true, groupable: true, options: Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label, status: "neutral" as const })), ...sized("word", "Method") },
  { key: "amount", header: "Amount", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Amount"), pin: "end" },
];

export function paymentRows(ledger: StudioLedger): DataTableRow[] {
  const { client } = names(ledger);
  return ledger.payments.map((payment) => ({
    id: payment.id,
    values: { payment: payment.id, paidOn: payment.paidOn, client: client.get(payment.client), invoice: payment.invoice, method: payment.method, amount: Number(payment.amount) },
  }));
}

export const EXPENSE_COLUMNS: DataTableColumn[] = [
  { key: "expense", header: "Expense", rowHeader: true, sortable: true, pin: "start", ...sized("id", "Expense") },
  { key: "date", header: "Date", type: "date", sortable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Date") },
  { key: "vendor", header: "What", type: "text", sortable: true, ...sized("lead", "What") },
  { key: "category", header: "Category", type: "status", sortable: true, groupable: true, options: EXPENSE_CATEGORIES.map((category) => ({ value: category, label: category, status: "neutral" as const })), ...sized("word", "Category") },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true, ...sized("name", "Project") },
  { key: "receipt", header: "Receipt", type: "checkbox", sortable: true, ...sized("count", "Receipt") },
  { key: "amount", header: "Amount", type: "currency", sortable: true, format: money, aggregate: "sum", ...sized("money", "Amount"), pin: "end" },
];

export function expenseRows(ledger: StudioLedger): DataTableRow[] {
  const { project } = names(ledger);
  return ledger.expenses.map((expense) => ({
    id: expense.id,
    values: { expense: expense.id, date: expense.date, vendor: expense.vendor, category: expense.category, project: expense.project ? project.get(expense.project) : null, receipt: expense.receipt, amount: Number(expense.amount) },
  }));
}

/** How many days a pay period runs: two weeks, Monday to Sunday. */
const PERIOD_DAYS = 14;
const periodFrom = (monday: string) => Array.from({ length: PERIOD_DAYS }, (_, i) => addDays(monday, i));

/** The days of the pay period holding today: last week and this one. */
export const currentPeriod = (today: string) => periodFrom(addDays(mondayOf(today), -7));

/** A time entry's kind of work, by its service's name. */
const SERVICE_NAME = new Map(STUDIO_SERVICES.map((service) => [service.id, service.name]));

export const TIMESHEET_COLUMNS: DataTableColumn[] = [
  { key: "project", header: "Project", rowHeader: true, sortable: true, groupable: true, pin: "start", ...sized("title", "Project") },
  { key: "date", header: "Date", type: "date", sortable: true, groupable: true, format: { locale: STUDIO_LOCALE }, ...sized("date", "Date") },
  { key: "person", header: "Person", type: "text", sortable: true, groupable: true, ...sized("name", "Person") },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, defaultHidden: true, ...sized("lead", "Client") },
  { key: "work", header: "Work", type: "text", sortable: true, groupable: true, ...sized("word", "Work") },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [{ value: "unbilled", label: "Unbilled", status: "warning" }, { value: "billed", label: "Billed", status: "positive" }], ...sized("status", "Status") },
  { key: "total", header: "Time", type: "duration", sortable: true, aggregate: "sum", width: "96px", pin: "end" },
];

/**
 * The pay periods time can be looked at by, two weeks each, from the one
 * holding the first time logged to the one holding today, newest first.
 */
export function payPeriods(ledger: StudioLedger): string[][] {
  const first = ledger.time.reduce((min, entry) => (entry.date < min ? entry.date : min), ledger.today);
  const periods = [currentPeriod(ledger.today)];
  while (periods[periods.length - 1][0] > first) periods.push(periodFrom(addDays(periods[periods.length - 1][0], -PERIOD_DAYS)));
  return periods;
}

/** The time entries logged on a period's days: the one list the Timesheet's timelines and its table both draw. */
export const timeIn = (ledger: StudioLedger, days: readonly string[]) => ledger.time.filter((entry) => days.includes(entry.date));

/** A pay period's time (the current one's unless named), one row per shift: an entry, under its own id, so the timelines find the ones the table matches. */
export function timesheetRows(ledger: StudioLedger, days: readonly string[] = currentPeriod(ledger.today)): DataTableRow[] {
  const { client, project } = names(ledger);
  return timeIn(ledger, days).map((entry) => ({
    id: entry.id,
    values: { project: project.get(entry.project), date: entry.date, person: entry.person, client: client.get(entry.client), work: SERVICE_NAME.get(entry.service) ?? entry.service, status: entry.billed ? "billed" : "unbilled", total: entry.minutes },
  }));
}

/** One line of the activity log, in words, as lib/demos/studio/records.ts works it out. */
export interface StudioActivityRow {
  id: string;
  /** When, as an ISO time. */
  at: string;
  change: string;
  detail: string;
  /** The same, a label and a value each, as the change's own card lists them. */
  facts: [string, string][];
  person: string;
  through: string;
  area: string;
  allowed: string | null;
  state: "stands" | "undone" | "undo";
  /** The change it made or took back, for its Undo , the action, and the records it is about, for Show. */
  name: string;
  action: string;
  records: string[];
}

const activities = new WeakMap<StudioLedger, () => StudioActivityRow[]>();
/** Ties a ledger to the log it was made from; the ledger carries no log of its own. */
export const setActivity = (ledger: StudioLedger, read: () => StudioActivityRow[]) => void activities.set(ledger, read);
export const activityIn = (ledger: StudioLedger) => activities.get(ledger)?.() ?? [];

export const ACTIVITY_STATE_OPTIONS = [
  { value: "stands", label: "Stands", status: "positive" },
  { value: "undone", label: "Undone", status: "neutral" },
  { value: "undo", label: "Undo", status: "info" },
] as const;

export const ACTIVITY_COLUMNS: DataTableColumn[] = [
  { key: "change", header: "Change", rowHeader: true, sortable: true, pin: "start", width: "280px", minWidth: 200 },
  { key: "at", header: "When", type: "text", sortable: true, width: "170px", minWidth: 150 },
  { key: "detail", header: "What changed", type: "text", width: "360px", minWidth: 220 },
  { key: "person", header: "Person", type: "text", sortable: true, groupable: true, ...sized("name", "Person") },
  { key: "through", header: "Through", type: "text", sortable: true, groupable: true, ...sized("word", "Through") },
  { key: "area", header: "Feature", type: "text", sortable: true, groupable: true, ...sized("word", "Feature") },
  { key: "allowed", header: "Permission", type: "text", sortable: true, groupable: true, ...sized("word", "Permission") },
  { key: "state", header: "State", type: "status", sortable: true, groupable: true, options: [...ACTIVITY_STATE_OPTIONS], ...sized("status", "State"), pin: "end" },
];

export const activityRows = (ledger: StudioLedger): DataTableRow[] =>
  activityIn(ledger).map(({ id, at, change, detail, person, through, area, allowed, state }) => ({ id, values: { change, at, detail, person, through, area, allowed, state } }));

export const STUDIO_TABLES = {
  invoices: {
    rowNoun: "invoices",
    rowKey: "invoice",
    about: "Fernwork Studio's invoices over the last eighteen months, one row each, in CAD with 13% tax",
    columns: INVOICE_COLUMNS,
    rows: invoiceRows,
    columnFeatures: { client: "clients", project: "projects" },
    sort: { key: "issued", direction: "desc" },
    drawn: {
      caption: "Invoices",
      searchPlaceholder: "Search invoices",
      describePlaceholder: "Overdue invoices over $2,000, oldest first",
      totals: true,
    },
    /* As the page's own charts count it: a draft is not billed yet, and a voided one was taken back. */
    chart: { leaveOut: { measures: ["total", "balance"], column: "status", values: ["draft", "void"], note: "Drafts and voided invoices left out", included: "Drafts and voided invoices are counted too" } },
  },
  clients: {
    rowNoun: "clients",
    rowKey: "client",
    about: "Fernwork Studio's clients, one row each, with what each has been billed, owes and has overdue, in CAD",
    columns: CLIENT_COLUMNS,
    rows: clientRows,
    columnFeatures: { projects: "projects", invoices: "invoices", billed: "invoices", outstanding: "invoices", overdue: "invoices" },
    sort: { key: "outstanding", direction: "desc" },
    drawn: { caption: "Clients", searchPlaceholder: "Search clients", describePlaceholder: "Clients with money overdue, most first", totals: true },
  },
  projects: {
    rowNoun: "projects",
    rowKey: "project",
    about: "Fernwork Studio's projects, one row each, with hours logged in the last twelve weeks, unbilled hours, everyone who worked on it and their hours (people), and what each has billed and is owed, in CAD",
    columns: PROJECT_COLUMNS,
    rows: projectRows,
    columnFeatures: { client: "clients", hours: "time", unbilled: "time", people: "time", billed: "invoices", outstanding: "invoices" },
    sort: { key: "unbilled", direction: "desc" },
    drawn: { caption: "Projects", searchPlaceholder: "Search projects", describePlaceholder: "Active projects with unbilled hours", totals: true },
  },
  estimates: {
    rowNoun: "estimates",
    rowKey: "estimate",
    about: "Fernwork Studio's estimates over the last eighteen months, one row each, in CAD with 13% tax; a sent estimate past its valid-until date has expired",
    columns: ESTIMATE_COLUMNS,
    rows: estimateRows,
    columnFeatures: { client: "clients", project: "projects" },
    sort: { key: "issued", direction: "desc" },
    drawn: { caption: "Estimates", searchPlaceholder: "Search estimates", describePlaceholder: "Estimates still out, largest first", totals: true },
  },
  payments: {
    rowNoun: "payments",
    rowKey: "payment",
    about: "every payment Fernwork Studio has received, one row each, with the invoice it paid, in CAD",
    columns: PAYMENT_COLUMNS,
    rows: paymentRows,
    columnFeatures: { client: "clients", invoice: "invoices" },
    sort: { key: "paidOn", direction: "desc" },
    drawn: { caption: "Payments", searchPlaceholder: "Search payments", describePlaceholder: "Card payments this year, by client", totals: true },
  },
  expenses: {
    rowNoun: "expenses",
    rowKey: "expense",
    about: "Fernwork Studio's expenses over the last twelve months, one row each, with its category, its project where it had one, and whether a receipt is on file, in CAD",
    columns: EXPENSE_COLUMNS,
    rows: expenseRows,
    columnFeatures: { project: "projects" },
    sort: { key: "date", direction: "desc" },
    drawn: { caption: "Expenses", searchPlaceholder: "Search expenses", describePlaceholder: "Expenses with no receipt, largest first", totals: true },
  },
  timesheet: {
    rowNoun: "timesheet rows",
    rowKey: "project",
    about: "the current pay period's time at Fernwork Studio (two weeks: last week and this one), one row per shift, with its date, person, project, kind of work, whether it is billed, and its minutes as total; who has worked on a project over all its time is the projects table's people",
    columns: TIMESHEET_COLUMNS,
    rows: timesheetRows,
    columnFeatures: { client: "clients" },
    sort: { key: "date", direction: "desc" },
    drawn: { caption: "This pay period's time", searchPlaceholder: "Search the timesheet", describePlaceholder: "Group by person, most time first", totals: true },
  },
  activity: {
    rowNoun: "activity entries",
    rowKey: "change",
    about: "every change made to Fernwork Studio's records in this visit, since it opened or was last reset (none to start with), one row each, the undos too: when (UTC), what it changed, who it was made by or for, through what (the page, Rift AI or an agent by name) and whether it still stands",
    columns: ACTIVITY_COLUMNS,
    rows: activityRows,
    sort: { key: "at", direction: "desc" },
    drawn: { caption: "Activity", searchPlaceholder: "Search the activity", describePlaceholder: "What Claude changed, newest first" },
  },
} satisfies Record<string, StudioTable>;

export type StudioTableId = keyof typeof STUDIO_TABLES;
export const STUDIO_TABLE_IDS = Object.keys(STUDIO_TABLES) as StudioTableId[];
/** The ones a page draws as a table, whose view can be set: the activity log is read as a table and drawn as a feed. */
export const STUDIO_DRAWN_TABLE_IDS = STUDIO_TABLE_IDS.filter((id) => id !== "activity");
/** The registry part a table is on its page. */
export const partOfTable = (id: StudioTableId) => (id === "activity" ? "activity-log" : `${id}-table`);
