"use client";

/**
 * What each group of the Rift demo draws, keyed by the group's id in
 * data/demos/registry.json, where a group is a top-level page with pages of its
 * own. Every group follows one recipe: an index page at the group's own path (its
 * `index` content, then a list of every page in the group), and its pages after it.
 *
 * - A `data` group is a section of the business. Its index is its dashboard, every
 *   figure the section has, and its `summary` is that dashboard's headline, which
 *   Home shows. Home is the sum of every section's summary. The ladder runs one
 *   step further down: each page in the section has a summary in `pages` (the
 *   band its own page opens with), and the dashboard shows every one of them
 *   under the page's name, so a dashboard is the sum of its pages.
 * - A `guide` group is pages about the demo. Its index is an overview, and it
 *   stays off Home.
 *
 * A group with no entry here, or a data group with no summary, fails loudly
 * rather than leaving a hole.
 */

import type { ComponentType } from "react";
import { SalesFigures } from "@/components/templates/MerchantSales/SalesBoard";
import { ROLLUP_PERIOD, customerKpis, orderKpis, productKpis } from "@/lib/demos/rollups";
import { DemoStatBand } from "./StatBand";

export interface DemoGroupViews {
  /** The index page's content, above the list of the group's pages; a guide's comes from its route page instead. */
  index?: ComponentType;
  /** A data group's headline, for Home. */
  summary?: ComponentType;
  /** A data group's pages, each by its id: the summary the dashboard shows under the page's name. */
  pages?: Record<string, ComponentType>;
}

/* Each page's summary is the band its own page opens with (StatBand.tsx), so the dashboard and the page never disagree. */
export function OrdersBand() {
  return <DemoStatBand part="order-kpis" kpis={orderKpis} label={`Orders, ${ROLLUP_PERIOD} against September`} />;
}

export function CustomersBand() {
  return <DemoStatBand part="customer-kpis" kpis={customerKpis} label={`Customers, ${ROLLUP_PERIOD} against September`} />;
}

export function ProductsBand() {
  return <DemoStatBand part="product-kpis" kpis={productKpis} label={`Products, ${ROLLUP_PERIOD} against September`} />;
}

function SalesSummary() {
  return <SalesFigures kpisOnly />;
}

export const GROUP_VIEWS: Record<string, DemoGroupViews> = {
  sales: { index: SalesFigures, summary: SalesSummary, pages: { orders: OrdersBand, customers: CustomersBand, products: ProductsBand } },
  /* A guide's overview is its route page's own prose (passed to RiftDemoGroup), so the site chat's corpus reads it. */
  "how-it-works": {},
};

/** A group's views, or a clear failure naming what is missing. */
export function groupViews(id: string): DemoGroupViews {
  const views = GROUP_VIEWS[id];
  if (!views) throw new Error(`The demo group "${id}" has no views in components/demos/sections.tsx.`);
  return views;
}
