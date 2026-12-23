"use client";

/**
 * The Rift demo's reports as the page holds them: the ones that come with it, the
 * ones saved (records of the catalogue, so they follow every change and undo),
 * and what a person or Rift AI has set on any of them since, which is kept for
 * the visit and saved only when asked (lib/demos/report-settings.ts).
 */

import { useMemo } from "react";
import { useOrderEdits } from "@/components/templates/MerchantSales/orderEdits";
import { listedRecords } from "@/lib/demos/rift-catalogue";
import { DRAFT, REPORT_DEFAULTS, REPORT_IDS, UNSAVED_NAME, isSavedId, reportName, reportSettings, reportWords, type ReportSettings, type SeededReportId } from "@/lib/demos/report-settings";

/** Reports set but not saved, by the id in their address. */
export type ReportViews = Readonly<Record<string, ReportSettings>>;

const isSeeded = (id: string): id is SeededReportId => (REPORT_IDS as readonly string[]).includes(id);
export const sameReport = (a: ReportSettings, b: ReportSettings) => JSON.stringify(a) === JSON.stringify(b);

/** The saved reports, in the order they were given their places. */
export function useSavedReports() {
  const { edits } = useOrderEdits();
  return useMemo(() => listedRecords("reports", edits).map(({ id, values }) => ({ id, name: String(values.name), settings: reportSettings(values) })), [edits]);
}

/** A report by the id in its address: how it opens, how it is set now, and its name. `missing` for a saved one that is not there. */
export function useReport(id: string, views: ReportViews) {
  const saved = useSavedReports();
  return useMemo(() => {
    const kept = saved.find((report) => report.id === id);
    const opens = isSeeded(id) ? REPORT_DEFAULTS[id] : (kept?.settings ?? REPORT_DEFAULTS.custom);
    const settings = views[id] ?? opens;
    const changed = !sameReport(settings, opens);
    const missing = isSavedId(id) && !kept;
    return {
      settings,
      opens,
      changed,
      missing,
      /** Its name where it is listed; a report still being built is "New report" until it is anything. */
      name: isSeeded(id) ? reportWords(id).title : (kept?.name ?? (id === DRAFT && !views[id] ? UNSAVED_NAME : reportName(settings))),
      /** One already saved with these very settings, when this is not it. */
      twin: saved.find((report) => report.id !== id && sameReport(report.settings, settings)),
    };
  }, [id, views, saved]);
}
