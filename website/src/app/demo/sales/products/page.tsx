/**
 * /demo/sales/products: the Rift demo's Products page, inside Sales (RiftDemoProducts in
 * components/demos/RollupPages.tsx). Its products are fictional, so the route is kept
 * out of the chat corpus.
 */

import type { Metadata } from "next";
import { RiftDemoProducts } from "@/components/demos/RollupPages";

export const metadata: Metadata = { title: "Products" };

export default function DemoProductsPage() {
  return <RiftDemoProducts />;
}
