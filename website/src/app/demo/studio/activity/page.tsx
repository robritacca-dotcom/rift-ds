/** /demo/studio/activity: Fernwork Studio's activity page (StudioActivity in components/demos/studio/StudioActivity.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioActivity } from "@/components/demos/studio/StudioActivity";

export const metadata: Metadata = { title: "Activity" };

export default function Page() {
  return <StudioActivity />;
}
