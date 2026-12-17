/** /demo/studio/invoices: Fernwork Studio's invoices (StudioInvoices in components/demos/studio/StudioDemo.tsx). Its invoices are fictional. */

import type { Metadata } from "next";
import { StudioInvoices } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Invoices" };

export default function StudioInvoicesPage() {
  return <StudioInvoices />;
}
