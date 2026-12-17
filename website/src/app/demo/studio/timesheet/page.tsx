/** /demo/studio/timesheet: Fernwork Studio's timesheet (StudioTimesheet in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioTimesheet } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Timesheet" };

export default function Page() {
  return <StudioTimesheet />;
}
