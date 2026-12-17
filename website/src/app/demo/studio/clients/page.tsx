/** /demo/studio/clients: Fernwork Studio's clients (StudioClients in components/demos/studio/StudioDemo.tsx). Its records are fictional. */

import type { Metadata } from "next";
import { StudioClients } from "@/components/demos/studio/StudioDemo";

export const metadata: Metadata = { title: "Clients" };

export default function Page() {
  return <StudioClients />;
}
