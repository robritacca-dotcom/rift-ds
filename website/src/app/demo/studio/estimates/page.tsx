/** /demo/studio/estimates: Fernwork Studio's estimates (StudioEstimates in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioEstimates } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Estimates" };

export default function Page() {
  return <StudioEstimates />;
}
