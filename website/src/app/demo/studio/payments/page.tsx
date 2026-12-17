/** /demo/studio/payments: Fernwork Studio's payments (StudioPayments in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioPayments } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Payments" };

export default function Page() {
  return <StudioPayments />;
}
