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

/** A report set but not saved, and the name a person has given it already (`called`, told to Rift AI when it was made). */
export type ReportView = { settings: ReportSettings; called?: string };
/** Those, by the id in their address. */
export type ReportViews = Readonly<Record<string, ReportView>>;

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
    const settings = views[id]?.settings ?? opens;
    const called = views[id]?.called;
    const changed = !sameReport(settings, opens);
    const missing = isSavedId(id) && !kept;
    const twin = saved.find((report) => report.id !== id && sameReport(report.settings, settings) && (!called || report.name === called));
    return {
      called,
      settings,
      opens,
      changed,
      missing,
      /** Its name where it is listed; a report still being built is "New report" until it is anything. */
      name: called ? called : isSeeded(id) ? reportWords(id).title : (kept?.name ?? (id === DRAFT && !views[id] ? UNSAVED_NAME : reportName(settings))),
      /** One already saved with these very settings, when this is not it: under the same name, if this one was given a name. */
      twin,
      /** That one, when it is what this became: saved while still on screen, from its card in the chat. */
      savedAs: views[id] && (called || id === DRAFT) ? twin?.id : undefined,
    };
  }, [id, views, saved]);
}
