/**
 * What each of the Rift demo's business pages brings to the Dashboard, keyed by the page's id
 * in data/demos/registry.json. A page's summary is two cards on the Dashboard
 * (RiftVisuals.tsx); the page itself opens with four small figures (PageFigures.tsx),
 * worked out from the same rows by the same rules, so the two never disagree. A business page (one that
 * names no `railGroup`) with no entry here fails loudly on the Dashboard rather than leaving
 * a hole.
 */

import type { ComponentType } from "react";
import { CustomersVisuals, OrdersVisuals, ProductsVisuals, type SummaryProps } from "./RiftVisuals";

export const PAGE_SUMMARIES: Record<string, ComponentType<SummaryProps>> = { orders: OrdersVisuals, customers: CustomersVisuals, products: ProductsVisuals };
