/**
 * The Rift demo's kinds of record, one row each: the page that lists them, the
 * word for one, and how one is named in an address. The ledger holds orders
 * only, so a customer or a product is the orders that name it, added up
 * (lib/demos/rollups.ts), and its address is its name as a slug. The record's
 * panel and page, the routes, the chat's context and the panel's control all
 * read this. Pure, with no React.
 */

import { allDemoPages, demoById } from "@/data/demos";
import { ledgerRows } from "@/data/order-ledger";
import { customerRows, productRows } from "./rollups";

export const RIFT_RECORD_KINDS = {
  orders: { noun: "order", column: "orderId" },
  customers: { noun: "customer", column: "customer" },
  products: { noun: "product", column: "product" },
} as const;
export type RiftRecordPage = keyof typeof RIFT_RECORD_KINDS;
export const RIFT_RECORD_PAGES = Object.keys(RIFT_RECORD_KINDS) as RiftRecordPage[];

type Row = { id: string; values: Record<string, unknown> };

/** A name as an address writes it: "Acme Foods Co" is `acme-foods-co`. No two customers and no two products share one (rift-records.test.ts). */
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A record's id in its address, from the name its table's row carries: an order's own id, a customer's or a product's slug. */
export const riftRecordId = (page: RiftRecordPage, name: string) => (page === "orders" ? name : slugOf(name));

/* Every name by its id, read once: an edit changes an order's status, never who or what it is for. */
let names: Record<RiftRecordPage, Map<string, string>> | null = null;
const namesOf = (page: RiftRecordPage) => {
  if (!names) {
    names = { orders: new Map(), customers: new Map(), products: new Map() };
    for (const { values } of ledgerRows())
      for (const kind of RIFT_RECORD_PAGES) {
        const name = String(values[RIFT_RECORD_KINDS[kind].column]);
        names[kind].set(riftRecordId(kind, name), name);
      }
  }
  return names[page];
};

/** The name of the record an id is for ("Acme Foods Co", "ORD-1000042"), or undefined when the ledger has none. */
export const riftRecordName = (page: RiftRecordPage, id: string) => namesOf(page).get(id);

const listPath = (page: RiftRecordPage) => allDemoPages(demoById("rift")!).find((row) => row.id === page)!.path;

/** The address of a record's own page. */
export const riftRecordPath = (page: RiftRecordPage, id: string) => `${listPath(page)}/${id}`;

/** The record whose own page an address is, by its shape alone, so reading a path never builds the ledger; null for any other page. */
export function riftRecordAt(path: string): { page: RiftRecordPage; id: string } | null {
  for (const page of RIFT_RECORD_PAGES) {
    const id = path.startsWith(`${listPath(page)}/`) ? path.slice(listPath(page).length + 1) : "";
    if ((page === "orders" ? /^ORD-\d{7}$/ : /^[a-z0-9-]+$/).test(id)) return { page, id };
  }
  return null;
}

/** The record a person or a model names: an order's id, or a customer's or product's name, in any case. */
export function findRiftRecord(text: string): { page: RiftRecordPage; id: string } | null {
  const order = text.trim().toUpperCase();
  if (riftRecordName("orders", order)) return { page: "orders", id: order };
  const slug = slugOf(text);
  const page = (["customers", "products"] as const).find((kind) => riftRecordName(kind, slug));
  return page ? { page, id: slug } : null;
}

/** The orders that make up a record, from the rows given: the order itself, or every order naming the customer or product. */
export function ordersOf<R extends Row>(rows: readonly R[], page: RiftRecordPage, id: string): R[] {
  const name = riftRecordName(page, id);
  const { column } = RIFT_RECORD_KINDS[page];
  return name === undefined ? [] : rows.filter((row) => row.values[column] === name);
}

/** The record as its table's row reads it: an order's own values, a customer's or product's totals over the table's twelve months; null when it had no order in them. */
export function riftRecordValues(rows: readonly Row[], page: RiftRecordPage, id: string): Record<string, unknown> | null {
  const own = ordersOf(rows, page, id);
  const row = page === "orders" ? own[0] : (page === "customers" ? customerRows : productRows)(own)[0];
  return row?.values ?? null;
}
