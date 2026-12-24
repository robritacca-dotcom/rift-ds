/**
 * What the Rift demo's figures and charts read now, in words, for whoever asks:
 * Rift AI (app/api/merchant-chat) and an agent over MCP (demo_overview), through
 * the one `reading` its row in lib/demos/apps.ts carries. The dates each part
 * covers, and the storefront the Orders page is narrowed to, come from the page's
 * own report of its controls; with none, a part reads as it opens. Server-only.
 */

import { DESIGN_MD_SAMPLES } from "@/lib/theme/design-md-sample-list";
import { shippedThemeValues } from "@/lib/theme/theme-values";
import { currentLedgerEdits, currentRows } from "@/lib/order-ledger-tools";
import type { ControlReading } from "./controls";
import { PAGE_FIGURES, SECTION_DATES, STATS_PERIOD_CONTROL, accountFigures, dashboardText, pageFiguresText, statsPeriod, salesInto, salesIntoFigures, storefrontFigures, type DashboardSection, type PageFiguresPart } from "./rollups";
import { reportIndexFigures } from "./report-index";
import { receivingAccount, salesSources } from "./rift-catalogue";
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

/** What every theme the Theme page offers sets, for a question about one, worn or not. A look of the visitor's own is only in their browser, which reports its values as a control. */
export const THEMES_TEXT = `The app's themes, each with the values it sets (percentages are of rift's own scale). The one on now is the appearance.theme control's value; a look read from the reader's own DESIGN.md has its values in the appearance.values control, when it is on:\n${[
  ...shippedThemeValues().map(({ label, values }) => `- ${label}: ${values}`),
  ...DESIGN_MD_SAMPLES.map(({ label, values }) => `- ${label}, an example read from a DESIGN.md: ${values}`),
].join("\n")}`;

/* Payouts: each row of its list, over the changes made, and what each account took by month as its chart draws it. */
const payoutsReading = () => {
  const edits = currentLedgerEdits();
  const { accounts, months } = salesInto(currentRows());
  const rows = salesSources(edits).map(({ values }) => `${values.name}: ${values.payout}, into ${receivingAccount(values.into, edits)}`);
  const paid = months.map((row) => `${row.month} ${accounts.map(({ name }) => `${name} $${Number((row as Record<string, unknown>)[name] ?? 0).toLocaleString("en-US")}`).join(", ")}`);
  return `${rows.join("; ")}. Sales paid in by month, last 12 months: ${paid.join("; ")}`;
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
  part === "appearance"
    ? THEMES_TEXT
    : part === "sales-into"
    ? payoutsReading()
    : part === "report"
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
