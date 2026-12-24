/**
 * What the Rift demo's figures and charts read now, in words, for whoever asks:
 * Rift AI (app/api/merchant-chat) and an agent over MCP (demo_overview), through
 * the one `reading` its row in lib/demos/apps.ts carries. The dates each part
 * covers, and the storefront the Orders page is narrowed to, come from the page's
 * own report of its controls; with none, a part reads as it opens. Server-only.
 */

import { currentRows } from "@/lib/order-ledger-tools";
import type { ControlReading } from "./controls";
import { PAGE_FIGURES, SECTION_DATES, STATS_PERIOD_CONTROL, accountFigures, dashboardText, pageFiguresText, statsPeriod, salesIntoFigures, storefrontFigures, type DashboardSection, type PageFiguresPart } from "./rollups";
import { reportIndexFigures } from "./report-index";
import { STOREFRONT_CONTROL, storefrontNamed } from "./storefronts";
import { readReport } from "./report-settings";
import { calendarSummaryText, calendarText, plansOn } from "./rift-calendar";
import { CALENDAR_CONTROLS, calendarShown } from "./rift-plans";
import { LEDGER_TODAY } from "@/data/order-ledger";
import { runNow } from "./report-tools";
import { reportSummaryText, reportText } from "./rift-reports";

/** The most lines of a report a page reads out with every message; build_report hands over the rest. */
const REPORT_LINES = 25;
/* The report on screen, rebuilt from the page's word for how it is set. */
const reportReading = (controls: Controls) => {
  const read = readReport(valueIn(controls, "report.open") ?? "");
  return "settings" in read ? reportText(runNow(read.settings), REPORT_LINES) : undefined;
};

/* The month or the weeks on the reader's calendar: what they add up to and the plans in them. Each day is read_calendar's to give. */
const calendarReading = (controls: Controls) => {
  const date = valueIn(controls, CALENDAR_CONTROLS.date) || LEDGER_TODAY;
  const { from, to } = calendarShown(valueIn(controls, CALENDAR_CONTROLS.view), date);
  const rows = currentRows();
  /* Every plan, not only those in view, so one in another month is never said to be missing. */
  const plans = plansOn(rows).map(({ name }) => name);
  return `${calendarText(rows, from, to, false)} Every plan on the calendar, whatever dates are in view: ${plans.join("; ") || "none"}. Read the calendar for any one day's own figures.`;
};

export type Controls = readonly Pick<ControlReading, "id" | "value">[] | null | undefined;
const valueIn = (controls: Controls, control: string) => controls?.find(({ id }) => id === control)?.value;

/** The dates the page's key stats are set to, from the filter's own report among the screen's controls (StatsDates.tsx). */
export const statsDatesOf = (controls: Controls) => valueIn(controls, STATS_PERIOD_CONTROL);
/** The dates a section of the Dashboard is set to, the same way. */
export const sectionPeriod = (controls: Controls) => (section: DashboardSection) => statsPeriod(valueIn(controls, SECTION_DATES[section]));
/** The one storefront the Orders page is narrowed to, from the rail's own report; null for every order. */
export const storefrontOf = (controls: Controls) => storefrontNamed(valueIn(controls, STOREFRONT_CONTROL));

/** The pages that open with three figures, by the part they are. */
const THREE_FIGURES = { "account-kpis": accountFigures, "storefront-kpis": storefrontFigures, "sales-into-kpis": salesIntoFigures, "report-kpis": reportIndexFigures };

export const riftReading = (part: string, controls?: Controls): string | undefined =>
  part === "report"
    ? reportReading(controls)
    : part === "report-summary"
    ? reportSummaryText(currentRows(), sectionPeriod(controls)("reports"))
    : part === "calendar-summary"
    ? calendarSummaryText(currentRows(), sectionPeriod(controls)("calendar"))
    : part === "calendar"
    ? calendarReading(controls)
    : Object.hasOwn(PAGE_FIGURES, part)
    ? pageFiguresText(part as PageFiguresPart, currentRows(), statsPeriod(statsDatesOf(controls)), storefrontOf(controls))
    : Object.hasOwn(THREE_FIGURES, part)
      ? THREE_FIGURES[part as keyof typeof THREE_FIGURES](currentRows()).map(({ label, value, caption }) => `${label} ${value}, ${caption}`).join("; ")
      : (dashboardText(part, currentRows(), sectionPeriod(controls)) ?? undefined);
