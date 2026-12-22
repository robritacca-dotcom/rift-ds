/**
 * What the Rift demo's figures and charts read now, in words, for whoever asks:
 * Rift AI (app/api/merchant-chat) and an agent over MCP (demo_overview), through
 * the one `reading` its row in lib/demos/apps.ts carries. The dates each part
 * covers, and the storefront the Orders page is narrowed to, come from the page's
 * own report of its controls; with none, a part reads as it opens. Server-only.
 */

import { currentRows } from "@/lib/order-ledger-tools";
import type { ControlReading } from "./controls";
import { PAGE_FIGURES, SECTION_DATES, STATS_PERIOD_CONTROL, dashboardText, pageFiguresText, statsPeriod, type DashboardSection, type PageFiguresPart } from "./rollups";
import { STOREFRONT_CONTROL, storefrontNamed } from "./storefronts";

export type Controls = readonly Pick<ControlReading, "id" | "value">[] | null | undefined;
const valueIn = (controls: Controls, control: string) => controls?.find(({ id }) => id === control)?.value;

/** The dates the page's key stats are set to, from the filter's own report among the screen's controls (StatsDates.tsx). */
export const statsDatesOf = (controls: Controls) => valueIn(controls, STATS_PERIOD_CONTROL);
/** The dates a section of the Dashboard is set to, the same way. */
export const sectionPeriod = (controls: Controls) => (section: DashboardSection) => statsPeriod(valueIn(controls, SECTION_DATES[section]));
/** The one storefront the Orders page is narrowed to, from the rail's own report; null for every order. */
export const storefrontOf = (controls: Controls) => storefrontNamed(valueIn(controls, STOREFRONT_CONTROL));

export const riftReading = (part: string, controls?: Controls): string | undefined =>
  Object.hasOwn(PAGE_FIGURES, part)
    ? pageFiguresText(part as PageFiguresPart, currentRows(), statsPeriod(statsDatesOf(controls)), storefrontOf(controls))
    : (dashboardText(part, currentRows(), sectionPeriod(controls)) ?? undefined);
