import React from "react";
import type { BreadcrumbItem } from "rift-ds/components/Breadcrumb/Breadcrumb";
import type { TemplateLayout } from "@/lib/templateLayout";

/** The layout the enclosing TemplateShell draws, for pieces seated inside it. */
export const TemplateShellContext = React.createContext<TemplateLayout | undefined>(undefined);

/**
 * The app bar's seat when the shell draws the bar above the page (the
 * flush and inset layouts): the element TemplateToolbar portals into. Null while the
 * bar sits in the page (floating, a phone and the app frame).
 */
export const TemplateAppBarSlotContext = React.createContext<HTMLElement | null>(null);

/**
 * The page's trail, as the template hands it to TemplateShell: the bar
 * draws it at its start while the shell seats the bar above the page, and
 * the page header's own trail gives way to it there.
 */
export const TemplateTrailContext = React.createContext<BreadcrumbItem[] | undefined>(undefined);
