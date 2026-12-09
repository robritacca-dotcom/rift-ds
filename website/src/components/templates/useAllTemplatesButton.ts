"use client";

import type { AppSidebarFooterButton } from "rift-ds/components/AppSidebar/AppSidebar";
import { useIsStaged } from "./useStagedProductName";

/**
 * The templates' way back to the index as a rail's last word: AppSidebar's
 * `footerButton`, a full-width primary button on the expanded rail and an
 * icon-only one on the collapsed rail, seated by TemplateShell and by the
 * chat home's rail (through ChatThreads' `footerButton`). None while the
 * playground stages the screen.
 */
export function useAllTemplatesButton(): AppSidebarFooterButton | undefined {
  const staged = useIsStaged();
  return staged ? undefined : { label: "All templates", icon: "arrow_back", href: "/templates" };
}
