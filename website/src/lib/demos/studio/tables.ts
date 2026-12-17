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
import { STUDIO_CURRENCY, STUDIO_LOCALE, EXPENSE_CATEGORIES, addDays, daysOverdue, estimateStatus, invoiceStatus, type StudioLedger } from "@/data/studio-ledger";
import { sumDecimal } from "rift-ds/format";

/** One studio table, as the Rift demo's rows are. */
export interface StudioTable {
  rowNoun: string;
  rowKey: string;
  about: string;
  columns: DataTableColumn[];
  rows: (ledger: StudioLedger) => DataTableRow[];
  sort: { key: string; direction: "asc" | "desc" };
  drawn: { caption: string; searchPlaceholder: string; describePlaceholder: string; totals?: boolean };
}

const money = { currency: STUDIO_CURRENCY, locale: STUDIO_LOCALE };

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
  { key: "invoice", header: "Invoice", rowHeader: true, sortable: true, width: "120px", pin: "start" },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true, defaultHidden: true },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [...INVOICE_STATUS_OPTIONS] },
  { key: "issued", header: "Issued", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "due", header: "Due", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "daysOverdue", header: "Days overdue", type: "number", sortable: true },
  { key: "total", header: "Total", type: "currency", sortable: true, format: money, aggregate: "sum" },
  { key: "balance", header: "Balance", type: "currency", sortable: true, format: money, aggregate: "sum" },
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
  { key: "client", header: "Client", rowHeader: true, sortable: true, pin: "start" },
  { key: "contact", header: "Contact", type: "text", sortable: true },
  { key: "city", header: "City", type: "text", sortable: true, groupable: true },
  { key: "terms", header: "Terms (days)", type: "number", sortable: true, groupable: true },
  { key: "projects", header: "Projects", type: "number", sortable: true },
  { key: "invoices", header: "Invoices", type: "number", sortable: true },
  { key: "billed", header: "Billed", type: "currency", sortable: true, format: money, aggregate: "sum" },
  { key: "outstanding", header: "Outstanding", type: "currency", sortable: true, format: money, aggregate: "sum" },
  { key: "overdue", header: "Overdue", type: "currency", sortable: true, format: money, aggregate: "sum" },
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
  { key: "project", header: "Project", rowHeader: true, sortable: true, pin: "start" },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [{ value: "active", label: "Active", status: "info" }, { value: "complete", label: "Complete", status: "positive" }] },
  { key: "hours", header: "Hours, last 12 weeks", type: "number", sortable: true, format: { fractionDigits: 1 }, aggregate: "sum" },
  { key: "unbilled", header: "Unbilled hours", type: "number", sortable: true, format: { fractionDigits: 1 }, aggregate: "sum" },
  { key: "billed", header: "Billed", type: "currency", sortable: true, format: money, aggregate: "sum" },
  { key: "outstanding", header: "Outstanding", type: "currency", sortable: true, format: money, aggregate: "sum" },
];

/** Every project with its time and its money. */
export function projectRows(ledger: StudioLedger): DataTableRow[] {
  const { client } = names(ledger);
  return ledger.projects.map((project) => {
    const invoices = ledger.invoices.filter((invoice) => invoice.project === project.id && invoice.state !== "void" && invoice.state !== "draft");
    const time = ledger.time.filter((entry) => entry.project === project.id);
    const hours = (entries: typeof time) => Math.round((entries.reduce((total, entry) => total + entry.minutes, 0) / 60) * 10) / 10;
    return {
      id: project.id,
      values: {
        project: project.name,
        client: client.get(project.client),
        status: project.status,
        hours: hours(time),
        unbilled: hours(time.filter((entry) => !entry.billed)),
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
  { key: "estimate", header: "Estimate", rowHeader: true, sortable: true, width: "120px", pin: "start" },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true },
  { key: "status", header: "Status", type: "status", sortable: true, groupable: true, options: [...ESTIMATE_STATUS_OPTIONS] },
  { key: "issued", header: "Issued", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "validUntil", header: "Valid until", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "total", header: "Total", type: "currency", sortable: true, format: money, aggregate: "sum" },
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
  { key: "payment", header: "Payment", rowHeader: true, sortable: true, width: "120px", pin: "start" },
  { key: "paidOn", header: "Paid on", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true },
  { key: "invoice", header: "Invoice", type: "text", sortable: true },
  { key: "method", header: "Method", type: "status", sortable: true, groupable: true, options: Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label, status: "neutral" as const })) },
  { key: "amount", header: "Amount", type: "currency", sortable: true, format: money, aggregate: "sum" },
];

export function paymentRows(ledger: StudioLedger): DataTableRow[] {
  const { client } = names(ledger);
  return ledger.payments.map((payment) => ({
    id: payment.id,
    values: { payment: payment.id, paidOn: payment.paidOn, client: client.get(payment.client), invoice: payment.invoice, method: payment.method, amount: Number(payment.amount) },
  }));
}

export const EXPENSE_COLUMNS: DataTableColumn[] = [
  { key: "expense", header: "Expense", rowHeader: true, sortable: true, width: "120px", pin: "start" },
  { key: "date", header: "Date", type: "date", sortable: true, format: { locale: STUDIO_LOCALE } },
  { key: "vendor", header: "What", type: "text", sortable: true },
  { key: "category", header: "Category", type: "status", sortable: true, groupable: true, options: EXPENSE_CATEGORIES.map((category) => ({ value: category, label: category, status: "neutral" as const })) },
  { key: "project", header: "Project", type: "text", sortable: true, groupable: true },
  { key: "receipt", header: "Receipt", type: "checkbox", sortable: true },
  { key: "amount", header: "Amount", type: "currency", sortable: true, format: money, aggregate: "sum" },
];

export function expenseRows(ledger: StudioLedger): DataTableRow[] {
  const { project } = names(ledger);
  return ledger.expenses.map((expense) => ({
    id: expense.id,
    values: { expense: expense.id, date: expense.date, vendor: expense.vendor, category: expense.category, project: expense.project ? project.get(expense.project) : null, receipt: expense.receipt, amount: Number(expense.amount) },
  }));
}

/** The weekdays of the week holding today, Monday first, as YYYY-MM-DD. */
export function weekOf(today: string): string[] {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -weekday);
  return [0, 1, 2, 3, 4].map((day) => addDays(monday, day));
}

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;

export const TIMESHEET_COLUMNS: DataTableColumn[] = [
  { key: "project", header: "Project", rowHeader: true, sortable: true, pin: "start" },
  { key: "person", header: "Person", type: "text", sortable: true, groupable: true },
  { key: "client", header: "Client", type: "text", sortable: true, groupable: true, defaultHidden: true },
  ...DAY_KEYS.map((key) => ({ key, header: key[0].toUpperCase() + key.slice(1), type: "duration" as const, sortable: true, aggregate: "sum" as const, width: "88px" })),
  { key: "total", header: "Total", type: "duration", sortable: true, aggregate: "sum", width: "96px" },
];

/** This week's time, one row per person and project, a duration per weekday. */
export function timesheetRows(ledger: StudioLedger): DataTableRow[] {
  const today = ledger.today;
  const { client, project } = names(ledger);
  const days = weekOf(today);
  const rows = new Map<string, DataTableRow>();
  for (const entry of ledger.time) {
    const day = days.indexOf(entry.date);
    if (day < 0) continue;
    const id = `${entry.person}:${entry.project}`;
    const row = rows.get(id) ?? { id, values: { project: project.get(entry.project), person: entry.person, client: client.get(entry.client), ...Object.fromEntries(DAY_KEYS.map((key) => [key, null])), total: 0 } };
    const key = DAY_KEYS[day];
    row.values[key] = (Number(row.values[key]) || 0) + entry.minutes;
    row.values.total = Number(row.values.total) + entry.minutes;
    rows.set(id, row);
  }
  return [...rows.values()];
}

export const STUDIO_TABLES = {
  invoices: {
    rowNoun: "invoices",
    rowKey: "invoice",
    about: "Fernwork Studio's invoices over the last eighteen months, one row each, in CAD with 13% HST",
    columns: INVOICE_COLUMNS,
    rows: invoiceRows,
    sort: { key: "issued", direction: "desc" },
    drawn: {
      caption: "Invoices",
      searchPlaceholder: "Search invoices",
      describePlaceholder: "Overdue invoices over $2,000, oldest first",
      totals: true,
    },
  },
  clients: {
    rowNoun: "clients",
    rowKey: "client",
    about: "Fernwork Studio's clients, one row each, with what each has been billed, owes and has overdue, in CAD",
    columns: CLIENT_COLUMNS,
    rows: clientRows,
    sort: { key: "outstanding", direction: "desc" },
    drawn: { caption: "Clients", searchPlaceholder: "Search clients", describePlaceholder: "Clients with money overdue, most first", totals: true },
  },
  projects: {
    rowNoun: "projects",
    rowKey: "project",
    about: "Fernwork Studio's projects, one row each, with hours logged in the last twelve weeks, unbilled hours, and what each has billed and is owed, in CAD",
    columns: PROJECT_COLUMNS,
    rows: projectRows,
    sort: { key: "unbilled", direction: "desc" },
    drawn: { caption: "Projects", searchPlaceholder: "Search projects", describePlaceholder: "Active projects with unbilled hours", totals: true },
  },
  estimates: {
    rowNoun: "estimates",
    rowKey: "estimate",
    about: "Fernwork Studio's estimates over the last eighteen months, one row each, in CAD with 13% HST; a sent estimate past its valid-until date has expired",
    columns: ESTIMATE_COLUMNS,
    rows: estimateRows,
    sort: { key: "issued", direction: "desc" },
    drawn: { caption: "Estimates", searchPlaceholder: "Search estimates", describePlaceholder: "Estimates still out, largest first", totals: true },
  },
  payments: {
    rowNoun: "payments",
    rowKey: "payment",
    about: "every payment Fernwork Studio has received, one row each, with the invoice it paid, in CAD",
    columns: PAYMENT_COLUMNS,
    rows: paymentRows,
    sort: { key: "paidOn", direction: "desc" },
    drawn: { caption: "Payments", searchPlaceholder: "Search payments", describePlaceholder: "Card payments this year, by client", totals: true },
  },
  expenses: {
    rowNoun: "expenses",
    rowKey: "expense",
    about: "Fernwork Studio's expenses over the last twelve months, one row each, with its category, its project where it had one, and whether a receipt is on file, in CAD",
    columns: EXPENSE_COLUMNS,
    rows: expenseRows,
    sort: { key: "date", direction: "desc" },
    drawn: { caption: "Expenses", searchPlaceholder: "Search expenses", describePlaceholder: "Expenses with no receipt, largest first", totals: true },
  },
  timesheet: {
    rowNoun: "timesheet rows",
    rowKey: "project",
    about: "this week's time at Fernwork Studio, one row per person and project, minutes per weekday and in total",
    columns: TIMESHEET_COLUMNS,
    rows: timesheetRows,
    sort: { key: "total", direction: "desc" },
    drawn: { caption: "This week's time", searchPlaceholder: "Search the timesheet", describePlaceholder: "Group by person, most time first", totals: true },
  },
} satisfies Record<string, StudioTable>;

export type StudioTableId = keyof typeof STUDIO_TABLES;
export const STUDIO_TABLE_IDS = Object.keys(STUDIO_TABLES) as StudioTableId[];
