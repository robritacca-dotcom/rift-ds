/**
 * The Rift demo's reports as rows of a table: the ones that come with it and the
 * ones saved, each with what it covers and its first figure worked out from the
 * records now (rift-reports.ts), and the three figures over them. A saved report
 * is a record of the catalogue, so it joins and leaves with every change and
 * undo. Client-safe, a function of the ledger rows like every other table's.
 */

import type { DataTableColumn, DataTableRow } from "rift-ds/components/DataTable/DataTable";
import { demoById } from "@/data/demos";
import { editsOf, listedRecords } from "./rift-catalogue";
import { CUSTOM, NONE, REPORT_DEFAULTS, REPORT_IDS, SAVED_REPORTS, filterLabels, isAsOfToday, reportSettings, reportWords, settingLabel, type ReportSettings } from "./report-settings";
import { statsPeriod } from "./periods";
import { figureText, runReport } from "./rift-reports";

type Row = { values: Record<string, unknown> };

const PAGES = demoById("rift")!.pages.find((page) => page.id === "reports")!.children!;
/** The type of a report built from scratch. */
const BUILT = "Custom";
const COMES_WITH = "Comes with the app";
const SAVED = "Saved";
/** The kind of question a report answers: the heading it is listed under beside the rail. */
const typeOf = ({ report }: ReportSettings) => (report === CUSTOM ? BUILT : PAGES.find((page) => page.id === report)!.railGroup!);
const TYPES = [...new Set(PAGES.map((page) => page.railGroup!)), BUILT];
const asOptions = (values: readonly string[]) => values.map((value) => ({ value, label: value }));

/** The icon a report wears wherever it is listed: its page's, or a saved one's bookmark. */
export const reportIcon = (id: unknown) => PAGES.find((page) => page.id === id)?.icon ?? "bookmark";

export const REPORT_COLUMNS: DataTableColumn[] = [
  { key: "report", header: "Report", rowHeader: true, sortable: true, width: "280px", pin: "start", locked: true },
  { key: "type", header: "Type", sortable: true, groupable: true, width: "140px", options: asOptions(TYPES) },
  { key: "made", header: "Made", sortable: true, groupable: true, width: "190px", options: asOptions([COMES_WITH, SAVED]) },
  { key: "headline", header: "Headline", width: "220px" },
  { key: "dates", header: "Dates", sortable: true, groupable: true, width: "160px" },
  { key: "compare", header: "Compared with", sortable: true, groupable: true, width: "210px" },
  { key: "filters", header: "Only", width: "200px" },
];

/** Every report, one row each, by the name it goes by. `id` is the one in its address. */
export function reportRows(rows: readonly Row[]): DataTableRow[] {
  const all = [
    ...REPORT_IDS.map((id) => ({ id: id as string, name: reportWords(id).title, made: COMES_WITH, settings: REPORT_DEFAULTS[id] })),
    ...listedRecords("reports", editsOf(rows)).map(({ id, values }) => ({ id, name: String(values.name), made: SAVED, settings: reportSettings(values) })),
  ];
  return all.map(({ id, name, made, settings }) => {
    const [first] = rows.length ? runReport(rows, settings).figures : [];
    const today = isAsOfToday(settings.report);
    return {
      id: name,
      values: {
        id,
        report: name,
        type: typeOf(settings),
        made,
        headline: first ? `${first.label} ${figureText(first)}` : "No orders match",
        dates: today ? "As of today" : statsPeriod(settings.dates).label,
        compare: today || settings.compare === NONE ? "Nothing" : settingLabel("compare", settings.compare),
        filters: filterLabels(settings).map(({ label }) => label).join(", ") || "Every order",
      },
    };
  });
}

/** The reports in three figures: how many there are, how many were saved and the room left, and the orders they are worked out from. */
export function reportIndexFigures(rows: readonly Row[]) {
  const all = reportRows(rows).map(({ values }) => values);
  const saved = all.filter(({ made }) => made === SAVED).length;
  return [
    { icon: "description", label: "Reports", value: String(all.length), caption: `Across ${new Set(all.map(({ type }) => type)).size} types` },
    { icon: "bookmark", label: "Saved reports", value: String(saved), caption: saved === SAVED_REPORTS ? "No room for more" : `Room for ${SAVED_REPORTS - saved} more` },
    { icon: "receipt_long", label: "Orders they read", value: rows.length.toLocaleString("en-US"), caption: "Worked out again on every visit" },
  ];
}
