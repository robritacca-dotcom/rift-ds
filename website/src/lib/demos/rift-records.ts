/**
 * The Rift demo's kinds of record, one row each: the page that lists them, the
 * word for one, and how one is named in an address. A customer, a product, a
 * storefront or an account is a row of the catalogue (rift-catalogue.ts), with
 * what the orders that name it add up to (lib/demos/rollups.ts), and its
 * address is its catalogue id: its name as a slug, or the place of a customer a
 * person added, whose name the visit's edits hold. The record's
 * panel and page, the routes, the chat's context and the panel's control all
 * read this. Pure, with no React.
 */

import { allDemoPages, demoById } from "@/data/demos";
import type { DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { DIRECT_SALES_ID, editsOf, isMade, kindOfId, nameNow, recordIdNamed, seededValues, slugOf, someOf, type FlatEdits } from "./rift-catalogue";
import { accountRows, customerRows, productRows, storefrontRows } from "./rollups";

export const RIFT_RECORD_KINDS = {
  orders: { noun: "order", column: "orderId" },
  customers: { noun: "customer", column: "customer" },
  products: { noun: "product", column: "product" },
  storefronts: { noun: "storefront", column: "storefront" },
  accounts: { noun: "account", column: "account" },
} as const;
export type RiftRecordPage = keyof typeof RIFT_RECORD_KINDS;
export const RIFT_RECORD_PAGES = Object.keys(RIFT_RECORD_KINDS) as RiftRecordPage[];

type Row = { id: string; values: Record<string, unknown> };

/** A record's id in its address, from the name its table's row carries: an order's own id, or anything else's in the catalogue as these edits leave it. */
export const riftRecordId = (page: RiftRecordPage, name: string, edits: FlatEdits = {}) => (page === "orders" ? name : (recordIdNamed(page, name, edits) ?? slugOf(name)));

/** The name of the record an id is for ("Acme Foods Co", "ORD-1003768"), one deleted or not yet added included; undefined when there is none. */
export const riftRecordName = (page: RiftRecordPage, id: string, edits: FlatEdits = {}): string | undefined =>
  page === "orders" ? (/^ORD-\d{7}$/.test(id) && seededValues(id) ? id : undefined) : kindOfId(id) === page && id !== DIRECT_SALES_ID ? nameNow(id, edits) : undefined;

/** The address of the page that lists a kind of record. */
export const riftListPath = (page: RiftRecordPage) => allDemoPages(demoById("rift")!).find((row) => row.id === page)!.path;

/** The address of a record's own page. */
export const riftRecordPath = (page: RiftRecordPage, id: string) => `${riftListPath(page)}/${id}`;

/** The record whose own page an address is, by its shape alone, so reading a path never builds the ledger; null for any other page, one of the demo's own under a list (Payouts, under Accounts) included. */
export function riftRecordAt(path: string): { page: RiftRecordPage; id: string } | null {
  if (allDemoPages(demoById("rift")!).some((page) => page.path === path)) return null;
  for (const page of RIFT_RECORD_PAGES) {
    const id = path.startsWith(`${riftListPath(page)}/`) ? path.slice(riftListPath(page).length + 1) : "";
    if ((page === "orders" ? /^ORD-\d{7}$/ : /^[a-z0-9-]+$/).test(id)) return { page, id };
  }
  return null;
}

/** The record a person or a model names: an order's id, or anything else's name, in any case. */
export function findRiftRecord(text: string, edits: FlatEdits = {}): { page: RiftRecordPage; id: string } | null {
  const order = text.trim().toUpperCase();
  if (riftRecordName("orders", order)) return { page: "orders", id: order };
  const slug = recordIdNamed("customers", text, edits) ?? recordIdNamed("products", text, edits) ?? slugOf(text);
  const kind = kindOfId(slug);
  return kind && !isMade(kind) && slug !== DIRECT_SALES_ID ? { page: kind, id: slug } : null;
}

/** The orders that make up a record, from the rows given: the order itself, or every order naming it. */
export function ordersOf<R extends Row>(rows: readonly R[], page: RiftRecordPage, id: string): R[] {
  const name = riftRecordName(page, id, editsOf(rows));
  const { column } = RIFT_RECORD_KINDS[page];
  return name === undefined ? [] : someOf(rows, (row) => row.values[column] === name);
}

const ROWS_OF: Readonly<Record<Exclude<RiftRecordPage, "orders">, (rows: readonly Row[]) => DataTableRow[]>> = { customers: customerRows, products: productRows, storefronts: storefrontRows, accounts: accountRows };

/** The record as its table's row reads it: an order's own values, anything else's fields and its totals over the table's twelve months; null when its table does not list it. */
export function riftRecordValues(rows: readonly Row[], page: RiftRecordPage, id: string): Record<string, unknown> | null {
  const name = riftRecordName(page, id, editsOf(rows));
  /* What an account holds is every order's money, so it is read from all of them. */
  if (page === "accounts") return accountRows(rows).find((row) => row.id === name)?.values ?? null;
  const own = ordersOf(rows, page, id);
  if (page === "orders") return own[0]?.values ?? null;
  return ROWS_OF[page](own).find((row) => row.id === name)?.values ?? null;
}
