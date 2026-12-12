import React from "react";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { TemplateLayout } from "@/lib/templateLayout";

/** The layout the enclosing TemplateShell draws, for pieces seated inside it. */
export const TemplateShellContext = React.createContext<TemplateLayout | undefined>(undefined);

/**
 * The page's trail, as the template hands it to TemplateShell: the bar
 * leads with it, and the page header takes it when the bar is too tight.
 */
export const TemplateTrailContext = React.createContext<BreadcrumbItem[] | undefined>(undefined);
