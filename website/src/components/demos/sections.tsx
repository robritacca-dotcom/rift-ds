/**
 * What each of the Rift demo's business pages brings to the Dashboard, keyed by the page's id
 * in data/demos/registry.json. A page's summary is two cards on the Dashboard
 * (RiftVisuals.tsx); the page itself opens with figures of its own (PageFigures.tsx, or the cards in RollupPages.tsx),
 * worked out from the same rows by the same rules, so the two never disagree. Every
 * business page has a section there, in the order the rail lists them: a new page adds its
 * summary here, its dates to SECTION_DATES (lib/demos/rollups.ts) and its part to the registry.
 */

import type { ComponentType } from "react";
import { AccountsVisuals, CalendarVisuals, CustomersVisuals, OrdersVisuals, ProductsVisuals, ReportsVisuals, StorefrontsVisuals, type SummaryProps } from "./RiftVisuals";

export const PAGE_SUMMARIES: Record<string, ComponentType<SummaryProps>> = { orders: OrdersVisuals, customers: CustomersVisuals, products: ProductsVisuals, storefronts: StorefrontsVisuals, calendar: CalendarVisuals, accounts: AccountsVisuals, reports: ReportsVisuals };
