import React from "react";
import type { TemplateLayout } from "@/lib/templateLayout";

/** The layout the enclosing TemplateShell draws, for pieces seated inside it. */
export const TemplateShellContext = React.createContext<TemplateLayout | undefined>(undefined);

/**
 * The app bar's seat when the shell draws the bar above the page (the
 * flush layout): the element TemplateToolbar portals into. Null while the
 * bar sits in the page (floating, inset, a phone and the app frame).
 */
export const TemplateAppBarSlotContext = React.createContext<HTMLElement | null>(null);
