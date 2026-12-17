/** /demo/studio/expenses: Fernwork Studio's expenses (StudioExpenses in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioExpenses } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Expenses" };

export default function Page() {
  return <StudioExpenses />;
}
