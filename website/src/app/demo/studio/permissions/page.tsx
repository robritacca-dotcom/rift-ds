/** /demo/studio/permissions: Fernwork Studio's permissions page (StudioPermissions in components/demos/studio/StudioPermissions.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioPermissions } from "@/components/demos/studio/StudioPermissions";

export const metadata: Metadata = { title: "Permissions" };

export default function Page() {
  return <StudioPermissions />;
}
