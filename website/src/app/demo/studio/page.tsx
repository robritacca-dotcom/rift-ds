/** /demo/studio: Fernwork Studio's Home (StudioHome in components/demos/studio/StudioDemo.tsx). Its figures are fictional. */

import type { Metadata } from "next";
import { StudioHome } from "@/components/demos/studio/StudioDemo";

/* The layout's title template reaches its child routes, not its own page, so Home names the studio itself. */
export const metadata: Metadata = { title: { absolute: "Home · Fernwork Studio" } };

export default function StudioHomePage() {
  return <StudioHome />;
}
