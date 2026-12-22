/**
 * The storefronts the Rift demo's business sells through, the rail's Storefronts:
 * its own website and its shops on Shopify, TikTok, Instagram and eBay, each a way
 * into Orders narrowed to it. Sample data over real companies' names. A small fixed
 * set a reader knows on sight, which is what the rail's tiles are for. Every online
 * order was bought on one (the ledger's `storefront`); a phone, partner or field
 * order on none. The Orders table's own Storefront filter is the one place the
 * choice is held, so the rail's mark, the key stats, the headings and the table
 * never disagree, whoever filtered it.
 */

import type { DataTableFilter } from "rift-ds/components/DataTable/DataTable";
import { STOREFRONTS } from "@/data/order-ledger";

type Filter = Omit<DataTableFilter, "id">;

/** The rail section's heading. */
export const STOREFRONTS_LABEL = "Storefronts";
/** The control the choice is registered as, which an assistant and an agent set and the server reads. */
export const STOREFRONT_CONTROL = "orders.storefront";
/** The control's value while the orders are not narrowed to one storefront. */
export const EVERY_STOREFRONT = "all";

/** A storefront by its name; null for anything else, every one included. */
export const storefrontNamed = (value: unknown): string | null => STOREFRONTS.find((name) => name === value) ?? null;

/** The one storefront a table's filters narrow it to; null when they name none or several. */
export function storefrontOfFilters(filters: readonly { column: string; operator: string; value?: unknown }[]): string | null {
  const [only, ...others] = filters.filter(({ column }) => column === "storefront");
  if (!only || others.length || (only.operator !== "is" && only.operator !== "isAnyOf")) return null;
  const values = Array.isArray(only.value) ? only.value : [only.value];
  return values.length === 1 ? storefrontNamed(values[0]) : null;
}

/** A table's filters turned to one storefront, or to every one: the other filters stay, but for a hand-picked list of orders, which would leave nothing to show. */
export function filtersForStorefront(filters: readonly Filter[], storefront: string | null): Filter[] {
  const kept = filters.filter(({ column }) => column !== "storefront" && column !== "orderId");
  return storefront ? [...kept, { column: "storefront", operator: "isAnyOf", value: [storefront] }] : kept;
}

/** The orders bought on one storefront, or all of them. */
export const ordersFrom = <R extends { values: Record<string, unknown> }>(rows: readonly R[], storefront: string | null): readonly R[] =>
  storefront ? rows.filter(({ values }) => values.storefront === storefront) : rows;
