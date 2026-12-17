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
import { STUDIO_CURRENCY, STUDIO_LOCALE, daysOverdue, invoiceStatus, studioLedger } from "@/data/studio-ledger";

/** One studio table, as the Rift demo's rows are. */
export interface StudioTable {
  rowNoun: string;
  rowKey: string;
  about: string;
  columns: DataTableColumn[];
  rows: (today: string) => DataTableRow[];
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
export function invoiceRows(today: string): DataTableRow[] {
  const ledger = studioLedger(today);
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
} satisfies Record<string, StudioTable>;

export type StudioTableId = keyof typeof STUDIO_TABLES;
export const STUDIO_TABLE_IDS = Object.keys(STUDIO_TABLES) as StudioTableId[];
