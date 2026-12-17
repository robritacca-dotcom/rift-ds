/** /demo/studio/projects: Fernwork Studio's projects (StudioProjects in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioProjects } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Projects" };

export default function Page() {
  return <StudioProjects />;
}
