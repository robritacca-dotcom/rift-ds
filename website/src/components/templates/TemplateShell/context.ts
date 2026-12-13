import React from "react";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { TemplateLayout } from "@/lib/templateLayout";
import { useTemplateLayout } from "./useTemplateLayout";

/** The layout the enclosing TemplateShell draws, for pieces seated inside it. */
export const TemplateShellContext = React.createContext<TemplateLayout | undefined>(undefined);

/**
 * The page's trail, as the template hands it to TemplateShell: the bar
 * leads with it, and the page header takes it when the bar is too tight.
 */
export const TemplateTrailContext = React.createContext<BreadcrumbItem[] | undefined>(undefined);

/**
 * Whether the bar leads with the page's trail: in flush and inset, where the
 * bar runs above the page. Floating keeps the trail in the page header, so a
 * page header passes this as `breadcrumbFromBar`.
 */
export function useTrailInBar(): boolean {
  /* Inside the shell its own layout; outside it (the screen that renders the
     shell), the visitor's stored layout, which the shell draws. */
  const shell = React.useContext(TemplateShellContext);
  const stored = useTemplateLayout();
  return (shell ?? stored) !== "floating";
}
