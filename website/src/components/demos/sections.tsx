/**
 * What each of the Rift demo's business pages brings to Home, keyed by the page's id
 * in data/demos/registry.json. A page's summary is the row its own page opens with
 * (RiftVisuals.tsx), so Home and the page never disagree. A business page (one that
 * names no `railGroup`) with no entry here fails loudly on Home rather than leaving
 * a hole.
 */

import type { ComponentType } from "react";
import { CustomersVisuals, OrdersVisuals, ProductsVisuals } from "./RiftVisuals";

export const PAGE_SUMMARIES: Record<string, ComponentType> = { orders: OrdersVisuals, customers: CustomersVisuals, products: ProductsVisuals };
